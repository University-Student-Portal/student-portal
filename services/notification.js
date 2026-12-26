const { app, start } = require('./lib');
const db = require('./db')('CREATE TABLE IF NOT EXISTS notifications(id TEXT PRIMARY KEY, type TEXT, "to" TEXT, message TEXT, at TEXT)');
const server = app({
  'POST /': { roles: ['service', 'app'], fn: ({ body, user }) => {
    let { id, type, to, message } = body;
    if (user.role === 'app') { // each app only reaches its own namespace
      to = typeof to === 'string' && to ? `${user.name}/${to}` : '';
      id = `${user.name}/${id || require('crypto').randomUUID()}`;
      type = type || 'general';
    }
    if (![id, type, to, message].every(v => typeof v === 'string' && v))
      return { status: 400, data: { error: 'id, type, to and message are required' } };
    // The same id sent twice (a retry) is stored once
    db.prepare('INSERT OR IGNORE INTO notifications VALUES(?,?,?,?,?)').run(id, type, to, message, new Date().toISOString());
    return { status: 201, data: { ok: true } };
  } },
  'GET /': { roles: ['student', 'admin', 'app'], fn: ({ user, url }) => ({ data: user.role === 'admin'
    ? db.prepare('SELECT * FROM notifications').all()
    : db.prepare('SELECT * FROM notifications WHERE "to"=?').all(user.role === 'app' ? `${user.name}/${url.searchParams.get('to')}` : user.name) }) }
});
module.exports = server;
start(module, server);
