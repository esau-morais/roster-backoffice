# Roster

Roster is a back-office user console built with Next.js and React on top of the public [ReqRes](https://reqres.in) demo API. You can sign up, sign in, and browse a user directory with six users per page. You can add, edit and remove users too. ReqRes doesn't save writes, so those changes are simulated and last until you reload. The theme is light, dark or system.

## Run it locally

You need [Bun](https://bun.sh) 1.4.5 and Node.js 20.9 or newer.

```bash
bun install
cp .env.example .env.local
bun run dev
```

Open <http://localhost:3000>. First set `SESSION_SECRET` in `.env.local` to 32 or more characters, for example from `openssl rand -base64 32`. Sign in with `eve.holt@reqres.in` and `cityslicka`, or use the "Use demo credentials" button.

## Run it with Docker

```bash
docker compose up --build

# or, without Compose
docker build -t roster-backoffice .
docker run -p 3000:3000 -e SESSION_SECRET="$(openssl rand -base64 32)" roster-backoffice
```

## Test it

```bash
bun run test                       # unit tests
bun run test:coverage              # unit tests with coverage thresholds
bunx playwright install chromium   # once, before the first E2E run
bun run build && bun run test:e2e  # E2E on a local ReqRes mock, with port 3000 free
bun run verify                     # format, lint, types, coverage, build and E2E
```

## Environment variables

| Name                  | Default                 | Purpose                                         |
| --------------------- | ----------------------- | ----------------------------------------------- |
| `SESSION_SECRET`      | none                    | Signs the session cookie. 32+ characters.       |
| `REQRES_API_BASE_URL` | `https://reqres.in/api` | ReqRes base URL.                                |
| `REQRES_API_KEY`      | empty                   | Sent as `x-api-key`. A free key enables writes. |
| `REQRES_FALLBACK`     | `true`                  | Fakes success when ReqRes rejects a request.    |
| `REQRES_TIMEOUT_MS`   | `10000`                 | Timeout per ReqRes request.                     |

ReqRes only knows its own seed emails. With the fallback on, any valid email can sign up or sign in. Set `REQRES_FALLBACK=false` to see the real ReqRes errors.

## How it works

The browser only calls the app's own `/api` routes, and those routes call ReqRes from the server. The session is a signed JWT in an httpOnly cookie. The dashboard loads the whole directory once and keeps it in memory, so adds, edits and removals stay until you reload the page.

## Known limits and next steps

- The session cookie is signed, not encrypted. Anyone holding it can decode the ReqRes token inside. Encrypting it (JWE) is the first fix.
- The server reads every ReqRes page, capped at 50, and pages in the browser. A larger directory needs server-side paging.
- The auth routes have no rate limit and writes have no `Origin` check. Sorting, bulk actions and undo are not built.
