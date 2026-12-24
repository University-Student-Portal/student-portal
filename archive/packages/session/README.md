# @portal/session

**Owner:** Member 1  **Type:** shared library (plain TypeScript, no React)

## Responsibility

Holds the login session for the whole portal so that no micro-frontend ever
handles credentials. The shell logs the user in; every other app only reads.

## Provided interface

```ts
getToken(): string | null              // JWT to send as "Authorization: Bearer <token>"
getUser(): User | null                 // { id, name, role }; same object until the session changes
login(email, password): Promise<User>  // calls the Auth service; stores the session
logout(): void                         // clears the session
onSessionChange(cb): () => void        // subscribe; returns an unsubscribe function
configureSession({ authUrl })          // called once at startup by the shell

type Role = 'student' | 'registrar'
```

Every login, logout or change from another browser tab fires the browser event
`session:changed`, and `onSessionChange` listens for it. This is the interface
fixed by `docs/contracts/mfe-contract.md`.

## Required interface

| Required | Used for |
|---|---|
| Auth service `POST /auth/login` (see `docs/contracts/auth.openapi.yaml`) | `login()` |
| Browser `localStorage` (key `portal.session`) | Keeping the session across page reloads |
| Browser `fetch` and `window` events | Calling Auth and broadcasting changes |

## Design notes

- Only `login()` talks to a backend. Replacing the Auth service changes that one function; the other names stay the same, so no micro-frontend needs to change.
- The JWT is stored in `localStorage`, which is acceptable for a course demo. A production system would weigh this against HttpOnly cookies.
- Login errors are thrown as `Error` with readable messages ("Invalid email or password", "Cannot reach the login service").

## Tests

`src/session.test.ts` mocks `fetch`, so the tests run without the Auth service. Run with `npm test -w @portal/session`.