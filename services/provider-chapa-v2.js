// Chapa API v2 (api.chapa.global). Amounts are in cents; merchant_reference is at most 20 characters.
const key = process.env.CHAPA_KEY || '';
if (!key.startsWith('CHAPA_TEST_')) throw new Error('Only Chapa test keys are allowed');
const chapa = async (path, body, ref) => (await fetch('https://api.chapa.global/v2/payments/' + path, {
  method: body ? 'POST' : 'GET', body: body && JSON.stringify(body),
  headers: { authorization: 'Bearer ' + key, 'content-type': 'application/json', ...(ref && { 'idempotency-key': ref }) }
})).json();
const cents = amount => Math.round(amount * 100);
module.exports = {
  async charge(amount, ref) {
    if (!Number.isFinite(amount) || amount < 1) return { ok: false };
    const back = process.env.APP_URL || '';
    const r = await chapa('hosted', { amount: cents(amount), currency: 'ETB', merchant_reference: ref,
      ...(back.startsWith('https://') && { return_url: back }) }, ref);
    if (r.status !== 'success') console.error('Chapa refused the payment:', r.message);
    return r.status === 'success' ? { ok: true, status: 'pending', url: r.data.checkout_url } : { ok: false };
  },
  async verify(ref, amount) {
    const d = (await chapa(encodeURIComponent(ref) + '/verify')).data;
    return d?.status === 'SUCCESS' && (d.merchant_reference ?? d.merchant_referece) === ref && d.currency === 'ETB' &&
      d.amount >= cents(amount) // Chapa may add its service fee on top;
  }
};
