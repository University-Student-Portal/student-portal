const http = require('http'), crypto = require('crypto');
const SECRET = process.env.SECRET || 'dev-secret';
if (process.env.NODE_ENV === 'production' && (SECRET === 'dev-secret' || SECRET.length < 16))
  throw new Error('Set SECRET to a random value of at least 16 characters');
const mac = s => crypto.createHmac('sha256', SECRET).update(s).digest('base64url');
const sign = u => { const b = Buffer.from(JSON.stringify({ ...u, exp: Date.now() + 3600e3 })).toString('base64url'); return b + '.' + mac(b); };
function verify(token) {
  const [b, s] = String(token).split('.');
  if (!b || s !== mac(b)) return null;
  const u = JSON.parse(Buffer.from(b, 'base64url'));
  return u.exp > Date.now() ? u : null;
}
// Other apps authenticate with an API key: API_KEYS="groupa:long-key,groupb:other-key"
const KEYS = new Map((process.env.API_KEYS || '').split(',').map(p => p.trim().split(':'))
  .filter(([n, k]) => /^[\w-]+$/.test(n) && k?.length >= 16).map(([n, k]) => [k, n]));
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
      const key = req.headers['x-api-key'];
      const user = KEYS.has(key) ? { name: KEYS.get(key), role: 'app' } : verify(token);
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
// Delivers one event to the Notification service; returns false if it must be retried
async function deliver(event) {
  try {
    const res = await fetch((process.env.NOTIFY_URL || 'http://notification:3000') + '/', {
      method: 'POST', headers: { authorization: 'Bearer ' + sign({ role: 'service' }) },
      body: JSON.stringify(event), signal: AbortSignal.timeout(2000)
    });
    return res.ok;
  } catch (e) { console.error('notify failed, will retry:', e.message); return false; }
}
const start = (mod, server) => { if (require.main === mod) server.listen(process.env.PORT || 3000); };
module.exports = { app, sign, verify, deliver, start };
