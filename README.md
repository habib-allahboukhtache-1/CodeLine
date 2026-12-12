# CodeArena

Competitive programming platform / online judge.

## Architecture

- **Frontend (`apps/web`):** Next.js + TypeScript + Tailwind CSS + Monaco Editor
- **Backend / Database / Auth / Realtime:** Hosted Supabase (no self-hosted Postgres or Redis)
- **Judge Worker (`apps/worker`):** Local Node.js + TypeScript process that polls Supabase (`claim_submission` RPC) and spawns isolated Docker containers per test case

## Prerequisites

- Node.js (v18+)
- Docker Desktop (running locally so the worker can spawn sandbox containers)
- A Supabase project with the migrations in `supabase/migrations/` applied

## Setup & Running Locally

### 1. Build the Judge Sandbox Images

From the repository root, build the four language sandbox images:

```bash
docker build -t codearena-cpp -f apps/worker/sandboxes/cpp.Dockerfile apps/worker/sandboxes
docker build -t codearena-python -f apps/worker/sandboxes/python.Dockerfile apps/worker/sandboxes
docker build -t codearena-java -f apps/worker/sandboxes/java.Dockerfile apps/worker/sandboxes
docker build -t codearena-javascript -f apps/worker/sandboxes/javascript.Dockerfile apps/worker/sandboxes
```

### 2. Environment Variables

Configure `.env` (from `.env.example`) at the repository root and `apps/web/.env.local` with your Supabase project credentials:

- `SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_URL`
- `SUPABASE_ANON_KEY` / `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY` (used by the worker and server-side admin/profile routes; never expose in client code)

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

The web app will be accessible at `http://localhost:3000`.
