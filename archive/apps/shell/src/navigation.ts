import type { Role } from '@portal/session'

export interface NavItem {
  to: string
  label: string
  roles: Role[]
}

export const NAV_ITEMS: NavItem[] = [
  { to: '/', label: 'Home', roles: ['student', 'registrar'] },
  { to: '/courses', label: 'Courses', roles: ['student', 'registrar'] },
  { to: '/grades', label: 'Grades', roles: ['student', 'registrar'] },
  { to: '/payments', label: 'Payments', roles: ['student'] },
]

export function navFor(role: Role): NavItem[] {
  return NAV_ITEMS.filter((item) => item.roles.includes(role))
}