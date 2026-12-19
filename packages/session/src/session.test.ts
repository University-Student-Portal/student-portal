// @vitest-environment jsdom
import { describe, it, expect, beforeEach, vi } from 'vitest'
import { login, logout, getToken, getUser, onSessionChange } from './index'

beforeEach(() => localStorage.clear())

describe('session', () => {
  it('starts with no session', () => {
    expect(getToken()).toBeNull()
    expect(getUser()).toBeNull()
  })

  it('logs in a demo student', async () => {
    const user = await login('student@portal.test', 'student123')
    expect(user.role).toBe('student')
    expect(getToken()).toMatch(/^mock\./)
    expect(getUser()?.name).toBe('Demo Student')
  })

  it('rejects bad credentials and stores nothing', async () => {
    await expect(login('x@y.z', 'nope')).rejects.toThrow('Invalid')
    expect(getToken()).toBeNull()
  })

  it('fires session:changed on login and logout', async () => {
    const callback = vi.fn()
    const off = onSessionChange(callback)
    await login('registrar@portal.test', 'registrar123')
    logout()
    expect(callback).toHaveBeenCalledTimes(2)
    off()
  })
  it('returns a stable user object between reads', async () => {
  await login('student@portal.test', 'student123')
  expect(getUser()).toBe(getUser())
})
})