import { api, me, esc, table, form, onSubmit, view } from '/ds.js';
customElements.define('mfe-payments', class extends HTMLElement {
  async load() {
    const rows = await api('payments/');
    if (me().role !== 'student') return rows;
    return Promise.all(rows.map(p => p.status === 'pending' ? api('payments/verify', { ref: p.ref }).catch(() => p) : p));
  }
  async connectedCallback() {
    const student = me().role === 'student';
    const ok = await view(this, 'Fee payments', async () =>
      (student ? form([['amount', 'Amount (ETB)', 'type="number" min="1" step="0.01"']], 'Pay in test mode') : '') +
      table([...(student ? [] : [['student', 'Student']]),
        ['amount', 'Amount', v => esc(Number(v).toLocaleString()) + ' ETB'],
        ['status', 'Status', v => `<span class="badge ${esc(v)}">${v === 'paid' ? 'Paid' : 'Pending'}</span>`],
        ['ref', 'Reference']], await this.load(), 'No payments yet.'));
    if (ok) onSubmit(this, async f => {
      const p = await api('payments/', { amount: Number(f.amount) });
      if (p.url) location.href = p.url; else await this.connectedCallback();
    });
  }
});
