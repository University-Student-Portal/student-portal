const crypto = require('crypto');
const { app, notify, start } = require('./lib');
const provider = require('./provider');
const db = require('./db')('CREATE TABLE IF NOT EXISTS payments(ref TEXT PRIMARY KEY, student TEXT, amount REAL, status TEXT)');
const done = p => notify(p.student, `Payment of ${p.amount} ETB received (${p.ref})`);
const server = app({
  'GET /': { roles: ['student', 'admin'], fn: ({ user }) => ({ data: user.role === 'admin'
    ? db.prepare('SELECT * FROM payments').all()
    : db.prepare('SELECT * FROM payments WHERE student=?').all(user.name) }) },
  'POST /': { roles: ['student'], fn: async ({ user, body }) => {
    const p = { ref: 'fee-' + crypto.randomUUID(), student: user.name, amount: body.amount };
    const r = await provider.charge(p.amount, p.ref);
    if (!r.ok) return { status: 400, data: { error: 'Payment could not be started. Check the amount.' } };
    db.prepare('INSERT INTO payments VALUES(?,?,?,?)').run(p.ref, p.student, p.amount, r.status);
    if (r.status === 'paid') await done(p);
    return { status: 201, data: { ...p, status: r.status, url: r.url } };
  } },
  'POST /verify': { roles: ['student'], fn: async ({ user, body }) => {
    const p = db.prepare('SELECT * FROM payments WHERE ref=? AND student=?').get(String(body.ref), user.name);
    if (!p) return { status: 404, data: { error: 'Payment not found' } };
    if (p.status === 'pending' && await provider.verify(p.ref, p.amount)) {
      const r = db.prepare("UPDATE payments SET status='paid' WHERE ref=? AND status='pending'").run(p.ref);
      if (r.changes) await done(p);
      p.status = 'paid';
    }
    return { data: p };
  } }
});
module.exports = server;
start(module, server);
