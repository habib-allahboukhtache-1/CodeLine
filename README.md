# CodeLine

Interactive competitive programming platform and online judge featuring a 3D constellation problem universe, frosted-glass light UI, real-time verdict updates, and isolated Docker sandbox execution.

## Architecture

- **Frontend (`apps/web`):** Next.js (App Router) + TypeScript + Tailwind CSS + Monaco Editor
- **Backend / Database / Auth / Realtime:** Hosted Supabase (Postgres, RLS, Supabase Auth, Realtime, Edge Functions)
- **Judge Worker (`apps/worker`):** Local Node.js + TypeScript process polling Supabase (`claim_submission` RPC) and running untrusted code inside isolated Docker containers (`--network none`, `--read-only`, `--pids-limit=64`, external wall-clock timeout)

## Prerequisites

- Node.js (v18+)
- Docker Desktop (running locally for sandbox execution and web container builds)
- A Supabase project with migrations from `supabase/migrations/` applied

## Setup & Running Locally

### 1. Build the Judge Sandbox Images

From the repository root:

```bash
docker build -t codearena-cpp -f apps/worker/sandboxes/cpp.Dockerfile apps/worker/sandboxes
docker build -t codearena-python -f apps/worker/sandboxes/python.Dockerfile apps/worker/sandboxes
docker build -t codearena-java -f apps/worker/sandboxes/java.Dockerfile apps/worker/sandboxes
docker build -t codearena-javascript -f apps/worker/sandboxes/javascript.Dockerfile apps/worker/sandboxes
```

### 2. Environment Variables

Configure `.env` (from `.env.example`) and `apps/web/.env.local` with your Supabase credentials:

- `SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_URL`
- `SUPABASE_ANON_KEY` / `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY` (worker and server-side routes only)

### 3. Run the Judge Worker

```bash
cd apps/worker
npm run build
npm start
```

To run the standalone sandbox fixture suite without Supabase:

```bash
cd apps/worker
npx ts-node test/standalone-runner.ts
```

### 4. Run the Web Frontend

```bash
cd apps/web
npm run dev
```

Or build and run the web app in Docker:

```bash
docker build -t codeline-web -f apps/web/Dockerfile .
docker run -p 3000:3000 codeline-web
```

Open `http://localhost:3000`.
