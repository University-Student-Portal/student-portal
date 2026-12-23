const http = require('http'), crypto = require('crypto');
const SECRET = process.env.SECRET || 'dev-secret';
const mac = s => crypto.createHmac('sha256', SECRET).update(s).digest('base64url');
const sign = u => { const b = Buffer.from(JSON.stringify({ ...u, exp: Date.now() + 3600e3 })).toString('base64url'); return b + '.' + mac(b); };
function verify(token) {
  const [b, s] = String(token).split('.');
  if (!b || s !== mac(b)) return null;
  const u = JSON.parse(Buffer.from(b, 'base64url'));
  return u.exp > Date.now() ? u : null;
}
// routes: { 'GET /': { roles: ['admin'] | null (public), fn } }
function app(routes) {
  return http.createServer(async (req, res) => {
    const send = (code, data, type = 'application/json') => {
      res.writeHead(code, { 'content-type': type });
      res.end(type === 'application/json' ? JSON.stringify(data) : data);
    };
    try {
      const url = new URL(req.url, 'http://x');
      const route = routes[`${req.method} ${url.pathname}`];
      if (!route) return send(404, { error: 'Not found' });
      const token = (req.headers.authorization || '').replace('Bearer ', '');
      const user = verify(token);
      if (route.roles && !user) return send(401, { error: 'Log in first' });
      if (route.roles && !route.roles.includes(user.role)) return send(403, { error: 'Not allowed for your role' });
      let raw = '';
      for await (const c of req) { raw += c; if (raw.length > 1e5) return send(413, { error: 'Too large' }); }
      let body = {};
      try { body = JSON.parse(raw || '{}') || {}; } catch { return send(400, { error: 'Invalid JSON' }); }
      const out = await route.fn({ user, body, url, token });
      send(out.status || 200, out.data, out.type);
    } catch (e) { console.error(e); send(500, { error: 'Server error' }); }
  });
}
async function notify(to, message) {
  try {
    await fetch((process.env.NOTIFY_URL || 'http://notification:3000') + '/', {
      method: 'POST', headers: { authorization: 'Bearer ' + sign({ role: 'service' }) },
      body: JSON.stringify({ to, message })
    });
  } catch (e) { console.error('notify failed', e.message); }
}
const start = (mod, server) => { if (require.main === mod) server.listen(process.env.PORT || 3000); };
module.exports = { app, sign, verify, notify, start };
