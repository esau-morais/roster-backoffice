# Agent briefing

Roster is a public coding-challenge demo: a back-office user console built on Next.js 16 (App Router), React 19, TypeScript and Bun. Read this file again after any context compaction. The README is for humans and covers setup. This file covers what an agent tends to forget.

## Current state

- Built: sign-up, sign-in, sign-out, the protected `/dashboard` user directory ("Hello {firstName}" heading, six users per page, search, add, edit, remove, discard), light/dark/system theme, signed session cookie, ReqRes service layer, CSP headers, unit and E2E suites, Docker image, CI.
- Writes are simulated. ReqRes never persists them, so the browser keeps them in the React Query cache and a reload drops them. That is the challenge's stated behavior, not a bug.
- Ideas not built yet are listed under "Future improvements" in the README.

## Hard rules

- Use Bun only. Never write npm, yarn or pnpm commands in code, docs or scripts. If `bun` is not on PATH, run `export PATH="$HOME/.bun/bin:$PATH"` first.
- Never name the company this challenge is for, or any client brand, in code, docs, tests, branch names or commits. The product is Roster.
- Write everything in English.
- Never commit secrets or real credentials. `.env.example` holds placeholders only. Real values go in `.env.local`, which git ignores.
- Keep `main` green. A ruleset protects it: no direct pushes, no force pushes, no deletion, PR required, review threads must be resolved. These checks must pass on an up-to-date branch:
  - `Lint, types & unit tests`
  - `Build & Playwright E2E`
  - `Docker build & smoke test`
  - `Analyze JavaScript and TypeScript` (CodeQL)
- Work on a feature branch and open a PR. Never push to `main`.

## Commands

| Task | Command |
| --- | --- |
| Install | `bun install` |
| Dev server | `bun run dev` |
| Production build / start | `bun run build`, then `bun run start` |
| Lint | `bun run lint` (`lint:fix` to apply fixes) |
| Types | `bun run typecheck` |
| Unit tests | `bun run test` (`test:watch` while working) |
| Coverage | `bun run test:coverage` |
| E2E | `bun run test:e2e` (needs a build first) |
| Format | `bun run format` (`format:check` in CI) |
| Full gate | `bun run verify` |

`bun run verify` runs format check, lint, typecheck, unit tests with coverage, build and E2E in that order. It mirrors CI. Run it before you call work done. Coverage thresholds live in `vitest.config.ts`: 80% lines and statements, 75% functions and branches.

## Where things live

- `src/app/(auth)/` holds the sign-up and sign-in pages. `src/app/dashboard/page.tsx` is the protected page. `/` and `/welcome` redirect to `/dashboard` or `/sign-up` based on the session.
- `src/app/api/auth/{register,login,logout,session}/route.ts` and `src/app/api/users/route.ts` plus `src/app/api/users/[id]/route.ts` are the backend for front end. Routes share `parseJsonBody`, `sessionFromRequest` and `NO_STORE_HEADERS` from `src/lib/api/http.ts`. The browser only talks to these routes. `src/app/api/health/route.ts` is the liveness probe for Docker, Playwright and CI.
- `src/lib/auth/session.ts` signs and verifies the session JWT with `jose`. `src/lib/auth/guards.ts` has `getSession`, `requireSession` and `redirectIfAuthenticated` for server components.
- `src/lib/reqres/` is the ReqRes layer: `config.ts` reads env, `client.ts` does fetch with a timeout, `service.ts` holds business calls and fallback logic, `errors.ts` and `seed.ts` support them.
- `src/lib/api/http.ts` has the route helpers (`readJsonBody`, `jsonError`, 16 KiB body cap). `src/lib/api/client.ts` is the browser fetch helper that throws `ApiClientError`.
- `src/lib/validation/` holds the Zod schemas shared by forms and routes: `fields.ts` (name, email), `auth.ts`, `user.ts` (user input, path-safe id).
- `src/lib/users/directory.ts` holds the pure directory logic (paging, search, local create/update/remove, duplicate email). `src/lib/users/api.ts` has the browser calls and the `["users"]` query key.
- `src/components/users/` is the directory UI. `src/app/dashboard/page.tsx` streams it inside `<Suspense>` and seeds the cache with `initialUsers` from the server.
- `src/lib/theme.ts` and `src/components/providers/theme-provider.tsx` handle the theme. The key is `roster-theme` in localStorage, and an inline init script sets the `dark` class and `data-theme-preference` before paint. The `pref-light`, `pref-dark` and `pref-system` variants in `globals.css` read that attribute, so the `ThemeMenu` trigger icon is right in the server HTML.
- `src/proxy.ts` sets a per-request nonce CSP and the security headers. Next.js 16 calls this file `proxy`, not `middleware`.
- `src/components/ui/` holds primitives, `src/components/auth/` the forms, `src/components/providers/` the theme and toaster.
- `tests/unit/` is Vitest with jsdom. `tests/e2e/` is Playwright plus `mock-reqres.mjs`.

## Trust boundary

- The ReqRes token stays out of API responses and client JavaScript. It lives inside the signed session JWT in the httpOnly cookie. Signing does not encrypt it, so anyone holding the cookie can decode the token. `toPublicUser` strips it from responses.
- The session cookie is `roster_session`: httpOnly, `SameSite=Lax`, HS256, 7 days. It is `Secure` only when the request came over HTTPS.
- `SESSION_SECRET` must be at least 32 characters. In production (`NODE_ENV=production`) a missing or short secret throws at request time, so login and session reads return 500. Development and tests fall back to a fixed local key.
- `REQRES_FALLBACK` defaults to `true`. Then the service fakes success for known ReqRes demo limits and transport failures. Set it to `false` for strict mode, where upstream errors reach the user.

## Stack decisions that are easy to forget

- UI primitives come from Base UI (`@base-ui/react`), not Radix. Radix was removed in `b24c9c4`.
- `Button` composes through a `render` prop via `useRender`, not `asChild`.
- In `ThemeMenu`, each `Menu.RadioItem` needs `closeOnClick`. Base UI defaults it to `false`, so the menu would stay open after a pick.
- Type is Inter only. Newsreader and JetBrains Mono were removed, and the `.eyebrow` class is a small Inter label. Do not add a serif or mono font.
- Buttons take their layered shadows from the `--elevation-button-*` tokens in `globals.css` (`shadow-button-primary`, `-danger`, `-secondary`). Primary is jade, and dark mode is a neutral near-black, not blue-tinted.
- Auth screens must fit 100dvh at 1440x900 and 1366x768 without page scroll. A desktop E2E test enforces it, so tighten spacing under `[@media(max-height:860px)]` instead of letting the page grow.
- `/dashboard` is an app shell: the wrapper is `h-dvh overflow-hidden` and only `<main>` scrolls. Do not rely on `window.scrollY` there. The logo is plain text on the dashboard, because a link to the current page would reload it and drop `?page=` and `?q=`.
- Tailwind CSS 4. Tokens are CSS variables in `src/app/globals.css`. Dark mode is class-based through `@custom-variant dark`.
- Next.js 16 has breaking changes. When unsure about an API, read `node_modules/next/dist/docs/` before writing code.
- Forms use react-hook-form with Zod. Toasts use sonner.
- The React Query client in `query-provider.tsx` uses `staleTime: Infinity` and no focus or reconnect refetch. A refetch would wipe the simulated changes, so keep it that way.
- Page and search state live in the URL through `window.history.pushState`/`replaceState`, not `router.push`, so paging never triggers a server round trip.
- Route handlers type params with the global `RouteContext<"/api/users/[id]">`. `bun run typecheck` runs `next typegen` first so the type exists before a build.

## Testing gotchas

- Playwright starts `tests/e2e/mock-reqres.mjs` on port 4010 and runs the app with `REQRES_FALLBACK=false` and `REQRES_API_KEY=e2e-api-key`. The mock rejects mutations without a matching `x-api-key`.
- The mock logs every request at `GET /__requests`, with passwords redacted. Use it to assert what the server sent upstream.
- Next.js renders a route announcer with `role="alert"`. Scope alert queries to the form, as in `getByRole("form", { name: "Sign in" }).getByRole("alert")`.
- To send a malformed JSON body from Playwright, pass `data: Buffer.from("{not-json", "utf8")`. With a JSON content type, Playwright JSON-encodes an unparsable string, so the server gets valid JSON.
- Axe tests call `page.emulateMedia({ reducedMotion: "reduce" })` first. Without it, axe samples colors mid-animation and reports false contrast failures.
- Directory E2E tests sign in through `page.request.post("/api/auth/login")` and assert upstream calls through the mock log. Use unique emails per test because workers share the mock.
- Playwright runs two projects, `chromium-desktop` and `chromium-mobile` (Pixel 7). A UI change must pass both.

## Definition of done

1. Write or update tests for the change.
2. Run `bun run verify` and fix every failure.
3. Update the README or this file when behavior, commands or env vars change.
4. Commit in small Conventional Commits (`feat(auth): ...`, `test(e2e): ...`).
5. Open a PR, watch the four checks, merge when green.

## Deploy to Cloudflare Workers

Runs through `@opennextjs/cloudflare` (OpenNext adapter, 1.21+, needs Next 16.5.2 or later) on top of the same Next build. Docker, `build`, `start` and Playwright are untouched. `proxy.ts` runs as Node middleware, which the adapter marks experimental.

- Commands: `bun run cf:build` (writes `.open-next/`), `bun run cf:preview` (build, then local workerd on port 8787), `bun run cf:deploy` (build, then deploy; CI does this, not people).
- Config: `wrangler.jsonc` (`nodejs_compat`, observability logs and traces, non-secret `vars`) and `open-next.config.ts` (default config, no R2 cache, the app is fully dynamic). `main` and `assets` paths belong to the adapter, do not change them.
- Secrets: `SESSION_SECRET` and `REQRES_API_KEY` never go in `wrangler.jsonc`. Locally they live in `.dev.vars` (gitignored, copy `.dev.vars.example`). `.dev.vars` entries override `vars` in preview. Deployed, `.github/workflows/deploy.yml` uploads them from the repo secrets of the same name with `--secrets-file`, which also works on the first deploy.
- `SESSION_SECRET` rule: every isolate must see the same value. The app refuses to start signing without it in production, and the deploy smoke test sends a dummy session cookie to `/sign-up` so a missing secret fails the job.
- Deploy: every push to `main` runs `deploy.yml`. It skips when `CLOUDFLARE_API_TOKEN` or `CLOUDFLARE_ACCOUNT_ID` is missing. After deploy it curls `/api/health` and `/sign-up` on the URL from wrangler's output, or `https://roster-backoffice.<CLOUDFLARE_WORKERS_SUBDOMAIN>.workers.dev`.
- Local check on workerd: start `node tests/e2e/mock-reqres.mjs`, put `REQRES_API_BASE_URL=http://127.0.0.1:4010/api`, `REQRES_API_KEY=e2e-api-key`, `REQRES_FALLBACK=false` and a 32+ char `SESSION_SECRET` in `.dev.vars`, run `bun run cf:preview`, then `E2E_BASE_URL=http://127.0.0.1:8787 bunx playwright test`. `E2E_BASE_URL` skips Playwright's own webServers, so start the mock yourself. Use `--workers=2` on slow machines, workerd times out under 10 workers.
- Gotchas: `process.env` is filled from `vars`, `.dev.vars` and secrets per request, so read it inside handlers, not at module load. `next/image` stays `unoptimized`, there is no Images binding. `wrangler deploy` replaces dashboard `vars` with the file's, so change vars in `wrangler.jsonc`. Wrangler prints a "use cf" banner, ignore it.

## Docs

The README stays short and written for people: what Roster is, how to run it, how to test it. Put agent-only detail here. Do not copy sections between the two.

## Skills

Load these when your agent has them installed.

- `unslop`: before writing or editing prose (README, PR text, docs). Use plain words and no em dashes.
- `tdd`: before adding or keeping a test. Write the failing Vitest case first when the target is cheap.
- `no-comments`: before committing a diff. New code carries no comments unless an outside constraint forces one.
- `typescript-best-practices`: when editing any `.ts` or `.tsx` file.
- `vercel-react-best-practices`: when writing or changing React or Next.js code, especially data fetching.
- `web-design-guidelines`: when reviewing UI for accessibility and UX. Run it before changing auth screens or the theme toggle.
- `react-doctor`: before committing React changes. Run `bunx react-doctor@latest --verbose --scope changed` and fix any score drop.
- `break-ui`: when building lists, tables or cards. Feed them long names, odd emails and empty data.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
