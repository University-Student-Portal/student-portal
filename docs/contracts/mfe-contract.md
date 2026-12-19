# Micro-Frontend Contract

Applies to every micro-frontend (MFE) loaded by the shell. Owner: Member 1 (shell).
Changes to this file need a PR and a heads-up to the whole team.

## 1. Ports and names

| App      | Federation name | Port | Route prefix |
|----------|-----------------|------|--------------|
| shell    | shell           | 5000 | /            |
| courses  | courses         | 5001 | /courses     |
| grades   | grades          | 5002 | /grades      |
| payments | payments        | 5003 | /payments    |

## 2. What each MFE exposes

- Exactly one module: `./App`, a default-exported React component.
- Built to `remoteEntry.js` (federation `filename: 'remoteEntry.js'`).
- `App` does not create its own `BrowserRouter`. It uses the shell's router and
  defines its internal routes relative to its prefix (for example `/courses/:id`).

## 3. Shared dependencies (singletons)

`react`, `react-dom` and `react-router-dom` are shared singletons.
Versions are pinned in the root `package.json`. Do not change them in your
own app. 
Versions: react 19.3.1, react-dom 19.3.1, react-router-dom 7.18.8,
@module-federation/vite 1.26.1.
A new MFE must use exactly these versions. Copy apps/courses as the starting point.
## 4. Running standalone

Every MFE must also run alone on its own port (`npm run dev`) with a small
dev wrapper that provides a router and a mock session, so it can be built
without the shell.

## 5. Session and authentication

The shell owns login. MFEs never implement login or store credentials.
They use the `packages/session` helper:

- `getToken(): string | null` returns the JWT to send as `Authorization: Bearer <token>`
- `getUser(): { id, name, role } | null`
- Browser event `session:changed` fires on login, logout or expiry.
  MFEs re-read the session when it fires.
- Roles: `student`, `registrar` (confirm exact names with Member 3, Auth service).

If `getUser()` returns null, the MFE shows nothing sensitive. The shell
redirects unauthenticated users to /login before an MFE renders.

## 6. Styling

- Use the `packages/design-system` components and the shared Tailwind preset.
- Do not hard-code colors, fonts or spacing values that exist as tokens.
- The shell provides the page frame (navbar and sidebar). The MFE renders
  only inside the content area and must not add its own full-page layout.

## 7. API calls

- Each MFE calls only its own backend API, plus Notification or Report
  APIs where its contract says so.
- Base URLs come from environment variables (for example `VITE_COURSES_API_URL`),
  never hard-coded. Each app has a `.env.example`.

## 8. Failure behaviour

The shell wraps every remote in an error boundary. If an MFE fails to load or
throws, the shell shows "<Name> is unavailable" and the rest of the portal
keeps working.

## 9. Events between MFEs

MFEs do not import each other. Cross-MFE communication goes through the
session event above or through backend events (see the AsyncAPI file).