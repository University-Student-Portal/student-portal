import { api, me, table, form, esc, onSubmit, view } from '/ds.js';
customElements.define('mfe-grades', class extends HTMLElement {
  async connectedCallback(course = '') {
    const admin = me().role === 'admin';
    const ok = await view(this, 'Grades', async () => {
      const [grades, courses] = await Promise.all([api('grades/'), api('courses/')]);
      const rows = grades.filter(g => !course || g.course === course);
      return '<p><label>Course <select name="filter"><option value="">All courses</option>' +
        courses.map(c => `<option value="${esc(c.code)}"${c.code === course ? ' selected' : ''}>${esc(c.code)}</option>`).join('') +
        '</select></label></p>' +
        table([...(admin ? [['student', 'Student']] : []), ['course', 'Course'], ['grade', 'Grade']], rows, 'No grades match.') +
        '<p><button class="quiet" data-f="csv">Download CSV</button> <button class="quiet" data-f="pdf">Download PDF</button> <span class="msg" role="alert"></span></p>' +
        (admin ? form([['student', 'Student username'], ['course', 'Course code'], ['grade', 'Grade']], 'Post grade') : '');
    });
    if (!ok) return;
    this.querySelector('select').onchange = e => this.connectedCallback(e.target.value);
    const query = course ? '&course=' + encodeURIComponent(course) : '';
    this.querySelectorAll('[data-f]').forEach(b => b.onclick = async () => {
      const msg = b.parentElement.querySelector('.msg');
      b.disabled = true; msg.textContent = '';
      try {
        const a = document.createElement('a');
        a.href = URL.createObjectURL(await api('report/grades?format=' + b.dataset.f + query));
        a.download = 'grades.' + b.dataset.f; a.click();
      } catch (err) { msg.textContent = err.message; }
      b.disabled = false;
    });
    onSubmit(this, async f => { await api('grades/', f); await this.connectedCallback(course); });
  }
});