# Shell (host application)

**Owner:** Member 1  
**Location:** `apps/shell`  **Port:** 5000  
**Type:** Micro-frontend host. Deployed on its own, independent of every remote.

## Responsibility

The shell is the single entry point of the portal. It provides the page frame
(header, role-based sidebar, content area), the login page, route protection,
and isolation of failing micro-frontends. It contains no business logic: courses,
grades and payments live in their own micro-frontends.

## Provided interfaces

| Interface | Description |
|---|---|
| Page frame | Header with user name, role and log out; sidebar built from the user's role; content area where remotes render (see `mfe-contract.md`, section 6) |
| Routes | `/login` (public); `/` home, `/courses/*`, `/grades/*` (any logged-in user); `/payments/*` (student only) |
| Route protection | `RequireAuth` redirects logged-out visitors to `/login` and users with the wrong role to `/` |
| Role-based navigation | `navFor(role)` decides which links each role sees (`navigation.ts`) |
| Failure isolation | `RemoteBoundary` shows "<Name> is unavailable" when a remote fails to load or crashes; other remotes keep working |

## Required interfaces

| Required | From | Used for |
|---|---|---|
| `courses/App` at `http://localhost:5001/remoteEntry.js` | Courses MFE | Rendered at `/courses/*` |
| `grades/App` at `http://localhost:5002/remoteEntry.js` | Grades MFE | Rendered at `/grades/*` |
| `payments/App` at `http://localhost:5003/remoteEntry.js` | Payments MFE | Rendered at `/payments/*` |
| `@portal/session` | Session package | Login, current user, logout, session change events |
| `VITE_AUTH_URL` (default `http://localhost:4001`) | Configuration | Auth service address, passed to the session package at startup |

Remote URLs are fixed in `vite.config.ts` for development. For deployment they
must come from environment variables (see `mfe-contract.md`).

## Composition and integration

- **Composition style:** hierarchical. The shell composes the micro-frontends at run time through Module Federation.
- **Integration pattern:** loose coupling. The shell only knows each remote's name, URL and exposed module `./App`. It never imports a remote's internals.
- Shared singletons: `react`, `react-dom`, `react-router-dom` (versions pinned in `mfe-contract.md`).

## Quality attributes

- **Independence:** stopping one remote shows an error in that page only; the rest of the portal keeps working.
- **Security:** UI-level role checks only. Every backend service verifies the JWT itself, so hiding a link is not what protects data.

## Tests

`navigation.test.ts` (role menus), `RequireAuth.test.tsx` (logged-out, allowed role, wrong role), `RemoteBoundary.test.tsx` (failure isolation). Run with `npm test -w shell`.