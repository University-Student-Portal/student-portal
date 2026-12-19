import { Suspense } from 'react'
import { NavLink, Outlet } from 'react-router-dom'
import { logout } from '@portal/session'
import { navFor } from './navigation'
import { useUser } from './useUser'

export default function Layout() {
  const user = useUser()
  if (!user) return null

  return (
    <>
      <nav>
        {navFor(user.role).map((item) => (
          <NavLink key={item.to} to={item.to} end={item.to === '/'}>
            {item.label}
          </NavLink>
        ))}
        <span>
          {user.name} ({user.role}){' '}
          <button type="button" onClick={logout}>
            Log out
          </button>
        </span>
      </nav>
      <Suspense fallback={<p>Loading…</p>}>
        <Outlet />
      </Suspense>
    </>
  )
}