<div align="center">

<img src="apps/web/public/icon.svg" alt="CodeLine Logo" width="72" height="72" />

# CodeLine

**Navigate algorithms like a constellation. Judge untrusted code in hardened Docker sandboxes.**

[![Next.js](https://img.shields.io/badge/Next.js-16-black?style=flat-square&logo=next.js)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Supabase](https://img.shields.io/badge/Supabase-Postgres%20%2B%20Realtime-3ECF8E?style=flat-square&logo=supabase&logoColor=white)](https://supabase.com/)
[![Docker](https://img.shields.io/badge/Docker-Hardened%20Sandboxes-2496ED?style=flat-square&logo=docker&logoColor=white)](https://www.docker.com/)
[![GitHub Actions](https://img.shields.io/badge/CI%20Judge-GitHub%20Actions-2088FF?style=flat-square&logo=github-actions&logoColor=white)](https://github.com/features/actions)

</div>

---

## Overview

**CodeLine** is a full-stack competitive programming platform and online judge. Users explore problems on an interactive 3D constellation map, write solutions in a Monaco-powered workbench with real-time verdict streaming, compete in timed contests with live standings, and execute untrusted code safely inside isolated Docker containers.

## Highlights

- **Interactive 3D Constellation Universe:** Problems are mapped across four topic constellations (*Math*, *Dynamic Programming*, *Graphs*, *Greedy & Arrays*) with pointer-drag rotation, hover tooltips, fly-to-next-star navigation, shooting stars, and `prefers-reduced-motion` support.
- **Frosted-Glass Light UI:** Unified `#f4f5fb` light aesthetic with drifting color orbs, sliding active-pill navigation, tilt-reflection cards, count-up metrics, mathematical superscript rendering (`10^200000`), and persistent `localStorage` code drafts.
- **Hardened Multi-Language Judge:** Executes **Python 3**, **C++ (GCC 12)**, **Java (JDK 21)**, and **JavaScript (Node 20)** in per-test-case Docker containers with:
  - `--network=none` (zero outbound/inbound network access)
  - `--read-only` root filesystem + bounded `noexec,nosuid` `/tmp` tmpfs + `:ro` submission mount
  - `--memory` = `--memory-swap` (no swap escape), `--cpus=1`, `--pids-limit=64` (fork-bomb protection)
  - `--cap-drop=ALL` + `--security-opt=no-new-privileges` + non-root `sandbox` user
  - `64 KB` stdout/stderr output cap + external `docker kill` wall-clock timeout
- **Database-First Security (RLS):** Row-Level Security across all 8 Postgres tables blocks hidden `test_cases` reads, `profiles.role` escalation, `submissions.status` spoofing, `contest_participants` score tampering, and queue flooding (`3s` cooldown / max `10` active jobs).
- **Zero-Dollar 24/7 Cloud Architecture:** Runs on **Vercel** (`apps/web`) + **Supabase** (DB, Auth, Realtime, Edge Functions) + **GitHub Actions** (`--once` drain-mode Docker judge triggered via authenticated `/api/judge` dispatch).

---

## Architecture

```mermaid
flowchart LR
    U[Browser / Monaco Editor] -->|Auth & Submit QUEUED| S[(Supabase Postgres + Realtime)]
    U -->|POST /api/judge| V[Vercel Next.js API]
    V -->|repository_dispatch| G[GitHub Actions / Local Worker]
    G -->|claim_submission RPC| S
    G -->|docker run --network=none| D[Isolated Language Sandboxes]
    D -->|AC / WA / TLE / MLE / CE / RE| G
    G -->|Update Verdict & Standings| S
    S -.->|Realtime WebSocket| U
```

## Repository Layout

```text
├── apps/
│   ├── web/                  # Next.js 16 App Router frontend + API routes
│   └── worker/               # Node.js + TypeScript judge worker
│       ├── sandboxes/        # Non-root Dockerfiles (cpp, python, java, javascript)
│       ├── src/              # poller.ts, compile.ts, execute.ts, checker.ts, verdict.ts, logger.ts
│       └── test/             # standalone-runner.ts + 21-case multi-language fixture suite
├── supabase/
│   ├── migrations/           # Schema, RLS hardening, triggers, Realtime publication
│   └── functions/            # send-welcome-email Edge Function (Resend)
└── .github/workflows/        # judge.yml (on-demand CI judge runner)
```

---

## Local Development

### Prerequisites
- **Node.js 22 LTS** (`>=22.0.0`)
- **Docker** (running locally for sandbox containers)
- A **Supabase** project with all SQL migrations in `supabase/migrations/` applied

### 1. Build the 4 Sandbox Images

```bash
docker build -t codearena-cpp -f apps/worker/sandboxes/cpp.Dockerfile apps/worker/sandboxes
docker build -t codearena-python -f apps/worker/sandboxes/python.Dockerfile apps/worker/sandboxes
docker build -t codearena-java -f apps/worker/sandboxes/java.Dockerfile apps/worker/sandboxes
docker build -t codearena-javascript -f apps/worker/sandboxes/javascript.Dockerfile apps/worker/sandboxes
```

### 2. Configure Environment Variables

Root `.env` (read by `apps/worker` via `../../.env` when started from `apps/worker`):

```env
SUPABASE_URL=https://your-project-ref.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
```

Frontend `apps/web/.env.local`:

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
```

### 3. Run the Judge Worker & Web App

```bash
# Terminal 1 — Judge Worker
cd apps/worker
npm install && npm run build
npm start

# Terminal 2 — Web Frontend
cd apps/web
npm install && npm run dev
```

Open `http://localhost:3000`.

### 4. Run the Sandbox Security & Verdict Suite (21 Fixtures)

Covers `AC`, `WA`, `TLE`, `MLE`, `CE`, `RE`, `64 KB` output flood, fork bomb, and network isolation across Python, C++, Java, and JavaScript without touching Supabase. Every fixture declares its expected verdict, and the runner exits non-zero if any of them regress:

```bash
cd apps/worker
npm run test:judge    # ts-node test/standalone-runner.ts
```

Worker typecheck: `npm run typecheck --workspace=apps/worker`. CI (`.github/workflows/ci.yml`) builds the worker, the API and the web app on every push and PR.

---

## Zero-Dollar Production Deployment

1. **Supabase:** Apply `supabase/migrations/*`, configure **Custom SMTP** (e.g., Resend) in **Auth → SMTP Settings**, set `RESEND_API_KEY` in Edge Function secrets, and set **Site URL** to your production domain.
2. **GitHub Actions Judge:** Add `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` to **Repo Settings → Secrets and variables → Actions**.
3. **Vercel:** Import `apps/web` (Node `22.x`), set `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `GITHUB_DISPATCH_TOKEN` (fine-grained PAT with `Contents: Read & write`), and `GITHUB_REPO`.

---

<div align="center">
  Built with Next.js, TypeScript, Supabase, and Docker · © 2026 CodeLine
</div>
