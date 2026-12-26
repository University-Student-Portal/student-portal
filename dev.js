// Local runner without Docker: starts the six services and a small gateway on http://localhost:8080.
// It mirrors gateway/default.conf. Docker Compose remains the real deployment.
const { spawn } = require('child_process'), http = require('http'), fs = require('fs'), path = require('path');
const root = __dirname;
const ports = { auth: 3101, courses: 3102, grades: 3103, payments: 3104, notification: 3105, report: 3106 };
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };
fs.mkdirSync(path.join(root, 'data'), { recursive: true });

const children = Object.entries(ports).map(([name, port]) => spawn('node', [name + '.js'], {
  cwd: path.join(root, 'services'), stdio: 'inherit',
  env: { ...process.env, SERVICE: name, PORT: port, DB: path.join(root, 'data', name + '.db'),
    NOTIFY_URL: `http://localhost:${ports.notification}`, GRADES_URL: `http://localhost:${ports.grades}/`,
    PAYMENTS_URL: `http://localhost:${ports.payments}/`,
    AUTH_URL: `http://localhost:${ports.auth}/`,
    COURSES_URL: `http://localhost:${ports.courses}/` }
}));
const stop = () => { children.forEach(c => c.kill()); process.exit(); };
process.on('SIGINT', stop); process.on('SIGTERM', stop);

const serveFile = (base, rel, res) => {
  const file = path.join(base, rel === '' ? 'index.html' : rel);
  if (!file.startsWith(base + path.sep) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); return res.end('Not found'); }
  res.writeHead(200, { 'content-type': mime[path.extname(file)] || 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
};

http.createServer((req, res) => {
  const { pathname, search } = new URL(req.url, 'http://x');
  let m = pathname.match(/^\/api\/(\w+)\/(.*)$/);
  if (m && ports[m[1]]) {
    const up = http.request({ host: 'localhost', port: ports[m[1]], path: '/' + m[2] + search, method: req.method, headers: req.headers }, r => {
      res.writeHead(r.statusCode, r.headers); r.pipe(res);
    });
    up.on('error', () => { res.writeHead(502, { 'content-type': 'application/json' }); res.end(JSON.stringify({ error: 'Service unavailable' })); });
    return req.pipe(up);
  }
  m = pathname.match(/^\/mfe\/(\w+)\/(.*)$/);
  if (m) return serveFile(path.join(root, 'mfe', m[1]), m[2], res);
  serveFile(path.join(root, 'shell'), pathname.slice(1), res);
}).listen(8080, () => console.log('Portal running at http://localhost:8080'));