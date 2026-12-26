const { app, start } = require('./lib');
const pdf = require('./pdf');
// To add a report, add one entry: source API, columns and allowed filters
const REPORTS = {
  grades: { title: 'Grade report', url: process.env.GRADES_URL || 'http://grades:3000/',
    columns: ['student', 'course', 'grade'], filters: ['course'] },
  payments: { title: 'Payment report', url: process.env.PAYMENTS_URL || 'http://payments:3000/',
    columns: ['student', 'fee', 'amount', 'status', 'ref'], filters: ['status'] }
};
const cell = v => `"${String(v).replace(/^[=+\-@]/, "'$&").replace(/"/g, '""')}"`;
const build = r => async ({ url, token }) => {
  const down = { status: 502, data: { error: 'Source service unavailable' } };
  let res;
  try { res = await fetch(r.url, { headers: { authorization: 'Bearer ' + token } }); }
  catch { return down; }
  if (!res.ok) return down;
  const rows = (await res.json()).filter(row =>
    r.filters.every(f => !url.searchParams.get(f) || row[f] === url.searchParams.get(f)));
  const values = rows.map(row => r.columns.map(c => row[c]));
  if (url.searchParams.get('format') === 'pdf')
    return { data: pdf([r.title, '', r.columns.join('  '), ...values.map(v => v.join('  '))]), type: 'application/pdf' };
  return { data: [r.columns, ...values].map(v => v.map(cell).join(',')).join('\n'), type: 'text/csv' };
};
start(module, app(Object.fromEntries(Object.entries(REPORTS).map(
  ([name, r]) => [`GET /${name}`, { roles: ['student', 'admin'], fn: build(r) }]))));
