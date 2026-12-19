// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  configureSession,
  getToken,
  getUser,
  login,
  logout,
  onSessionChange,
} from './index'

const studentResponse = {
  token: 'jwt.token.here',
  user: { id: 's1', name: 'Demo Student', role: 'student' },
}

function mockFetch(status: number, body: unknown) {
  const fn = vi.fn().mockResolvedValue({
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  })
  vi.stubGlobal('fetch', fn)
  return fn
}

beforeEach(() => {
  localStorage.clear()
  configureSession({ authUrl: 'http://auth.test' })
})

afterEach(() => vi.unstubAllGlobals())

describe('session', () => {
  it('starts with no session', () => {
    expect(getToken()).toBeNull()
    expect(getUser()).toBeNull()
  })

  it('calls the auth service and stores the token and user', async () => {
    const fetchMock = mockFetch(200, studentResponse)
    const user = await login('student@portal.test', 'student123')

    expect(fetchMock).toHaveBeenCalledWith(
      'http://auth.test/auth/login',
      expect.objectContaining({ method: 'POST' }),
    )
    expect(user.role).toBe('student')
    expect(getToken()).toBe('jwt.token.here')
    expect(getUser()?.name).toBe('Demo Student')
  })

  it('rejects bad credentials and stores nothing', async () => {
    mockFetch(401, { error: 'Invalid email or password' })
    await expect(login('x@y.z', 'nope')).rejects.toThrow('Invalid')
    expect(getToken()).toBeNull()
  })

  it('reports an unreachable service', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')))
    await expect(login('a@b.c', 'x')).rejects.toThrow('Cannot reach')
    expect(getToken()).toBeNull()
  })

  it('fires session:changed on login and logout', async () => {
    mockFetch(200, studentResponse)
    const callback = vi.fn()
    const off = onSessionChange(callback)
    await login('student@portal.test', 'student123')
    logout()
    expect(callback).toHaveBeenCalledTimes(2)
    off()
  })

  it('returns a stable user object between reads', async () => {
    mockFetch(200, studentResponse)
    await login('student@portal.test', 'student123')
    expect(getUser()).toBe(getUser())
  })
})