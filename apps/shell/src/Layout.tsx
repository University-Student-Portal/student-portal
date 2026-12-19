import { Suspense } from 'react'
import { Link, Outlet } from 'react-router-dom'
import { logout } from '@portal/session'
import { useUser } from './useUser'

export default function Layout() {
  const user = useUser()

  return (
    <>
      <nav>
        <Link to="/">Home</Link> <Link to="/courses">Courses</Link>{' '}
<Link to="/grades">Grades</Link> <Link to="/payments">Payments</Link>
        <span>
          {user?.name} ({user?.role}){' '}
          <button type="button" onClick={logout}>Log out</button>
        </span>
      </nav>
      <Suspense fallback={<p>Loading…</p>}>
        <Outlet />
      </Suspense>
    </>
  )
}