# Micro-frontend student portal (P8)

SWEG5107 Software Component Design, AASTU. A university portal made of independent parts that are combined at run time: a shell that hosts three micro-frontends (courses, grades, payments), six small back-end services, and an nginx gateway. The payment and notification components can also be used by other projects (see [REUSE.md](REUSE.md)).

## Run it

1. Copy `.env.example` to `.env` and set `SECRET` to a long random value.
2. **With Docker:** `docker compose up --build`, then open http://localhost:8080.
3. **Without Docker (development):** `node dev.js`, then open http://localhost:8080. It starts the six services and a small gateway that mirrors `gateway/default.conf`. Node 22 or newer is needed.

Demo logins: `student1` / `student`, `student2` / `student`, `admin` / `admin`. Data is synthetic. Reset: delete `data/` (dev) or `docker compose down -v`.

| Setting | Meaning |
|---|---|
| `SECRET` | Required. Signs login tokens; all services must share it |
| `CHAPA_KEY` | Optional. A Chapa **test** key switches payments from the mock provider to Chapa test mode. Live keys are refused |
| `API_KEYS` | Optional. `name:key` pairs (key at least 16 characters) that let other applications use payments and notifications |
| `APP_URL` | Optional. HTTPS address Chapa sends the user back to after paying |

## Components

| Component | Provides | Requires |
|---|---|---|
| Gateway (nginx) | One entry point, port 8080 | All components |
| Shell + design system | Layout, login, home dashboard, notifications page, `ds.js` and `ds.css` | Auth, Courses, Grades, Payments, Notification APIs; the three micro-frontends |
| Courses / Grades / Payments MFE | Custom elements `mfe-courses`, `mfe-grades`, `mfe-payments` | Design system and their APIs (Grades also Courses and Report; Payments also Report; Courses also Auth) |
| Auth | Login, signed token, student list | Its own database |
| Courses | Courses and enrolments | Token |
| Grades | Grades (only for enrolled students) | Token, Courses, Notification |
| Payments | Fees, payments, dues, checkouts for other apps | Payment adapter, Notification, Auth, token |
| Payment adapter | `charge` and `verify`; mock, Chapa | Provider |
| Notification | Inbox API, accepts events | Token or API key |
| Report | CSV and PDF reports (grades, payments) | Grades, Payments |

Composition: hierarchical (the shell hosts the micro-frontends). Integration: mediated through the nginx gateway for browser calls, direct HTTP between services, events delivered through a retrying outbox. Each service owns its own SQLite database.

## Contracts and docs

- `openapi.yaml`: all REST endpoints, roles and the API key scheme.
- `events.asyncapi.yaml`: the two events that create notifications.
- `REUSE.md`: how another project uses the payment and notification components.
- Project documentation (8 to 12 pages) is submitted separately.

## Tests and CI

`node --test "test/*.test.js"` runs all 15 tests. GitHub Actions runs them on every push and then `docker compose build`, which builds every component into its own image.

## History and AI use

An earlier React and Module Federation prototype is not part of this system. It remains in the Git history under the tag `prototype-module-federation`, Claude (Anthropic) was used to plan and improve code, contracts, tests and documentation; all uses are listed in the project documentation.