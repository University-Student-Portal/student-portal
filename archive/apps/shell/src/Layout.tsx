import { Suspense } from 'react'
import { NavLink, Outlet } from 'react-router-dom'
import { logout } from '@portal/session'
import { navFor } from './navigation'
import { useUser } from './useUser'

export default function Layout() {
  const user = useUser()
  if (!user) return null

  return (
    <div className="app">
      <header className="header">
        <span className="brand">Student Portal</span>
        <div className="user">
          <span>
            {user.name} <small>({user.role})</small>
          </span>
          <button type="button" className="secondary" onClick={logout}>
            Log out
          </button>
        </div>
      </header>

      <nav className="sidebar" aria-label="Main">
        {navFor(user.role).map((item) => (
          <NavLink key={item.to} to={item.to} end={item.to === '/'}>
            {item.label}
          </NavLink>
        ))}
      </nav>

      <main className="content">
        <Suspense fallback={<p>Loading…</p>}>
          <Outlet />
        </Suspense>
      </main>
    </div>
  )
}