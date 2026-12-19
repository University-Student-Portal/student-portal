import { Navigate, Outlet, useLocation } from 'react-router-dom'
import type { Role } from '@portal/session'
import { useUser } from './useUser'

export default function RequireAuth({ roles }: { roles?: Role[] }) {
  const user = useUser()
  const location = useLocation()

  if (!user) return <Navigate to="/login" replace state={{ from: location }} />
  if (roles && !roles.includes(user.role)) return <Navigate to="/" replace />
  return <Outlet />
}