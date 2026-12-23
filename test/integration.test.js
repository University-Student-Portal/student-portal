const test = require('node:test'), assert = require('assert');
process.env.DB = ':memory:';
delete process.env.CHAPA_KEY;
const { sign } = require('../services/lib');
const notification = require('../services/notification');
const payments = require('../services/payments');
const listen = s => new Promise(r => s.listen(0, () => r('http://localhost:' + s.address().port)));
test('a payment creates a notification', async () => {
  process.env.NOTIFY_URL = await listen(notification);
  const url = await listen(payments);
  const headers = { authorization: 'Bearer ' + sign({ name: 'student1', role: 'student' }) };
  const res = await fetch(url, { method: 'POST', headers, body: JSON.stringify({ amount: 50 }) });
  assert.equal(res.status, 201);
  const inbox = await (await fetch(process.env.NOTIFY_URL, { headers })).json();
  assert.match(inbox[0].message, /50 ETB/);
  payments.close(); notification.close();
});
