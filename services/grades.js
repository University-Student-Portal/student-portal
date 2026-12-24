const { app, notify, start } = require('./lib');
const db = require('./db')('CREATE TABLE IF NOT EXISTS grades(student TEXT, course TEXT, grade TEXT, PRIMARY KEY(student, course))');
start(module, app({
  'GET /': { roles: ['student', 'admin'], fn: ({ user }) => ({ data: user.role === 'admin'
    ? db.prepare('SELECT * FROM grades').all()
    : db.prepare('SELECT * FROM grades WHERE student=?').all(user.name) }) },
  'POST /': { roles: ['admin'], fn: async ({ body }) => {
    const [student, course, grade] = ['student', 'course', 'grade'].map(k => String(body[k] || '').trim());
    if (!student || !course || !grade) return { status: 400, data: { error: 'student, course, grade required' } };
    db.prepare('INSERT OR REPLACE INTO grades VALUES(?,?,?)').run(student, course, grade);
    await notify(student, `Grade posted for ${course}`);
    return { status: 201, data: { student, course, grade } };
  } }
}));
