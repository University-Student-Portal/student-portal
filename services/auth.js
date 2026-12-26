const crypto = require('crypto');
const { app, sign, start } = require('./lib');
const db = require('./db')('CREATE TABLE IF NOT EXISTS users(name TEXT PRIMARY KEY, role TEXT, salt TEXT, hash TEXT)');
const hash = (p, salt) => crypto.scryptSync(String(p), salt, 32).toString('hex');
// Synthetic demo accounts
for (const [name, pw, role] of [['student1', 'student', 'student'], ['admin', 'admin', 'admin'], ['student2', 'student', 'student']]) {
  const salt = crypto.randomBytes(16).toString('hex');
  db.prepare('INSERT OR IGNORE INTO users VALUES(?,?,?,?)').run(name, role, salt, hash(pw, salt));
}
const server = app({ 'POST /students': { roles: ['admin'], fn: ({ body }) => {
  const name = String(body.name || ''), password = String(body.password || '');
  if (!/^[a-z0-9_.-]{3,30}$/.test(name) || password.length < 6)
    return { status: 400, data: { error: 'Use a lowercase username (3+) and a password of 6+ characters' } };
  const salt = crypto.randomBytes(16).toString('hex');
  const r = db.prepare('INSERT OR IGNORE INTO users VALUES(?,?,?,?)').run(name, 'student', salt, hash(password, salt));
  return r.changes ? { status: 201, data: { name } } : { status: 409, data: { error: 'Username already exists' } };
} }, 'GET /students': { roles: ['admin'], fn: () =>
  ({ data: db.prepare("SELECT name FROM users WHERE role='student'").all().map(u => u.name) }) }, 'POST /login': { fn: ({ body }) => {
  const u = db.prepare('SELECT * FROM users WHERE name=?').get(String(body.username));
  if (!u || hash(body.password, u.salt) !== u.hash) return { status: 401, data: { error: 'Wrong username or password' } };
  const me = { name: u.name, role: u.role };
  return { data: { ...me, token: sign(me) } };
} } });
start(module, server);
