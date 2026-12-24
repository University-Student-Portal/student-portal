# Micro-frontend student portal (starter)

Run: `docker compose up --build`, open http://localhost:8080
Demo logins: student1 / student, admin / admin. Tests: node --test "test/*.test.js"

| Component | Provides | Requires |
|---|---|---|
| shell + design system | layout, login, ds.js | auth, micro-frontends |
| mfe-courses / grades / payments | custom element mfe-* | ds.js, its API |
| auth | login, signed token | - |
| courses | course API | token |
| grades | grade API | token, notification |
| payments | payment API | provider adapter, notification |
| notification | inbox API | token |
| report | CSV and PDF export | grades |

Composition: hierarchical (shell hosts micro-frontends). Integration: nginx gateway (mediated) for browser calls, direct HTTP between services. Reused component: nginx.

## Payments
Mock by default. For Chapa test mode: `CHAPA_KEY=CHASECK_TEST-... docker compose up --build`.
Pending payments are verified when the Payments page is opened.

## Data
One SQLite database per service, kept in Docker volumes. `docker compose down -v` resets it.

This code was generated with Claude (AI).
