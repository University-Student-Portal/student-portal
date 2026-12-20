// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import RemoteBoundary from './RemoteBoundary'

function Boom(): null {
  throw new Error('remote failed')
}

afterEach(cleanup)

describe('RemoteBoundary', () => {
  it('renders its child when nothing fails', () => {
    render(
      <RemoteBoundary name="Courses">
        <p>Courses content</p>
      </RemoteBoundary>,
    )
    expect(screen.getByText('Courses content')).toBeTruthy()
  })

  it('shows an unavailable message when the child throws', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {})
    render(
      <RemoteBoundary name="Grades">
        <Boom />
      </RemoteBoundary>,
    )
    expect(screen.getByRole('alert').textContent).toContain('Grades is unavailable')
    expect(spy).toHaveBeenCalled()
    spy.mockRestore()
  })

  it('only affects the remote that failed', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {})
    render(
      <>
        <RemoteBoundary name="Grades">
          <Boom />
        </RemoteBoundary>
        <RemoteBoundary name="Courses">
          <p>Courses content</p>
        </RemoteBoundary>
      </>,
    )
    expect(screen.getByText('Courses content')).toBeTruthy()
    expect(screen.getByRole('alert').textContent).toContain('Grades')
    spy.mockRestore()
  })
})