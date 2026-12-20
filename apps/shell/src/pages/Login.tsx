import { useState } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { login } from '@portal/session'
import { useUser } from '../useUser'

export default function Login() {
  const user = useUser()
  const location = useLocation()
  const from = location.state?.from?.pathname ?? '/'

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)

  if (user) return <Navigate to={from} replace />

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    try {
      await login(email, password)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed')
    }
  }
  return (
    <div className="login-page">
      <div className="login-card">
        <h1>Student Portal</h1>
        <form onSubmit={handleSubmit}>
          <label>
            Email
            <input value={email} onChange={(e) => setEmail(e.target.value)} />
          </label>
          <label>
            Password
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </label>
          <button type="submit">Sign in</button>
          {error && <p role="alert">{error}</p>}
        </form>
        <p className="hint">
          Demo accounts: student@portal.test / student123, registrar@portal.test
          / registrar123
        </p>
      </div>
    </div>
  )
}