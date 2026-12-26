const test = require('node:test'), assert = require('assert');
process.env.CHAPA_KEY = 'CHAPA_TEST_fake';
delete process.env.PAYMENT_PROVIDER;
const provider = require('../services/provider');
test('chapa v2: sends cents and only accepts a matching successful payment', async () => {
  let sent, data;
  global.fetch = async (url, options) => {
    if (options.body) sent = JSON.parse(options.body);
    return { json: async () => options.body ? { status: 'success', data: { checkout_url: 'https://x' } } : { data } };
  };
  assert.equal((await provider.charge(500, 'fee-1')).status, 'pending');
  assert.equal(sent.amount, 50000);
  data = { status: 'SUCCESS', merchant_reference: 'fee-1', currency: 'ETB', amount: 50000 };
  assert.equal(await provider.verify('fee-1', 500), true);
  data.status = 'PENDING';
  assert.equal(await provider.verify('fee-1', 500), false);
});
