process.env.SECRET = 'test-secret'; // must be set before lib.js is loaded
const test = require('node:test'), assert = require('assert');
const { spawn } = require('child_process'), path = require('path');
const { sign } = require('../services/lib');

const PORTS = { auth: 4201, courses: 4202, grades: 4203, payments: 4204, notification: 4205, report: 4206 };
const url = name => `http://localhost:${PORTS[name]}`;
const as = (name, role) => ({ authorization: 'Bearer ' + sign({ name, role }), 'content-type': 'application/json' });
const student = as('student1', 'student'), other = as('student2', 'student'), admin = as('admin', 'admin');
const call = (name, p, opts = {}) => fetch(url(name) + p, opts);
const post = (name, headers, body) => call(name, '/', { method: 'POST', headers, body: JSON.stringify(body) });
const sleep = ms => new Promise(r => setTimeout(r, ms));
const procs = [];

test.before(async () => {
  for (const name of Object.keys(PORTS)) {
    procs.push(spawn(process.execPath, [path.join(__dirname, '../services', name + '.js')], {
      stdio: 'ignore',
      env: { ...process.env, DB: ':memory:', PORT: PORTS[name], NOTIFY_URL: url('notification'), GRADES_URL: url('grades') + '/', AUTH_URL: url('auth') + '/', COURSES_URL: url('courses') + '/', API_KEYS: 'groupa:test-key-1234567890', PAYMENTS_URL: url('payments') + '/', CHAPA_KEY: '', PAYMENT_PROVIDER: 'mock' }
    }));
  }
  for (const name of Object.keys(PORTS)) {
    for (let i = 0; ; i++) {
      try { await call(name, '/'); break; } catch { if (i > 50) throw new Error(name + ' did not start'); await sleep(100); }
    }
  }
});
test.after(() => procs.forEach(p => p.kill()));

test('auth: login returns a usable token, wrong password is refused', async () => {
  const ok = await call('auth', '/login', { method: 'POST', body: JSON.stringify({ username: 'student1', password: 'student' }) });
  assert.equal(ok.status, 200);
  const me = await ok.json();
  assert.equal(me.role, 'student');
  const withToken = await call('courses', '/', { headers: { authorization: 'Bearer ' + me.token } });
  assert.equal(withToken.status, 200);
  const bad = await call('auth', '/login', { method: 'POST', body: JSON.stringify({ username: 'student1', password: 'nope' }) });
  assert.equal(bad.status, 401);
});

test('courses: everyone logged in can read, only admin can add, duplicates are refused', async () => {
  assert.equal((await call('courses', '/')).status, 401);
  assert.equal((await post('courses', student, { code: 'X1', title: 'Nope' })).status, 403);
  assert.equal((await post('courses', admin, { code: 'SWEG9999', title: 'New course' })).status, 201);
  assert.equal((await post('courses', admin, { code: 'SWEG9999', title: 'Again' })).status, 409);
  const list = await (await call('courses', '/', { headers: student })).json();
  assert.ok(list.some(c => c.code === 'SWEG9999'));
});

test('setup: enrolments', async () => {
  await post('courses', admin, { code: 'SWEG5105', title: 'Another course' });
  for (const [student, code] of [['student1', 'SWEG5105'], ['student2', 'SWEG5107']])
    assert.equal((await call('courses', '/enrolments', { method: 'POST', headers: admin, body: JSON.stringify({ student, code }) })).status, 201);
});

test('grades: students cannot post and see only their own grades', async () => {
  assert.equal((await post('grades', student, { student: 'student1', course: 'SWEG5107', grade: 'A' })).status, 403);
  assert.equal((await post('grades', admin, { student: 'student1', course: 'SWEG5107', grade: 'A' })).status, 201);
  assert.equal((await post('grades', admin, { student: 'student2', course: 'SWEG5107', grade: 'B' })).status, 201);
  assert.equal((await post('grades', admin, { student: 'student1' })).status, 400);
  const mine = await (await call('grades', '/', { headers: student })).json();
  assert.deepEqual(mine.map(g => g.student), ['student1']);
  const all = await (await call('grades', '/', { headers: admin })).json();
  assert.equal(all.length, 2);
});

test('integration: posting a grade notifies that student only', async () => {
  const inbox = async h => (await (await call('notification', '/', { headers: h })).json()).map(n => n.message);
  assert.ok((await inbox(student)).includes('Grade posted for SWEG5107'));
  assert.ok((await inbox(other)).every(m => !m.includes('student1')));
  const forged = await post('notification', student, { to: 'student1', message: 'fake' });
  assert.equal(forged.status, 403, 'only the service role may write to the inbox');
});

test('report: course filter, login required and spreadsheet formulas are neutralised', async () => {
  assert.equal((await call('report', '/grades')).status, 401);
  await post('grades', admin, { student: 'student1', course: 'SWEG5105', grade: '=1+1' });
  const csv = await (await call('report', '/grades?course=SWEG5105', { headers: student })).text();
  const lines = csv.split('\n');
  assert.equal(lines[0], '"student","course","grade"');
  assert.equal(lines.length, 2, 'only the filtered course is exported');
  assert.match(lines[1], /"'=1\+1"/, 'cell must not start with =');
  const pdf = await call('report', '/grades?format=pdf', { headers: student });
  assert.equal(pdf.headers.get('content-type'), 'application/pdf');
});

test('report: payments can be filtered by status', async () => {
  await post('payments', student, { feeId: 1 });
  const get = async s => (await (await call('report', '/payments?status=' + s, { headers: student })).text()).split('\n');
  assert.equal((await get('paid')).length, 2);
  assert.equal((await get('pending')).length, 1);
});

test('fees: only admin can add, the server sets the amount, no paying twice', async () => {
  const send = (path, headers, body) => call('payments', path, { method: 'POST', headers, body: JSON.stringify(body) });
  assert.equal((await send('/fees', student, { name: 'Lab fee', amount: 100 })).status, 403);
  assert.equal((await send('/fees', admin, { name: 'Lab fee', amount: -1 })).status, 400);
  assert.equal((await send('/fees', admin, { name: 'Lab fee', amount: 100 })).status, 201);
  const res = await send('/', student, { feeId: 2, amount: 1 });
  assert.equal((await res.json()).amount, 100);
  assert.equal((await send('/', student, { feeId: 2 })).status, 409);
});

test('dues: admin sees who has not paid a new fee', async () => {
  await call('payments', '/fees', { method: 'POST', headers: admin, body: JSON.stringify({ name: 'Exam fee', amount: 50 }) });
  const rows = await (await call('payments', '/dues', { headers: admin })).json();
  assert.ok(rows.some(r => r.fee === 'Exam fee' && r.status === 'unpaid'));
  assert.equal((await call('payments', '/dues', { headers: student })).status, 403);
});

test('reuse: another app can pay and notify with only an API key', async () => {
  const headers = { 'x-api-key': 'test-key-1234567890' };
  const pay = await call('payments', '/checkouts', { method: 'POST', headers, body: JSON.stringify({ payer: 'u1', description: 'Ticket', amount: 20 }) });
  assert.equal(pay.status, 201);
  await call('notification', '/', { method: 'POST', headers, body: JSON.stringify({ to: 'u1', message: 'Hi' }) });
  assert.equal((await (await call('notification', '/?to=u1', { headers })).json()).length, 1);
  assert.equal((await call('payments', '/', { headers })).status, 403);
});
