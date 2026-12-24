// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Role } from '@portal/session'
import RequireAuth from './RequireAuth'

const session = vi.hoisted(() => ({
  user: null as null | { id: string; name: string; role: string },
}))

vi.mock('@portal/session', () => ({
  getUser: () => session.user,
  onSessionChange: () => () => {},
}))

function renderAt(path: string, roles?: Role[]) {
  render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/login" element={<p>Login page</p>} />
        <Route path="/" element={<p>Home page</p>} />
        <Route element={<RequireAuth roles={roles} />}>
          <Route path="/secret" element={<p>Secret page</p>} />
        </Route>
      </Routes>
    </MemoryRouter>,
  )
}

beforeEach(() => {
  session.user = null
})

afterEach(cleanup)

describe('RequireAuth', () => {
  it('redirects a logged-out visitor to /login', () => {
    renderAt('/secret')
    expect(screen.getByText('Login page')).toBeTruthy()
    expect(screen.queryByText('Secret page')).toBeNull()
  })

  it('lets any logged-in user through when no roles are required', () => {
    session.user = { id: 's1', name: 'Demo Student', role: 'student' }
    renderAt('/secret')
    expect(screen.getByText('Secret page')).toBeTruthy()
  })

  it('lets a user with an allowed role through', () => {
    session.user = { id: 's1', name: 'Demo Student', role: 'student' }
    renderAt('/secret', ['student'])
    expect(screen.getByText('Secret page')).toBeTruthy()
  })

  it('sends a user with the wrong role to the home page', () => {
    session.user = { id: 'r1', name: 'Demo Registrar', role: 'registrar' }
    renderAt('/secret', ['student'])
    expect(screen.getByText('Home page')).toBeTruthy()
    expect(screen.queryByText('Secret page')).toBeNull()
  })
})