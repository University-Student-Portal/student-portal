import { createApp } from './app.ts'
import { createInMemoryUsers } from './users.ts'

const secret = process.env.JWT_SECRET
if (!secret) {
  console.error('JWT_SECRET is not set. Copy .env.example to .env.')
  process.exit(1)
}

const port = Number(process.env.PORT ?? 4001)
createApp(createInMemoryUsers(), secret).listen(port, () => {
  console.log(`auth-service listening on http://localhost:${port}`)
})