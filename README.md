# CodeArena

Competitive programming platform / online judge.

## Local Development

Prerequisites:
- Docker and Docker Compose
- Node.js (v18+)

### Running the Services

To spin up the entire local development environment (Postgres, Redis, API, Worker, Web), run:

```bash
docker compose up --build
```

- The Web frontend will be accessible at `http://localhost:3000`
- The API will be accessible at `http://localhost:3001`
- Postgres runs on port `5432`
- Redis runs on port `6379`

Environment variables are managed in `.env` (copied from `.env.example`).
