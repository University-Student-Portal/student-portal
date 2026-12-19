import jwt from 'jsonwebtoken'
import request from 'supertest'
import { describe, expect, it } from 'vitest'
import { createApp } from './app.ts'
import { createInMemoryCourses } from './data.ts'

const SECRET = 'test-secret'

function freshApp() {
  return createApp(createInMemoryCourses(), SECRET)
}

function tokenFor(sub: string, role: 'student' | 'registrar') {
  return `Bearer ${jwt.sign({ sub, role }, SECRET, { expiresIn: '1h' })}`
}

const student = tokenFor('s1', 'student')
const registrar = tokenFor('r1', 'registrar')

describe('authentication', () => {
  it('rejects requests without a token', async () => {
    expect((await request(freshApp()).get('/courses')).status).toBe(401)
  })

  it('rejects a token signed with a different secret', async () => {
    const bad = `Bearer ${jwt.sign({ sub: 's1', role: 'student' }, 'other-secret')}`
    const res = await request(freshApp()).get('/courses').set('Authorization', bad)
    expect(res.status).toBe(401)
  })
})

describe('courses', () => {
  it('lists the catalogue for any logged-in user', async () => {
    const res = await request(freshApp()).get('/courses').set('Authorization', registrar)
    expect(res.status).toBe(200)
    expect(res.body.length).toBeGreaterThan(0)
    expect(res.body[0]).toHaveProperty('code')
  })

  it('returns one course, or 404', async () => {
    const app = freshApp()
    const ok = await request(app).get('/courses/c1').set('Authorization', student)
    expect(ok.status).toBe(200)
    expect(ok.body.id).toBe('c1')

    const missing = await request(app).get('/courses/nope').set('Authorization', student)
    expect(missing.status).toBe(404)
  })
})

describe('enrollments', () => {
  it('lets a student enrol and then lists the enrollment', async () => {
    const app = freshApp()
    const created = await request(app)
      .post('/enrollments')
      .set('Authorization', student)
      .send({ courseId: 'c1' })
    expect(created.status).toBe(201)
    expect(created.body.course.code).toBe('SWEG5107')

    const mine = await request(app).get('/enrollments/me').set('Authorization', student)
    expect(mine.status).toBe(200)
    expect(mine.body).toHaveLength(1)
    expect(mine.body[0].courseId).toBe('c1')
  })

  it('rejects a duplicate enrollment with 409', async () => {
    const app = freshApp()
    const send = () =>
      request(app).post('/enrollments').set('Authorization', student).send({ courseId: 'c2' })
    expect((await send()).status).toBe(201)
    expect((await send()).status).toBe(409)
  })

  it('returns 404 for an unknown course and 400 for a missing courseId', async () => {
    const app = freshApp()
    const unknown = await request(app)
      .post('/enrollments')
      .set('Authorization', student)
      .send({ courseId: 'nope' })
    expect(unknown.status).toBe(404)

    const empty = await request(app).post('/enrollments').set('Authorization', student).send({})
    expect(empty.status).toBe(400)
  })

  it('does not let a registrar enrol', async () => {
    const res = await request(freshApp())
      .post('/enrollments')
      .set('Authorization', registrar)
      .send({ courseId: 'c1' })
    expect(res.status).toBe(403)
  })

  it('keeps each student\'s enrollments separate', async () => {
    const app = freshApp()
    await request(app)
      .post('/enrollments')
      .set('Authorization', student)
      .send({ courseId: 'c1' })
    const other = await request(app)
      .get('/enrollments/me')
      .set('Authorization', tokenFor('s2', 'student'))
    expect(other.body).toEqual([])
  })
})