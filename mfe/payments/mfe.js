import { api, me, esc, table, form, onSubmit, view } from '/ds.js';
const etb = v => esc(Number(v).toLocaleString()) + ' ETB';
customElements.define('mfe-payments', class extends HTMLElement {
  async load() {
    const rows = await api('payments/');
    if (me().role !== 'student') return rows;
    return Promise.all(rows.map(p => p.status === 'pending' ? api('payments/verify', { ref: p.ref }).catch(() => p) : p));
  }
  async connectedCallback(status = '') {
    const student = me().role === 'student';
    const ok = await view(this, 'Fee payments', async () => {
      const [fees, rows, dues] = await Promise.all([api('payments/fees'), this.load(), student ? [] : api('payments/dues')]);
      const open = new Set(rows.filter(p => p.status === 'pending').map(p => p.fee));
      const paid = new Set(rows.filter(p => p.status === 'paid').map(p => p.fee));
      return table([['name', 'Fee'], ['amount', 'Amount', etb],
          ...(student ? [['id', '', id => paid.has(fees.find(f => f.id === id).name)
            ? '<span class="badge">Paid</span>' : `<button data-fee="${Number(id)}">${open.has(fees.find(f => f.id === id).name) ? 'Continue payment' : 'Pay'}</button>`]] : [])], fees, 'No fees set yet.') +
        '<p class="msg" id="error" role="alert"></p>' +
        (student ? '' : form([['name', 'Fee name'], ['amount', 'Amount (ETB)', 'type="number" min="1" step="0.01"']], 'Add fee')) +
        (student ? '' : '<h2>Who has paid</h2>' + table([['student', 'Student'], ['fee', 'Fee'], ['amount', 'Amount', etb],
          ['status', 'Status', v => `<span class="badge ${v === 'paid' ? '' : 'pending'}">${{ paid: 'Paid', pending: 'Pending', unpaid: 'Not paid' }[v]}</span>`]], dues, 'No fees set yet.')) +
        '<h2>History</h2><p><label>Status <select><option value="">All</option>' +
        ['paid', 'pending'].map(s => `<option${s === status ? ' selected' : ''}>${s}</option>`).join('') + '</select></label></p>' +
        table([...(student ? [] : [['student', 'Student']]), ['fee', 'Fee'], ['amount', 'Amount', etb],
          ['status', 'Status', v => `<span class="badge ${esc(v)}">${v === 'paid' ? 'Paid' : 'Pending'}</span>`],
          ['ref', 'Reference']], rows.filter(p => !status || p.status === status), 'No payments match.') +
        '<p><button class="quiet" data-f="csv">Download CSV</button> <button class="quiet" data-f="pdf">Download PDF</button></p>';
    });
    if (!ok) return;
    const run = async (button, action) => {
      button.disabled = true;
      try { await action(); } catch (err) { this.querySelector('#error').textContent = err.message; }
      button.disabled = false;
    };
    this.querySelector('select').onchange = e => this.connectedCallback(e.target.value);
    this.querySelectorAll('[data-fee]').forEach(b => b.onclick = () => run(b, async () => {
      const p = await api('payments/', { feeId: Number(b.dataset.fee) });
      if (p.url) location.href = p.url; else await this.connectedCallback(status);
    }));
    this.querySelectorAll('[data-f]').forEach(b => b.onclick = () => run(b, async () => {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(await api(`report/payments?format=${b.dataset.f}&status=${status}`));
      a.download = 'payments.' + b.dataset.f; a.click();
    }));
    onSubmit(this, async f => { await api('payments/fees', { name: f.name, amount: Number(f.amount) }); await this.connectedCallback(status); });
  }
});
