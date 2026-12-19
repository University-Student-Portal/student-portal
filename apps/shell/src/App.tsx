import { lazy, Suspense } from 'react'
import { BrowserRouter, Routes, Route, Link } from 'react-router-dom'

const Courses = lazy(() => import('courses/App'))

export default function App() {
  return (
    <BrowserRouter>
      <nav><Link to="/courses">Courses</Link></nav>
      <Suspense fallback={<p>Loading…</p>}>
        <Routes>
          <Route path="/" element={<h1>Student Portal</h1>} />
          <Route path="/courses/*" element={<Courses />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  )
}