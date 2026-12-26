export const me = () => JSON.parse(sessionStorage.getItem('me') || 'null');
export const logout = () => { sessionStorage.clear(); location.hash = ''; location.reload(); };
export const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
export async function api(path, body) {
  const res = await fetch('/api/' + path, {
    method: body ? 'POST' : 'GET', body: body && JSON.stringify(body),
    headers: me() ? { authorization: 'Bearer ' + me().token } : {}
  });
  if (res.status === 401 && me()) logout();
  const data = res.headers.get('content-type')?.includes('json') ? await res.json() : await res.blob();
  if (!res.ok) throw new Error(data.error || 'Something went wrong. Try again.');
  return data;
}
// cols: [key, heading, optional formatter that returns safe HTML]
export const table = (cols, rows, empty = 'Nothing here yet.') => rows.length
  ? `<div class="card"><table><thead><tr>${cols.map(c => `<th>${c[1]}</th>`).join('')}</tr></thead><tbody>${rows.map(r =>
      `<tr>${cols.map(([k, , f]) => `<td>${f ? f(r[k]) : esc(r[k])}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`
  : `<div class="card muted">${empty}</div>`;
export const form = (fields, action) => `<form class="card">${fields.map(([name, label, attrs = '']) =>
  `<label>${label}${Array.isArray(attrs)
    ? `<select name="${name}" required>${attrs.map(([v, t]) => `<option value="${esc(v)}">${esc(t)}</option>`).join('')}</select>`
    : `<input name="${name}" ${attrs} required>`}</label>`).join('')}<button>${action}</button><p class="msg" role="alert"></p></form>`;
export const onSubmit = (el, fn, target = el.querySelector('form')) => target?.addEventListener('submit', async e => {
  e.preventDefault();
  const f = e.target, button = f.querySelector('button'), msg = f.querySelector('.msg');
  button.disabled = true; msg.textContent = '';
  try { await fn(Object.fromEntries(new FormData(f))); }
  catch (err) { msg.textContent = err.message; }
  finally { button.disabled = false; }
});
// Shows a loading state, then the content, or an error with a retry button
export async function view(el, title, load) {
  el.innerHTML = `<h2>${title}</h2><p class="muted" role="status">Loading…</p>`;
  try {
    const html = await load();
    el.innerHTML = `<h2>${title}</h2>${html}`;
    return true;
  } catch (err) {
    el.innerHTML = `<h2>${title}</h2><div class="card" role="alert">${esc(err.message)} <button class="quiet">Try again</button></div>`;
    el.querySelector('button').onclick = () => el.connectedCallback ? el.connectedCallback() : location.reload();
    return false;
  }
}
