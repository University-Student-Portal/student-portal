export type Role = 'student' | 'registrar'

export interface User {
  id: string
  name: string
  role: Role
}

interface StoredSession {
  token: string
  user: User
}

const KEY = 'portal.session'
const EVENT = 'session:changed'

// Demo accounts for the mock login. Replace with POST /auth/login
// once the Auth service is ready. Synthetic data only.
const DEMO_ACCOUNTS = [
  {
    email: 'student@portal.test',
    password: 'student123',
    user: { id: 's1', name: 'Demo Student', role: 'student' as Role },
  },
  {
    email: 'registrar@portal.test',
    password: 'registrar123',
    user: { id: 'r1', name: 'Demo Registrar', role: 'registrar' as Role },
  },
]

function read(): StoredSession | null {
  try {
    const raw = localStorage.getItem(KEY)
    return raw ? (JSON.parse(raw) as StoredSession) : null
  } catch {
    return null
  }
}

function notify() {
  window.dispatchEvent(new CustomEvent(EVENT))
}

export function getToken(): string | null {
  return read()?.token ?? null
}

export function getUser(): User | null {
  return read()?.user ?? null
}

export async function login(email: string, password: string): Promise<User> {
  const match = DEMO_ACCOUNTS.find(
    (a) => a.email === email && a.password === password,
  )
  if (!match) throw new Error('Invalid email or password')

  const token = `mock.${btoa(
    JSON.stringify({ sub: match.user.id, role: match.user.role }),
  )}`
  const session: StoredSession = { token, user: match.user }
  localStorage.setItem(KEY, JSON.stringify(session))
  notify()
  return match.user
}

export function logout(): void {
  localStorage.removeItem(KEY)
  notify()
}

export function onSessionChange(callback: () => void): () => void {
  window.addEventListener(EVENT, callback)
  return () => window.removeEventListener(EVENT, callback)
}