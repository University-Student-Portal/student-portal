import { createApp } from './app.ts'
import { createInMemoryCourses } from './data.ts'

const secret = process.env.JWT_SECRET
if (!secret) {
  console.error('JWT_SECRET is not set. Copy .env.example to .env.')
  process.exit(1)
}

const port = Number(process.env.PORT ?? 4002)
createApp(createInMemoryCourses(), secret).listen(port, () => {
  console.log(`courses-api listening on http://localhost:${port}`)
})