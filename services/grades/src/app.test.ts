import jwt from 'jsonwebtoken'
import request from 'supertest'
import { describe, expect, it } from 'vitest'
import { createApp } from './app.ts'
import { createInMemoryGrades, letterFor } from './data.ts'
import type { EventPublisher, PortalEvent } from './events.ts'

const SECRET = 'test-secret'

function freshApp(publisher?: EventPublisher) {
  const events: PortalEvent[] = []
  const fake: EventPublisher = publisher ?? {
    async publish(event) {
      events.push(event)
    },
  }
  return { app: createApp(createInMemoryGrades(), fake, SECRET), events }
}

function tokenFor(sub: string, role: 'student' | 'registrar') {
  return `Bearer ${jwt.sign({ sub, role }, SECRET, { expiresIn: '1h' })}`
}

const registrar = tokenFor('r1', 'registrar')
const student1 = tokenFor('s1', 'student')
const student2 = tokenFor('s2', 'student')

function publishGrade(
  app: ReturnType<typeof createApp>,
  studentId: string,
  courseId: string,
  score: number,
) {
  return request(app)
    .put('/grades')
    .set('Authorization', registrar)
    .send({ studentId, courseId, score })
}

describe('letterFor', () => {
  it('maps scores to letters at the boundaries', () => {
    expect(letterFor(100)).toBe('A')
    expect(letterFor(90)).toBe('A')
    expect(letterFor(89.9)).toBe('B')
    expect(letterFor(70)).toBe('C')
    expect(letterFor(60)).toBe('D')
    expect(letterFor(59)).toBe('F')
  })
})

describe('publishing grades', () => {
  it('creates a grade and emits grade.published', async () => {
    const { app, events } = freshApp()
    const res = await publishGrade(app, 's1', 'c1', 91)

    expect(res.status).toBe(201)
    expect(res.body).toMatchObject({ studentId: 's1', courseId: 'c1', score: 91, letter: 'A' })
    expect(events).toHaveLength(1)
    expect(events[0].type).toBe('grade.published')
    expect(events[0].data).toMatchObject({ studentId: 's1', courseId: 'c1', letter: 'A' })
  })

  it('updates an existing grade instead of duplicating it', async () => {
    const { app } = freshApp()
    expect((await publishGrade(app, 's1', 'c1', 50)).status).toBe(201)
    const updated = await publishGrade(app, 's1', 'c1', 80)
    expect(updated.status).toBe(200)
    expect(updated.body.letter).toBe('B')

    const all = await request(app).get('/grades').set('Authorization', registrar)
    expect(all.body).toHaveLength(1)
  })

  it('rejects scores outside 0 to 100 and missing fields', async () => {
    const { app } = freshApp()
    expect((await publishGrade(app, 's1', 'c1', 101)).status).toBe(400)
    expect((await publishGrade(app, 's1', 'c1', -1)).status).toBe(400)
    const missing = await request(app).put('/grades').set('Authorization', registrar).send({})
    expect(missing.status).toBe(400)
  })

  it('returns 404 for an unknown student', async () => {
    const { app } = freshApp()
    expect((await publishGrade(app, 'nobody', 'c1', 70)).status).toBe(404)
  })

  it('still saves the grade when event delivery fails', async () => {
    const failing: EventPublisher = {
      async publish() {
        throw new Error('notification service down')
      },
    }
    const { app } = freshApp(failing)
    expect((await publishGrade(app, 's1', 'c1', 75)).status).toBe(201)
    const all = await request(app).get('/grades').set('Authorization', registrar)
    expect(all.body).toHaveLength(1)
  })
})

describe('permissions', () => {
  it('rejects requests without a token', async () => {
    const { app } = freshApp()
    expect((await request(app).get('/grades/me')).status).toBe(401)
  })

  it('does not let a student publish or list all grades', async () => {
    const { app } = freshApp()
    const put = await request(app)
      .put('/grades')
      .set('Authorization', student1)
      .send({ studentId: 's1', courseId: 'c1', score: 100 })
    expect(put.status).toBe(403)
    expect((await request(app).get('/grades').set('Authorization', student1)).status).toBe(403)
  })

  it('does not let a registrar use /grades/me', async () => {
    const { app } = freshApp()
    expect((await request(app).get('/grades/me').set('Authorization', registrar)).status).toBe(403)
  })
})

describe('reading grades', () => {
  it('shows a student only their own grades', async () => {
    const { app } = freshApp()
    await publishGrade(app, 's1', 'c1', 90)
    await publishGrade(app, 's2', 'c1', 60)

    const mine = await request(app).get('/grades/me').set('Authorization', student1)
    expect(mine.body).toHaveLength(1)
    expect(mine.body[0].studentId).toBe('s1')

    const other = await request(app).get('/grades/me').set('Authorization', student2)
    expect(other.body[0].studentId).toBe('s2')
  })

  it('lets a registrar filter by course and student', async () => {
    const { app } = freshApp()
    await publishGrade(app, 's1', 'c1', 90)
    await publishGrade(app, 's1', 'c2', 80)
    await publishGrade(app, 's2', 'c1', 70)

    const byCourse = await request(app).get('/grades?courseId=c1').set('Authorization', registrar)
    expect(byCourse.body).toHaveLength(2)

    const byBoth = await request(app)
      .get('/grades?courseId=c1&studentId=s2')
      .set('Authorization', registrar)
    expect(byBoth.body).toHaveLength(1)
    expect(byBoth.body[0].score).toBe(70)
  })

  it('lists the roster for a registrar only', async () => {
    const { app } = freshApp()
    const ok = await request(app).get('/students').set('Authorization', registrar)
    expect(ok.status).toBe(200)
    expect(ok.body.length).toBeGreaterThan(0)
    expect((await request(app).get('/students').set('Authorization', student1)).status).toBe(403)
  })
})