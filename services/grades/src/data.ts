export interface Student {
  id: string
  name: string
}

export interface Grade {
  id: string
  studentId: string
  courseId: string
  score: number
  letter: string
  publishedAt: string
}

export interface GradeFilter {
  studentId?: string
  courseId?: string
}

export interface GradeRepository {
  listStudents(): Promise<Student[]>
  findStudent(id: string): Promise<Student | undefined>
  list(filter: GradeFilter): Promise<Grade[]>
  upsert(
    studentId: string,
    courseId: string,
    score: number,
  ): Promise<{ grade: Grade; created: boolean }>
}

export function letterFor(score: number): string {
  if (score >= 90) return 'A'
  if (score >= 80) return 'B'
  if (score >= 70) return 'C'
  if (score >= 60) return 'D'
  return 'F'
}

// Synthetic demo roster only. The ids match the Auth service demo accounts.
const ROSTER: Student[] = [
  { id: 's1', name: 'Demo Student' },
  { id: 's2', name: 'Demo Student Two' },
]

export function createInMemoryGrades(): GradeRepository {
  const grades: Grade[] = []
  let nextId = 1

  return {
    async listStudents() {
      return ROSTER
    },
    async findStudent(id) {
      return ROSTER.find((s) => s.id === id)
    },
    async list(filter) {
      return grades.filter(
        (g) =>
          (!filter.studentId || g.studentId === filter.studentId) &&
          (!filter.courseId || g.courseId === filter.courseId),
      )
    },
    async upsert(studentId, courseId, score) {
      const publishedAt = new Date().toISOString()
      const existing = grades.find(
        (g) => g.studentId === studentId && g.courseId === courseId,
      )
      if (existing) {
        existing.score = score
        existing.letter = letterFor(score)
        existing.publishedAt = publishedAt
        return { grade: existing, created: false }
      }
      const grade: Grade = {
        id: `g${nextId++}`,
        studentId,
        courseId,
        score,
        letter: letterFor(score),
        publishedAt,
      }
      grades.push(grade)
      return { grade, created: true }
    },
  }
}

// Demo data so the report and dashboards are not empty. Used by server.ts only.
export async function seedDemoGrades(repo: GradeRepository) {
  await repo.upsert('s1', 'c2', 88)
  await repo.upsert('s1', 'c3', 74)
  await repo.upsert('s2', 'c1', 92)
  await repo.upsert('s2', 'c2', 65)
}