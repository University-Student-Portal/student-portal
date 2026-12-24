import { api, me, table, form, onSubmit, view } from '/ds.js';
customElements.define('mfe-grades', class extends HTMLElement {
  async connectedCallback() {
    const admin = me().role === 'admin';
    const ok = await view(this, 'Grades', async () =>
      table([...(admin ? [['student', 'Student']] : []), ['course', 'Course'], ['grade', 'Grade']], await api('grades/'), 'No grades posted yet.') +
      '<p><button class="quiet" data-f="csv">Download CSV</button> <button class="quiet" data-f="pdf">Download PDF</button> <span class="msg" role="alert"></span></p>' +
      (admin ? form([['student', 'Student username'], ['course', 'Course code'], ['grade', 'Grade']], 'Post grade') : ''));
    if (!ok) return;
    this.querySelectorAll('[data-f]').forEach(b => b.onclick = async () => {
      const msg = b.parentElement.querySelector('.msg');
      b.disabled = true; msg.textContent = '';
      try {
        const a = document.createElement('a');
        a.href = URL.createObjectURL(await api('report/grades?format=' + b.dataset.f));
        a.download = 'grades.' + b.dataset.f; a.click();
      } catch (err) { msg.textContent = err.message; }
      b.disabled = false;
    });
    onSubmit(this, async f => { await api('grades/', f); await this.connectedCallback(); });
  }
});
