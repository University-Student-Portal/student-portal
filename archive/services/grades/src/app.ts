import cors from 'cors'
import express from 'express'
import { requireAuth } from './auth.ts'
import type { AuthInfo } from './auth.ts'
import type { GradeRepository } from './data.ts'
import type { EventPublisher } from './events.ts'

export function createApp(
  repo: GradeRepository,
  publisher: EventPublisher,
  jwtSecret: string,
) {
  const app = express()
  app.use(cors())
  app.use(express.json())

  const registrarOnly = requireAuth(jwtSecret, ['registrar'])
  const studentOnly = requireAuth(jwtSecret, ['student'])

  app.get('/students', registrarOnly, async (_req, res) => {
    res.json(await repo.listStudents())
  })

  app.get('/grades', registrarOnly, async (req, res) => {
    const courseId = typeof req.query.courseId === 'string' ? req.query.courseId : undefined
    const studentId = typeof req.query.studentId === 'string' ? req.query.studentId : undefined
    res.json(await repo.list({ courseId, studentId }))
  })

  app.get('/grades/me', studentOnly, async (_req, res) => {
    const auth = res.locals.auth as AuthInfo
    res.json(await repo.list({ studentId: auth.userId }))
  })

  app.put('/grades', registrarOnly, async (req, res) => {
    const { studentId, courseId, score } = req.body ?? {}
    if (
      typeof studentId !== 'string' ||
      typeof courseId !== 'string' ||
      typeof score !== 'number' ||
      !Number.isFinite(score) ||
      score < 0 ||
      score > 100
    ) {
      return res
        .status(400)
        .json({ error: 'studentId, courseId and a score from 0 to 100 are required' })
    }

    const student = await repo.findStudent(studentId)
    if (!student) return res.status(404).json({ error: 'Student not found' })

    const { grade, created } = await repo.upsert(studentId, courseId, score)

    try {
      await publisher.publish({
        type: 'grade.published',
        occurredAt: grade.publishedAt,
        data: {
          studentId,
          studentName: student.name,
          courseId,
          score: grade.score,
          letter: grade.letter,
        },
      })
    } catch (err) {
      console.warn('Event publishing failed:', err)
    }

    return res.status(created ? 201 : 200).json(grade)
  })

  return app
}