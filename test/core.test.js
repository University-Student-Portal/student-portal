const test = require('node:test'), assert = require('assert');
const { sign, verify } = require('../services/lib');
const provider = require('../services/provider');
test('token round trip and tampering', () => {
  const t = sign({ name: 'a', role: 'student' });
  assert.equal(verify(t).role, 'student');
  assert.equal(verify(t + 'x'), null);
});
test('payment adapter contract', async () => {
  assert.equal((await provider.charge(100)).ok, true);
  assert.equal((await provider.charge(-1)).ok, false);
});
