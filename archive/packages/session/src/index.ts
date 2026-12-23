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




let cachedRaw: string | null = null
let cachedSession: StoredSession | null = null

function read(): StoredSession | null {
  const raw = localStorage.getItem(KEY)
  if (raw === cachedRaw) return cachedSession
  cachedRaw = raw
  try {
    cachedSession = raw ? (JSON.parse(raw) as StoredSession) : null
  } catch {
    cachedSession = null
  }
  return cachedSession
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

let authUrl = 'http://localhost:4001'

// The shell calls this once at startup so the URL comes from an
// environment variable and is not hard-coded in the package.
export function configureSession(options: { authUrl?: string }) {
  if (options.authUrl) authUrl = options.authUrl.replace(/\/$/, '')
}

export async function login(email: string, password: string): Promise<User> {
  let res: Response
  try {
    res = await fetch(`${authUrl}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    })
  } catch {
    throw new Error('Cannot reach the login service')
  }
  if (res.status === 401) throw new Error('Invalid email or password')
  if (!res.ok) throw new Error('Login failed')

  const data = (await res.json()) as { token: string; user: User }
  const session: StoredSession = { token: data.token, user: data.user }
  localStorage.setItem(KEY, JSON.stringify(session))
  notify()
  return data.user
}

export function logout(): void {
  localStorage.removeItem(KEY)
  notify()
}

export function onSessionChange(callback: () => void): () => void {
  window.addEventListener(EVENT, callback)
  window.addEventListener('storage', callback) // keeps other browser tabs in sync
  return () => {
    window.removeEventListener(EVENT, callback)
    window.removeEventListener('storage', callback)
  }
}