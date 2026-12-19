export interface Course {
  id: string
  code: string
  title: string
  instructor: string
  credits: number
  description: string
}

export interface Enrollment {
  id: string
  studentId: string
  courseId: string
  enrolledAt: string
}

export interface CourseRepository {
  list(): Promise<Course[]>
  get(id: string): Promise<Course | undefined>
  listEnrollments(studentId: string): Promise<Enrollment[]>
  // Returns null if the student is already enrolled in the course.
  enroll(studentId: string, courseId: string): Promise<Enrollment | null>
}

// Synthetic demo data only.
const SEED_COURSES: Course[] = [
  {
    id: 'c1',
    code: 'SWEG5107',
    title: 'Software Component Design',
    instructor: 'Dr. Demo One',
    credits: 4,
    description: 'Component models, interfaces, composition and integration.',
  },
  {
    id: 'c2',
    code: 'SWEG5201',
    title: 'Software Testing',
    instructor: 'Dr. Demo Two',
    credits: 3,
    description: 'Unit, integration and contract testing.',
  },
  {
    id: 'c3',
    code: 'SWEG5301',
    title: 'Distributed Systems',
    instructor: 'Dr. Demo Three',
    credits: 3,
    description: 'Messaging, consistency and fault tolerance.',
  },
  {
    id: 'c4',
    code: 'SWEG5401',
    title: 'Web Engineering',
    instructor: 'Dr. Demo Four',
    credits: 3,
    description: 'Modern front-end architecture and micro-frontends.',
  },
]

export function createInMemoryCourses(): CourseRepository {
  const courses = [...SEED_COURSES]
  const enrollments: Enrollment[] = []
  let nextId = 1

  return {
    async list() {
      return courses
    },
    async get(id) {
      return courses.find((c) => c.id === id)
    },
    async listEnrollments(studentId) {
      return enrollments.filter((e) => e.studentId === studentId)
    },
    async enroll(studentId, courseId) {
      if (enrollments.some((e) => e.studentId === studentId && e.courseId === courseId)) {
        return null
      }
      const enrollment: Enrollment = {
        id: `e${nextId++}`,
        studentId,
        courseId,
        enrolledAt: new Date().toISOString(),
      }
      enrollments.push(enrollment)
      return enrollment
    },
  }
}