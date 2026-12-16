# Roster

Roster is a back-office user management console built with Next.js and React. It is a demo that runs against the public [ReqRes](https://reqres.in) API, so there is no database of its own.

## What works today

- Sign up with first name, last name, email and password. The form checks that both passwords match before anything is sent.
- Sign in with the demo account below, then sign out from the dashboard header.
- Stay signed in for 7 days through a signed, httpOnly session cookie.
- Open the protected `/dashboard` page while signed in to see "Hello {firstName}". Signed-out visitors land on sign-up.
- Pick a light, dark or system theme. The choice is saved on the device and applied before first paint.

The user directory (paged list with create, edit and remove) is the next milestone. It is not built yet.

## Quick start

You need [Bun](https://bun.sh) 1.3.14. Next.js also needs Node.js 20.9 or newer at runtime.

```bash
bun install
cp .env.example .env.local
bun run dev
```

Open <http://localhost:3000>. Set `SESSION_SECRET` in `.env.local` to at least 32 characters (`openssl rand -base64 32` works). The other defaults in `.env.example` are fine for local use.

### Demo account

Use `eve.holt@reqres.in` with password `cityslicka`. Both auth forms have a "Use demo credentials" button that fills them in.

The public ReqRes demo only registers and signs in its seed emails. With `REQRES_FALLBACK=true` (the default), a rejection or network failure from ReqRes becomes a simulated success, so any valid email works. With `REQRES_FALLBACK=false`, ReqRes errors reach the user and only seed accounts get in.

## Environment variables

| Name                  | Default                 | Purpose                                                                                                                                                                                 |
| --------------------- | ----------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `SESSION_SECRET`      | none                    | HS256 key that signs the session cookie. Needs 32+ characters. Without it, development uses a fixed local key and production uses a random key per process, so sessions end on restart. |
| `REQRES_API_BASE_URL` | `https://reqres.in/api` | ReqRes base URL. Tests point it at a local mock.                                                                                                                                        |
| `REQRES_API_KEY`      | empty                   | Sent as `x-api-key`. A free key from app.reqres.in unlocks ReqRes write endpoints.                                                                                                      |
| `REQRES_FALLBACK`     | `true`                  | Simulates success for known ReqRes demo limits. `false`, `0`, `no` or `off` turns it off.                                                                                               |
| `REQRES_TIMEOUT_MS`   | `10000`                 | Timeout for each ReqRes request, in milliseconds.                                                                                                                                       |

## Scripts

| Command                            | What it does                                         |
| ---------------------------------- | ---------------------------------------------------- |
| `bun run dev`                      | Start the dev server on port 3000                    |
| `bun run build`                    | Production build (standalone output)                 |
| `bun run start`                    | Serve the production build                           |
| `bun run lint` / `lint:fix`        | ESLint, optionally fixing what it can                |
| `bun run format` / `format:check`  | Prettier write or check                              |
| `bun run typecheck`                | `tsc --noEmit`                                       |
| `bun run test` / `test:watch`      | Vitest unit tests, once or in watch mode             |
| `bun run test:coverage`            | Unit tests with V8 coverage and thresholds           |
| `bun run test:e2e` / `test:e2e:ui` | Playwright E2E, headless or in the UI runner         |
| `bun run verify`                   | Format check, lint, types, coverage, build, then E2E |

## How it works

- Next.js 16 App Router with React 19 and TypeScript. Server components check the session before rendering protected pages.
- The browser only calls Roster's route handlers under `/api/auth/*` (register, login, logout, session). Those handlers call ReqRes on the server. `GET /api/health` is the liveness probe.
- The session is a signed JWT (HS256 via `jose`) in the `roster_session` cookie: httpOnly, SameSite=Lax, and Secure over HTTPS. It carries the ReqRes token. Client JavaScript cannot read the cookie and API responses leave the token out, though the cookie is signed rather than encrypted.
- `src/lib/reqres` holds the ReqRes client and service layer: timeout, error mapping and the fallback rules. The service already has list, create, update and delete calls; no screen uses them yet.
- `src/proxy.ts` sets a per-request nonce Content Security Policy and security headers.
- Forms use React Hook Form and Zod schemas shared with the server. UI primitives come from Base UI. Styling is Tailwind CSS 4 with design tokens in `src/app/globals.css`. Toasts use Sonner.

## Testing

```bash
bun run test                       # unit tests
bun run test:coverage              # with a coverage report
bunx playwright install chromium   # once, before the first E2E run
bun run build && bun run test:e2e
```

Unit tests (Vitest, jsdom) cover the session code, route handlers, ReqRes client and service, validation, theme logic and both auth forms. Coverage must stay at 80% lines and statements and 75% functions and branches.

E2E tests (Playwright) run the production build with a local ReqRes mock (`tests/e2e/mock-reqres.mjs`) on port 4010 and fallback off, so no test calls the real ReqRes API. Each test runs in a desktop and a mobile Chromium profile. The suites cover routing, sign-up, sign-in, sign-out, theme persistence, the auth API, CSP headers and axe accessibility checks. Stop any dev server on port 3000 before running E2E, since Playwright will not reuse it.

## Docker

```bash
docker compose up --build
```

The app listens on port 3000. Compose reads `SESSION_SECRET` and the `REQRES_*` variables from your shell or a `.env` file and falls back to a placeholder secret for local use. To run the image without Compose:

```bash
docker build -t roster-backoffice .
docker run -p 3000:3000 -e SESSION_SECRET="$(openssl rand -base64 32)" roster-backoffice
```

The image builds with Bun, runs on `node:24-alpine` as a non-root user and checks `/api/health` for its health status.

## CI

GitHub Actions runs three jobs on pull requests and pushes to `main`: format, lint, types and unit tests with coverage; build plus Playwright E2E; and a Docker build with a health check smoke test. CodeQL scans pull requests and pushes to `main`, plus a weekly run. Dependabot opens weekly update PRs for Bun packages, GitHub Actions and Docker base images.

## Notes and limits

- Roster keeps no database. Users live in ReqRes and the session lives in the cookie.
- The session JWT is signed, not encrypted. Anyone holding the cookie can decode the ReqRes token inside it.
- With fallback on, the app can appear signed in even when ReqRes rejected the request. Server logs record each simulated response.
- ReqRes returns only a token on sign-in, so Roster derives the display name from the email (`eve.holt` becomes Eve Holt).
