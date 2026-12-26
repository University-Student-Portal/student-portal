const { app, start } = require('./lib');
const db = require('./db')(`CREATE TABLE IF NOT EXISTS courses(code TEXT PRIMARY KEY, title TEXT);
  INSERT OR IGNORE INTO courses VALUES('SWEG5107','Software Component Design');
  CREATE TABLE IF NOT EXISTS enrolments(student TEXT, code TEXT, PRIMARY KEY(student, code));
  INSERT OR IGNORE INTO enrolments VALUES('student1','SWEG5107'),('student2','SWEG5107')`);
start(module, app({
  'GET /enrolments': { roles: ['student', 'admin'], fn: ({ user }) => ({ data: user.role === 'admin'
    ? db.prepare('SELECT * FROM enrolments').all()
    : db.prepare('SELECT * FROM enrolments WHERE student=?').all(user.name) }) },
  'POST /enrolments': { roles: ['admin'], fn: ({ body }) => {
    const student = String(body.student || ''), code = String(body.code || '');
    if (!student || !db.prepare('SELECT 1 FROM courses WHERE code=?').get(code)) return { status: 400, data: { error: 'Choose a student and an existing course' } };
    db.prepare('INSERT OR IGNORE INTO enrolments VALUES(?,?)').run(student, code);
    return { status: 201, data: { student, code } };
  } },
  'GET /': { roles: ['student', 'admin'], fn: () => ({ data: db.prepare('SELECT * FROM courses').all() }) },
  'POST /': { roles: ['admin'], fn: ({ body }) => {
    const code = String(body.code || '').trim(), title = String(body.title || '').trim();
    if (!code || !title) return { status: 400, data: { error: 'code and title required' } };
    const r = db.prepare('INSERT OR IGNORE INTO courses VALUES(?,?)').run(code, title);
    return r.changes ? { status: 201, data: { code, title } } : { status: 409, data: { error: 'Course already exists' } };
  } }
}));
