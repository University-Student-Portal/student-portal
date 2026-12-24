import { Component } from 'react'
import type { ReactNode } from 'react'

interface Props {
  name: string
  children: ReactNode
}

interface State {
  failed: boolean
}

export default class RemoteBoundary extends Component<Props, State> {
  state: State = { failed: false }

  static getDerivedStateFromError(): State {
    return { failed: true }
  }

  componentDidCatch(error: unknown) {
    console.error(`[${this.props.name}] failed to load or crashed`, error)
  }

  render() {
    if (this.state.failed) {
      return (
        <div role="alert" className="remote-error">
          <h2>{this.props.name} is unavailable</h2>
          <p>The rest of the portal is still working.</p>
          <button type="button" onClick={() => window.location.reload()}>
            Try again
          </button>
        </div>
      )
    }
    return this.props.children
  }
}