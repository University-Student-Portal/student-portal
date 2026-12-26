const test = require('node:test'), assert = require('assert'), http = require('http');
const { DatabaseSync } = require('node:sqlite');
const outbox = require('../services/outbox');
test('a failed notification is kept and sent on the next attempt', async () => {
  const db = new DatabaseSync(':memory:');
  let up = false;
  const server = http.createServer((req, res) => { res.writeHead(up ? 201 : 503); res.end(); });
  await new Promise(r => server.listen(0, r));
  process.env.NOTIFY_URL = 'http://localhost:' + server.address().port;
  const notify = outbox(db), left = () => db.prepare('SELECT COUNT(*) AS n FROM outbox').get().n;
  await notify('Test', 'student1', 'first');
  assert.equal(left(), 1);
  up = true;
  await notify('Test', 'student1', 'second');
  assert.equal(left(), 0);
  server.close();
});
