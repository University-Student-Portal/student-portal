const crypto = require('crypto');
const { app, start } = require('./lib');
const provider = require('./provider');
const db = require('./db')(`
  CREATE TABLE IF NOT EXISTS fees(id INTEGER PRIMARY KEY, name TEXT UNIQUE, amount REAL);
  CREATE TABLE IF NOT EXISTS fee_payments(ref TEXT PRIMARY KEY, student TEXT, fee TEXT, amount REAL, status TEXT);
  CREATE TABLE IF NOT EXISTS checkouts(ref TEXT PRIMARY KEY, url TEXT, at INTEGER);
  INSERT OR IGNORE INTO fees(name, amount) VALUES('Registration fee', 500)`);
const notify = require('./outbox')(db);
const done = p => notify('PaymentCompleted', p.student, `${p.fee}: payment of ${p.amount} ETB received (${p.ref})`);
// Returns true once a pending payment is confirmed by the provider
async function settle(p) {
  if (!await provider.verify(p.ref, p.amount)) return false;
  const r = db.prepare("UPDATE fee_payments SET status='paid' WHERE ref=? AND status='pending'").run(p.ref);
  if (r.changes) await done(p);
  p.status = 'paid';
  return true;
}
db.exec('CREATE TABLE IF NOT EXISTS external(ref TEXT PRIMARY KEY, app TEXT, payer TEXT, description TEXT, amount REAL, status TEXT, url TEXT)');
const server = app({
  // Generic checkout for other applications
  'POST /checkouts': { roles: ['app'], fn: async ({ user, body }) => {
    const payer = String(body.payer || ''), description = String(body.description || ''), amount = body.amount;
    if (!payer || !description || !Number.isFinite(amount) || amount < 1)
      return { status: 400, data: { error: 'payer, description and amount (1 or more) are required' } };
    const ref = 'ext-' + crypto.randomBytes(8).toString('hex');
    const r = await provider.charge(amount, ref);
    if (!r.ok) return { status: 502, data: { error: 'Payment could not be started' } };
    db.prepare('INSERT INTO external VALUES(?,?,?,?,?,?,?)').run(ref, user.name, payer, description, amount, r.status, r.url || '');
    return { status: 201, data: { ref, status: r.status, url: r.url } };
  } },
  'GET /checkouts': { roles: ['app'], fn: async ({ user, url }) => {
    const p = db.prepare('SELECT * FROM external WHERE ref=? AND app=?').get(url.searchParams.get('ref') || '', user.name);
    if (!p) return { status: 404, data: { error: 'Checkout not found' } };
    if (p.status === 'pending' && await provider.verify(p.ref, p.amount)) {
      db.prepare("UPDATE external SET status='paid' WHERE ref=?").run(p.ref);
      p.status = 'paid';
    }
    return { data: p };
  } },
  'GET /dues': { roles: ['admin'], fn: async ({ token }) => {
    const res = await fetch((process.env.AUTH_URL || 'http://auth:3000/') + 'students', { headers: { authorization: 'Bearer ' + token } });
    if (!res.ok) return { status: 502, data: { error: 'Student list unavailable' } };
    const students = await res.json(), paid = db.prepare('SELECT * FROM fee_payments').all();
    return { data: db.prepare('SELECT * FROM fees').all().flatMap(fee => students.map(student => {
      const mine = paid.filter(p => p.student === student && p.fee === fee.name);
      const status = mine.some(p => p.status === 'paid') ? 'paid' : mine.length ? 'pending' : 'unpaid';
      return { student, fee: fee.name, amount: fee.amount, status };
    })) };
  } },
  'GET /fees': { roles: ['student', 'admin'], fn: () => ({ data: db.prepare('SELECT * FROM fees').all() }) },
  'POST /fees': { roles: ['admin'], fn: ({ body }) => {
    const name = String(body.name || '').trim(), amount = body.amount;
    if (!name || !Number.isFinite(amount) || amount <= 0) return { status: 400, data: { error: 'Enter a name and an amount above 0' } };
    const r = db.prepare('INSERT OR IGNORE INTO fees(name, amount) VALUES(?,?)').run(name, amount);
    return r.changes ? { status: 201, data: { name, amount } } : { status: 409, data: { error: 'Fee already exists' } };
  } },
  'GET /': { roles: ['student', 'admin'], fn: ({ user }) => ({ data: user.role === 'admin'
    ? db.prepare('SELECT * FROM fee_payments').all()
    : db.prepare('SELECT * FROM fee_payments WHERE student=?').all(user.name) }) },
  'POST /': { roles: ['student'], fn: async ({ user, body }) => {
    // The amount always comes from the fee record, never from the browser
    const fee = db.prepare('SELECT * FROM fees WHERE id=?').get(Number(body.feeId) || 0);
    if (!fee) return { status: 404, data: { error: 'Fee not found' } };
    if (db.prepare("SELECT 1 FROM fee_payments WHERE student=? AND fee=? AND status='paid'").get(user.name, fee.name))
      return { status: 409, data: { error: 'You have already paid this fee' } };
    // Reopen an unfinished checkout instead of starting a second one (links last 24 hours)
    const open = db.prepare(`SELECT p.*, c.url FROM fee_payments p JOIN checkouts c ON c.ref = p.ref
      WHERE p.student=? AND p.fee=? AND p.status='pending' AND c.at > ?`).get(user.name, fee.name, Date.now() - 23 * 3600e3);
    if (open) return { data: await settle(open) ? { ...open, url: undefined } : open };
    const p = { ref: 'fee-' + crypto.randomBytes(8).toString('hex'), student: user.name, fee: fee.name, amount: fee.amount };
    const r = await provider.charge(p.amount, p.ref);
    if (!r.ok) return { status: 502, data: { error: 'Payment could not be started. Try again.' } };
    db.prepare('INSERT INTO fee_payments VALUES(?,?,?,?,?)').run(p.ref, p.student, p.fee, p.amount, r.status);
    if (r.url) db.prepare('INSERT INTO checkouts VALUES(?,?,?)').run(p.ref, r.url, Date.now());
    if (r.status === 'paid') await done(p);
    return { status: 201, data: { ...p, status: r.status, url: r.url } };
  } },
  'POST /verify': { roles: ['student'], fn: async ({ user, body }) => {
    const p = db.prepare('SELECT * FROM fee_payments WHERE ref=? AND student=?').get(String(body.ref), user.name);
    if (!p) return { status: 404, data: { error: 'Payment not found' } };
    if (p.status === 'pending') await settle(p);
    return { data: p };
  } }
});
module.exports = server;
start(module, server);
