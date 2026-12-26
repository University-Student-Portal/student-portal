// Payment adapter: charge(amount, ref) and verify(ref, amount). Mock unless a Chapa TEST key is set.
const key = process.env.CHAPA_KEY || '';
if (!key.startsWith('CHASECK_TEST')) throw new Error('Only Chapa test keys are allowed');
const chapa = async (path, body) => (await fetch('https://api.chapa.co/v1/transaction/' + path, {
  method: body ? 'POST' : 'GET', body: body && JSON.stringify(body),
  headers: { authorization: 'Bearer ' + key, 'content-type': 'application/json' }
})).json();
module.exports = {
  async charge(amount, ref) {
    if (!Number.isFinite(amount) || amount <= 0) return { ok: false };
    const r = await chapa('initialize', { amount: String(amount), currency: 'ETB', tx_ref: ref,
      return_url: process.env.APP_URL || 'http://localhost:8080' });
    if (r.status !== 'success') console.error('Chapa refused the payment:', JSON.stringify(r.message));
    return r.status === 'success' ? { ok: true, status: 'pending', url: r.data.checkout_url } : { ok: false };
  },
  async verify(ref, amount) {
    const d = (await chapa('verify/' + encodeURIComponent(ref))).data;
    return d?.status === 'success' && d.currency === 'ETB' && Number(String(d.amount).replace(/,/g, '')) === amount;
  }
};
