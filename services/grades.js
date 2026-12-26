const { app, start } = require('./lib');
const db = require('./db')('CREATE TABLE IF NOT EXISTS grades(student TEXT, course TEXT, grade TEXT, PRIMARY KEY(student, course))');
const notify = require('./outbox')(db);
start(module, app({
  'GET /': { roles: ['student', 'admin'], fn: ({ user }) => ({ data: user.role === 'admin'
    ? db.prepare('SELECT * FROM grades').all()
    : db.prepare('SELECT * FROM grades WHERE student=?').all(user.name) }) },
  'POST /': { roles: ['admin'], fn: async ({ body, token }) => {
    const [student, course, grade] = ['student', 'course', 'grade'].map(k => String(body[k] || '').trim());
    if (!student || !course || !grade) return { status: 400, data: { error: 'student, course, grade required' } };
    const res = await fetch((process.env.COURSES_URL || 'http://courses:3000/') + 'enrolments', { headers: { authorization: 'Bearer ' + token } });
    if (!res.ok) return { status: 502, data: { error: 'Courses service unavailable' } };
    if (!(await res.json()).some(e => e.student === student && e.code === course))
      return { status: 400, data: { error: 'That student is not enrolled in this course' } };
    db.prepare('INSERT OR REPLACE INTO grades VALUES(?,?,?)').run(student, course, grade);
    await notify('GradePosted', student, `Grade posted for ${course}`);
    return { status: 201, data: { student, course, grade } };
  } }
}));
