const { app, start } = require('./lib');
const db = require('./db')(`CREATE TABLE IF NOT EXISTS courses(code TEXT PRIMARY KEY, title TEXT);
  INSERT OR IGNORE INTO courses VALUES('SWEG5107','Software Component Design')`);
start(module, app({
  'GET /': { roles: ['student', 'admin'], fn: () => ({ data: db.prepare('SELECT * FROM courses').all() }) },
  'POST /': { roles: ['admin'], fn: ({ body }) => {
    const code = String(body.code || '').trim(), title = String(body.title || '').trim();
    if (!code || !title) return { status: 400, data: { error: 'code and title required' } };
    const r = db.prepare('INSERT OR IGNORE INTO courses VALUES(?,?)').run(code, title);
    return r.changes ? { status: 201, data: { code, title } } : { status: 409, data: { error: 'Course already exists' } };
  } }
}));
