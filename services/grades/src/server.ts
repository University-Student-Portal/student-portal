import { createApp } from './app.ts'
import { createInMemoryGrades, seedDemoGrades } from './data.ts'
import { createHttpPublisher } from './events.ts'

const secret = process.env.JWT_SECRET
if (!secret) {
  console.error('JWT_SECRET is not set. Copy .env.example to .env.')
  process.exit(1)
}

const port = Number(process.env.PORT ?? 4003)
const notificationUrl = process.env.NOTIFICATION_URL ?? 'http://localhost:4005'

const repo = createInMemoryGrades()
await seedDemoGrades(repo)

createApp(repo, createHttpPublisher(notificationUrl), secret).listen(port, () => {
  console.log(`grades-api listening on http://localhost:${port}`)
})