import { api, me, table, form, onSubmit, view } from '/ds.js';
customElements.define('mfe-courses', class extends HTMLElement {
  async connectedCallback() {
    const ok = await view(this, 'Courses', async () =>
      table([['code', 'Code'], ['title', 'Title']], await api('courses/'), 'No courses yet.') +
      (me().role === 'admin' ? form([['code', 'Course code'], ['title', 'Course title']], 'Add course') : ''));
    if (ok) onSubmit(this, async f => { await api('courses/', f); await this.connectedCallback(); });
  }
});
