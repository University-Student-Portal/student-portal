import { api, me, table, form, onSubmit, view } from '/ds.js';
customElements.define('mfe-courses', class extends HTMLElement {
  async connectedCallback() {
    const admin = me().role === 'admin';
    const ok = await view(this, 'Courses', async () => {
      const [courses, enrolled, students] = await Promise.all([api('courses/'), api('courses/enrolments'), admin ? api('auth/students') : []]);
      if (!admin) return table([['code', 'Code'], ['title', 'Title']], courses.filter(c => enrolled.some(e => e.code === c.code)), 'You are not enrolled in any course yet.');
      return table([['code', 'Code'], ['title', 'Title']], courses, 'No courses yet.') +
        form([['code', 'Course code'], ['title', 'Course title']], 'Add course') +
        '<h2>Students</h2>' + form([['name', 'Username'], ['password', 'Password (6+ characters)', 'type="password" autocomplete="new-password"']], 'Add student') +
        form([['student', 'Student', students.map(s => [s, s])], ['code', 'Course', courses.map(c => [c.code, c.code])]], 'Enrol') +
        table([['student', 'Student'], ['code', 'Course']], enrolled, 'No enrolments yet.');
    });
    if (!ok || !admin) return;
    ['courses/', 'auth/students', 'courses/enrolments'].forEach((path, i) =>
      onSubmit(this, async f => { await api(path, f); await this.connectedCallback(); }, this.querySelectorAll('form')[i]));
  }
});
