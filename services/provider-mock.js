module.exports = {
  async charge(amount) {
    return Number.isFinite(amount) && amount > 0 ? { ok: true, status: 'paid' } : { ok: false };
  },
  async verify() { return true; }
};
