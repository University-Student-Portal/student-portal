const crypto = require('crypto');
const { app, sign, start } = require('./lib');
const db = require('./db')('CREATE TABLE IF NOT EXISTS users(name TEXT PRIMARY KEY, role TEXT, salt TEXT, hash TEXT)');
const hash = (p, salt) => crypto.scryptSync(String(p), salt, 32).toString('hex');
// Synthetic demo accounts
for (const [name, pw, role] of [['student1', 'student', 'student'], ['admin', 'admin', 'admin']]) {
  const salt = crypto.randomBytes(16).toString('hex');
  db.prepare('INSERT OR IGNORE INTO users VALUES(?,?,?,?)').run(name, role, salt, hash(pw, salt));
}
const server = app({ 'POST /login': { fn: ({ body }) => {
  const u = db.prepare('SELECT * FROM users WHERE name=?').get(String(body.username));
  if (!u || hash(body.password, u.salt) !== u.hash) return { status: 401, data: { error: 'Wrong username or password' } };
  const me = { name: u.name, role: u.role };
  return { data: { ...me, token: sign(me) } };
} } });
start(module, server);
