import cors from 'cors'
import express from 'express'
import { requireAuth } from './auth.ts'
import type { AuthInfo } from './auth.ts'
import type { CourseRepository } from './data.ts'

export function createApp(repo: CourseRepository, jwtSecret: string) {
  const app = express()
  app.use(cors())
  app.use(express.json())

  const anyUser = requireAuth(jwtSecret)
  const studentOnly = requireAuth(jwtSecret, ['student'])

  app.get('/courses', anyUser, async (_req, res) => {
    res.json(await repo.list())
  })

  app.get('/courses/:id', anyUser, async (req, res) => {
    const course = await repo.get(String(req.params.id))
    if (!course) return res.status(404).json({ error: 'Course not found' })
    return res.json(course)
  })

  app.post('/enrollments', studentOnly, async (req, res) => {
    const { courseId } = req.body ?? {}
    if (typeof courseId !== 'string') {
      return res.status(400).json({ error: 'courseId is required' })
    }
    const course = await repo.get(courseId)
    if (!course) return res.status(404).json({ error: 'Course not found' })

    const auth = res.locals.auth as AuthInfo
    const enrollment = await repo.enroll(auth.userId, courseId)
    if (!enrollment) {
      return res.status(409).json({ error: 'Already enrolled in this course' })
    }
    return res.status(201).json({
      id: enrollment.id,
      courseId: enrollment.courseId,
      enrolledAt: enrollment.enrolledAt,
      course,
    })
  })

  app.get('/enrollments/me', studentOnly, async (_req, res) => {
    const auth = res.locals.auth as AuthInfo
    const enrollments = await repo.listEnrollments(auth.userId)
    const result = []
    for (const e of enrollments) {
      result.push({
        id: e.id,
        courseId: e.courseId,
        enrolledAt: e.enrolledAt,
        course: await repo.get(e.courseId),
      })
    }
    res.json(result)
  })

  return app
}