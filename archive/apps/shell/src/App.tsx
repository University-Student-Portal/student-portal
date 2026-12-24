import { lazy } from 'react'
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import Layout from './Layout'
import Login from './pages/Login'
import RemoteBoundary from './RemoteBoundary'
import RequireAuth from './RequireAuth'
import { useUser } from './useUser'

const Courses = lazy(() => import('courses/App'))
const Grades = lazy(() => import('grades/App'))
const Payments = lazy(() => import('payments/App'))

function Home() {
  const user = useUser()
  return <h1>Welcome, {user?.name}</h1>
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route element={<RequireAuth />}>
          <Route element={<Layout />}>
            <Route path="/" element={<Home />} />
            <Route
              path="/courses/*"
              element={<RemoteBoundary name="Courses"><Courses /></RemoteBoundary>}
            />
            <Route
              path="/grades/*"
              element={<RemoteBoundary name="Grades"><Grades /></RemoteBoundary>}
            />
          <Route element={<RequireAuth roles={['student']} />}>
  <Route
    path="/payments/*"
    element={<RemoteBoundary name="Payments"><Payments /></RemoteBoundary>}
  />
</Route>
          </Route>
        </Route>
      </Routes>
    </BrowserRouter>
  )
}