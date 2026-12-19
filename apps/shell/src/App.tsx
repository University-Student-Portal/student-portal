import { lazy } from 'react'
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import Layout from './Layout'
import Login from './pages/Login'
import RequireAuth from './RequireAuth'
import { useUser } from './useUser'

const Courses = lazy(() => import('courses/App'))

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
            <Route path="/courses/*" element={<Courses />} />
          </Route>
        </Route>
      </Routes>
    </BrowserRouter>
  )
}