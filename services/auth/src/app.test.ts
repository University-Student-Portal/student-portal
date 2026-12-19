import request from 'supertest'
import { describe, expect, it } from 'vitest'
import { createApp } from './app.ts'
import { createInMemoryUsers } from './users.ts'

const app = createApp(createInMemoryUsers(), 'test-secret')

async function loginAsStudent() {
  return request(app)
    .post('/auth/login')
    .send({ email: 'student@portal.test', password: 'student123' })
}

describe('POST /auth/login', () => {
  it('returns a token and the user, without any password data', async () => {
    const res = await loginAsStudent()
    expect(res.status).toBe(200)
    expect(res.body.token).toEqual(expect.any(String))
    expect(res.body.user).toEqual({
      id: 's1',
      name: 'Demo Student',
      role: 'student',
    })
    expect(JSON.stringify(res.body)).not.toContain('passwordHash')
  })

  it('rejects a wrong password', async () => {
    const res = await request(app)
      .post('/auth/login')
      .send({ email: 'student@portal.test', password: 'wrong' })
    expect(res.status).toBe(401)
  })

  it('rejects a request with missing fields', async () => {
    const res = await request(app).post('/auth/login').send({})
    expect(res.status).toBe(400)
  })
})

describe('GET /auth/me', () => {
  it('returns the user for a valid token', async () => {
    const { body } = await loginAsStudent()
    const res = await request(app)
      .get('/auth/me')
      .set('Authorization', `Bearer ${body.token}`)
    expect(res.status).toBe(200)
    expect(res.body.role).toBe('student')
  })

  it('rejects a missing token', async () => {
    expect((await request(app).get('/auth/me')).status).toBe(401)
  })

  it('rejects a garbage token', async () => {
    const res = await request(app)
      .get('/auth/me')
      .set('Authorization', 'Bearer not.a.token')
    expect(res.status).toBe(401)
  })
})