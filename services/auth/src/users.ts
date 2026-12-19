import bcrypt from 'bcryptjs'

export type Role = 'student' | 'registrar'

export interface UserRecord {
  id: string
  email: string
  name: string
  role: Role
  passwordHash: string
}

export interface UserRepository {
  findByEmail(email: string): Promise<UserRecord | undefined>
  findById(id: string): Promise<UserRecord | undefined>
}

// Synthetic demo accounts only.
export function createInMemoryUsers(): UserRepository {
  const users: UserRecord[] = [
    {
      id: 's1',
      email: 'student@portal.test',
      name: 'Demo Student',
      role: 'student',
      passwordHash: bcrypt.hashSync('student123', 10),
    },
    {
      id: 'r1',
      email: 'registrar@portal.test',
      name: 'Demo Registrar',
      role: 'registrar',
      passwordHash: bcrypt.hashSync('registrar123', 10),
    },
  ]
  return {
    async findByEmail(email) {
      return users.find((u) => u.email === email)
    },
    async findById(id) {
      return users.find((u) => u.id === id)
    },
  }
}