// Payment adapter. Every provider has charge(amount, ref) and verify(ref, amount).
const key = process.env.CHAPA_KEY || '';
const name = process.env.PAYMENT_PROVIDER ||
  (key.startsWith('CHAPA_TEST_') ? 'chapa-v2' : key ? 'chapa' : 'mock');
if (!['mock', 'chapa', 'chapa-v2'].includes(name)) throw new Error('Unknown payment provider: ' + name);
module.exports = require('./provider-' + name);
