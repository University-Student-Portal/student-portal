import bcrypt from 'bcryptjs'
import cors from 'cors'
import express from 'express'
import jwt from 'jsonwebtoken'
import type { UserRepository } from './users.ts'

export function createApp(users: UserRepository, jwtSecret: string) {
  const app = express()
  app.use(cors())
  app.use(express.json())

  app.post('/auth/login', async (req, res) => {
    const { email, password } = req.body ?? {}
    if (typeof email !== 'string' || typeof password !== 'string') {
      return res.status(400).json({ error: 'email and password are required' })
    }
    const user = await users.findByEmail(email)
    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      return res.status(401).json({ error: 'Invalid email or password' })
    }
    const token = jwt.sign({ sub: user.id, role: user.role }, jwtSecret, {
      expiresIn: '8h',
    })
    return res.json({
      token,
      user: { id: user.id, name: user.name, role: user.role },
    })
  })

  app.get('/auth/me', async (req, res) => {
    const header = req.headers.authorization ?? ''
    const token = header.startsWith('Bearer ') ? header.slice(7) : null
    if (!token) return res.status(401).json({ error: 'Missing token' })
    try {
      const payload = jwt.verify(token, jwtSecret) as jwt.JwtPayload
      const user = await users.findById(String(payload.sub))
      if (!user) return res.status(401).json({ error: 'Unknown user' })
      return res.json({ id: user.id, name: user.name, role: user.role })
    } catch {
      return res.status(401).json({ error: 'Invalid or expired token' })
    }
  })

  return app
}