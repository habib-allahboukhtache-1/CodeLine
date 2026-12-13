# CodeLine

Interactive competitive programming platform and online judge featuring a 3D constellation problem universe, frosted-glass light UI, real-time verdict updates, and isolated Docker sandbox execution.

## Architecture

- **Frontend (`apps/web`):** Next.js (App Router) + TypeScript + Tailwind CSS + Monaco Editor
- **Backend / Database / Auth / Realtime:** Hosted Supabase (Postgres, RLS, Supabase Auth, Realtime, Edge Functions)
- **Judge Worker (`apps/worker`):** Local Node.js + TypeScript process polling Supabase (`claim_submission` RPC) and running untrusted code inside isolated Docker containers (`--network none`, `--read-only`, `--pids-limit=64`, `--cpus=1`, 64 KB output cap, external wall-clock timeout)

## Prerequisites

- **Node.js 22 LTS** (`@supabase/supabase-js` requires `>=22.0.0`)
- Docker Desktop / Docker Engine (running locally for sandbox execution)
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

- **Root `.env`** (read by `apps/worker` via `dotenv.config({ path: '../../.env' })` when run from `apps/worker`):
  - `SUPABASE_URL`
  - `SUPABASE_SERVICE_ROLE_KEY`
- **`apps/web/.env.local`** (read by Next.js):
  - `NEXT_PUBLIC_SUPABASE_URL`
  - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
  - `SUPABASE_SERVICE_ROLE_KEY`

### 3. Run the Judge Worker

```bash
cd apps/worker
npm install
npm run build
npm start
```

To run the standalone sandbox fixture suite (21 tests across Python, C++, Java, and JS) without Supabase:

```bash
cd apps/worker
npx ts-node test/standalone-runner.ts
```

### 4. Run the Web Frontend

```bash
cd apps/web
npm install
npm run dev
```

Open `http://localhost:3000`.
