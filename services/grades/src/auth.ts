import type { NextFunction, Request, Response } from 'express'
import jwt from 'jsonwebtoken'

export type Role = 'student' | 'registrar'

export interface AuthInfo {
  userId: string
  role: Role
}

export function requireAuth(secret: string, roles?: Role[]) {
  return (req: Request, res: Response, next: NextFunction) => {
    const header = req.headers.authorization ?? ''
    const token = header.startsWith('Bearer ') ? header.slice(7) : null
    if (!token) return res.status(401).json({ error: 'Missing token' })

    try {
      const payload = jwt.verify(token, secret) as jwt.JwtPayload
      const auth: AuthInfo = {
        userId: String(payload.sub),
        role: payload.role as Role,
      }
      if (roles && !roles.includes(auth.role)) {
        return res.status(403).json({ error: 'Not allowed for this role' })
      }
      res.locals.auth = auth
      return next()
    } catch {
      return res.status(401).json({ error: 'Invalid or expired token' })
    }
  }
}