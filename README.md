# OpportunityOS

AI-powered career, freelance & business-opportunity platform.

This is the **no-Docker** local setup. Three independent, sibling apps:

```
OpportunityOs/
├── backend/     NestJS API + Prisma  → http://localhost:3001/api
├── frontend/    Next.js 15 + Tailwind → http://localhost:3000
├── mobile/      (planned — Expo)
└── shared/      (planned — shared TS types)
```

Each folder is standalone: its own `package.json`, its own `.env`, run on its
own. No monorepo tooling, no Docker, no Redis, no Meilisearch, no LiteLLM.

---

## Prerequisites

- **Node.js ≥ 20**
- **A PostgreSQL database** — either:
  - **Supabase** (recommended): create a free project, it ships with the
    `pgvector` / `pg_trgm` / `uuid-ossp` extensions this schema needs, or
  - **Local PostgreSQL 16** with those three extensions installed.

That's it. Redis, Meilisearch and the LiteLLM proxy from the original Docker
build are **not required** — the app runs without them (search falls back to
Postgres; caching is in-memory; AI talks straight to your provider).

---

## 1. Backend

```bash
cd backend
npm install
cp .env.example .env        # then edit .env (see below)
npx prisma generate
npx prisma db push          # creates all tables in your database
npm run db:seed             # optional: demo admin + demo user
npm run start:dev           # → http://localhost:3001/api  (Swagger at /api/docs)
```

### backend/.env — the two things you must set

1. **`DATABASE_URL`** — your Supabase connection string **or** local Postgres URL.
2. **`OPENAI_API_KEY`** — needed only for the AI chat/agent endpoints. The rest
   of the app runs fine without it.

> Using an OpenAI-compatible provider instead of OpenAI (OpenRouter, Groq,
> Ollama, …)? Set `AI_BASE_URL` too — see `backend/src/config/ai.config.ts`.

### Seeded logins (after `npm run db:seed`)

| Role | Email | Password |
|------|-------|----------|
| Super Admin | admin@opportunityos.com | Admin123! |
| Demo User | demo@opportunityos.com | Demo123! |

---

## 2. Frontend

```bash
cd frontend
npm install
npm run dev                 # → http://localhost:3000
```

`frontend/.env.local` already points at `http://localhost:3001`. Start the
backend first.

---

## What actually works today (be honest with yourself)

**Working:** auth (register/login/JWT/refresh, Google+GitHub OAuth), the full
database schema, jobs + applications CRUD, dashboard UI, and an AI chat endpoint
that forwards to your LLM.

**Scaffold only (returns empty / not built yet):** the Leads, Freelance and CRM
modules, and all 10 named AI agents (resume tailoring, ATS scoring, website
audit, cold-outreach drafting, etc.). There is **no** web scraping, **no** email
sending, and **no** auto-apply. Those are the features that need real building.

See `docs`/issues for the roadmap. The highest-value first feature to implement
is **resume tailoring + ATS scoring** against a job description — it's real,
legal, and the agent stubs are already wired for it.

---

## Notes

- **Search** is disabled unless you set `MEILI_HOST`. Text search on jobs falls
  back to a Postgres `ILIKE` query — good enough for local dev.
- **Background jobs** (BullMQ/Redis) were removed from the local build because no
  processors exist yet. Re-add `QueueModule` when you build the first one.
- **File uploads** save to `backend/uploads/` on local disk by default.
