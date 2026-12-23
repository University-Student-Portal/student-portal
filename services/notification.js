const { app, start } = require('./lib');
const db = require('./db')('CREATE TABLE IF NOT EXISTS inbox("to" TEXT, message TEXT, at TEXT)');
const server = app({
  'POST /': { roles: ['service'], fn: ({ body }) => {
    db.prepare('INSERT INTO inbox VALUES(?,?,?)').run(String(body.to), String(body.message), new Date().toISOString());
    return { status: 201, data: { ok: true } };
  } },
  'GET /': { roles: ['student', 'admin'], fn: ({ user }) => ({ data: user.role === 'admin'
    ? db.prepare('SELECT * FROM inbox').all()
    : db.prepare('SELECT * FROM inbox WHERE "to"=?').all(user.name) }) }
});
module.exports = server;
start(module, server);
