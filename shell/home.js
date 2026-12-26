import { api, me, table, view } from '/ds.js';
const stats = list => `<div class="stats">${list.map(([label, n, to]) => `<a class="card" href="#${to}"><b>${n}</b>${label}</a>`).join('')}</div>`;
export const home = el => view(el, `Welcome, ${me().name.replace(/[<&>]/g, '')}`, async () => {
  if (me().role === 'admin') {
    const [students, courses, dues] = await Promise.all([api('auth/students'), api('courses/'), api('payments/dues')]);
    return stats([['Students', students.length, 'courses'], ['Courses', courses.length, 'courses'],
      ['Fees not paid', dues.filter(d => d.status !== 'paid').length, 'payments']]);
  }
  const [fees, paid, grades, mine, news] = await Promise.all(['payments/fees', 'payments/', 'grades/', 'courses/enrolments', 'notification/'].map(p => api(p)));
  const due = fees.filter(f => !paid.some(p => p.fee === f.name && p.status === 'paid'));
  return stats([['ETB due', due.reduce((sum, f) => sum + f.amount, 0).toLocaleString(), 'payments'],
    ['My courses', mine.length, 'courses'], ['Grades posted', grades.length, 'grades']]) +
    '<h2>Latest notifications</h2>' + table([['message', 'Message']], news.slice(-3).reverse(), 'Nothing new.');
});
