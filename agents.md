# AGENTS.md — CodeArena

## Project Overview
- **Name:** CodeArena
- **Type:** Competitive programming platform / online judge
- **Stage:** Prototype, local development only

## Tech Stack
- **Frontend:** Next.js + TypeScript + Tailwind, Monaco Editor for the code editor
- **Database + Auth + Realtime:** Supabase (hosted). No self-hosted Postgres.
- **Worker:** Node.js + TypeScript, runs as a plain local process (NOT
  containerized), polls Supabase for queued submissions using the service
  role key, spawns Docker containers directly against the local Docker daemon
- **Sandbox:** Docker containers, one per test case execution
- **Job handoff:** a `status` column on the `submissions` table, claimed via
  an atomic `UPDATE ... FOR UPDATE SKIP LOCKED`. No Redis, no BullMQ.
- **Real-time updates:** Supabase Realtime — the frontend subscribes to a
  submission's row (and later, contest standings) directly. No Socket.IO.
- **Email:** Resend — configured as Supabase's custom SMTP provider for auth
  emails (dashboard-only setup, not code), plus the Resend API from a
  Supabase Edge Function for transactional emails (welcome email, contest
  reminders). RESEND_API_KEY lives only in Edge Function environment, never
  in frontend code.
- **Local dev:** No docker-compose. `npm run dev` per app. Supabase project
  runs in the cloud even during local development.

## Repo Structure
```
/apps/web      Next.js frontend
/apps/worker   Judge worker (Supabase polling + sandbox execution)
  /sandboxes   Per-language Dockerfiles (cpp, python, java, javascript)
  /src         execute.ts, compile.ts, compare.ts, verdict.ts, poller.ts
  /test        standalone-runner.ts + fixtures
```
An `/apps/api` layer is optional — most reads/writes go straight from the
frontend to Supabase via RLS. Only add a custom API/Edge Function for logic
that must be server-owned, like contest scoring.

## Do NOT reintroduce
- docker-compose, self-hosted Postgres, or self-hosted Redis — these were
  deliberately removed after proving unreliable locally. If a task seems to
  need one of these, stop and flag it instead of adding it back.
- BullMQ or any other queue library — the status-column + polling pattern
  replaces it.
- Running the worker inside a Docker container — it must run as a plain host
  process so it has direct access to the local Docker daemon.

## Judge Sandbox — Non-Negotiable Rules
These flags exist to isolate untrusted user code. Never remove, weaken, or
"simplify" any of them, even if asked to for debugging convenience — debug by
adding logging, not by loosening isolation:
- `--network none` — no network access, ever, for executed user code
- `--memory` + `--memory-swap` set equal — no swap fallback
- `--pids-limit=64` — prevents fork bombs
- `--cap-drop=ALL` + `--security-opt=no-new-privileges`
- `--read-only` root filesystem + small `--tmpfs /tmp`
- Submission directory always mounted `:ro` during execution
- `--rm` on every container, plus explicit cleanup in a `finally` block
- Wall-clock timeout enforced from outside the container (`docker kill` after
  time_limit_ms + buffer), never relying on an in-container timeout alone

## Row Level Security — Non-Negotiable Rules
- `test_cases` rows where `is_sample = false` must NEVER be readable by the
  `anon` or `authenticated` roles. Only the worker's service-role connection
  may read hidden test cases.
- `submissions.status` and result fields are writable only by the service
  role — a user can insert their own submission but must never be able to
  set its own verdict.

## Coding Conventions
- TypeScript strict mode
- Prefer named exports over default exports
- No `console.log` left in worker code paths — use a structured logger
- Compiled languages (C++, Java) and interpreted languages (Python, JS) both
  go through the same `execute.ts` interface — don't special-case call sites

## Testing
- The judge worker must pass its full fixture suite (AC, WA, TLE, MLE, CE,
  RE, fork bomb, network attempt) before any change to `execute.ts`,
  `compile.ts`, `compare.ts`, or `verdict.ts` is considered done
- Run `standalone-runner.ts` against fixtures directly — don't route through
  Supabase just to sanity-check a sandbox change

## Out of Scope For Now
Do not implement these unless explicitly asked — they're intentional v2 items:
- Custom checker / special judge for multi-answer problems
- Interactive problems
- Partial/subtask scoring
- True CPU-time measurement (wall-clock + buffer is the current approach)
- Warm container pools / batching test cases into one container run