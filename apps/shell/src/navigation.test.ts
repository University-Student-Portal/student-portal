import { describe, expect, it } from 'vitest'
import { navFor } from './navigation'

describe('navFor', () => {
  it('gives a student all four links', () => {
    expect(navFor('student').map((i) => i.label)).toEqual([
      'Home',
      'Courses',
      'Grades',
      'Payments',
    ])
  })

  it('hides Payments from a registrar', () => {
    const labels = navFor('registrar').map((i) => i.label)
    expect(labels).toEqual(['Home', 'Courses', 'Grades'])
    expect(labels).not.toContain('Payments')
  })
})