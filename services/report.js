const { app, start } = require('./lib');
const pdf = require('./pdf');
const cell = v => `"${String(v).replace(/^[=+\-@]/, "'$&").replace(/"/g, '""')}"`;
const server = app({ 'GET /grades': { roles: ['student', 'admin'], fn: async ({ url, token }) => {
let res;
try { res = await fetch(process.env.GRADES_URL || 'http://grades:3000/', { headers: { authorization: 'Bearer ' + token } }); }
catch { return { status: 502, data: { error: 'Grades service unavailable' } }; }  const course = url.searchParams.get('course');
  const rows = (await res.json()).filter(g => !course || g.course === course);
  if (url.searchParams.get('format') === 'pdf')
    return { data: pdf(['Grade report', '', ...rows.map(g => `${g.student}  ${g.course}  ${g.grade}`)]), type: 'application/pdf' };
  const csv = [['student', 'course', 'grade'], ...rows.map(g => [g.student, g.course, g.grade])]
    .map(r => r.map(cell).join(',')).join('\n');
  return { data: csv, type: 'text/csv' };
} } });
start(module, server);
