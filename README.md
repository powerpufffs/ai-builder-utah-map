# Startup State Map

Repository foundation for the Utah Startup Map hackathon build.

Scope for now: setup only. No map, graph, claim flow, profile pages, API routes, or database models have been implemented yet.

## Getting Started

Copy environment placeholders and fill local values:

```bash
cp .env.template .env
```

Install and run:

```bash
corepack enable
pnpm install
pnpm run dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser.

## Stack

- Next.js App Router
- TypeScript
- Tailwind CSS v4
- shadcn/ui source components
- Drizzle ORM for PostgreSQL
- TanStack Query
- nuqs
- Zustand and Jotai installed for state, pending final usage boundaries
- oxlint, ESLint, Prettier, and strict TypeScript guardrails

## Commands

```bash
pnpm run dev
pnpm run fix
pnpm run typecheck
pnpm run lint
pnpm run format:check
pnpm run check
pnpm run ci
```

If you have `just` installed, the `Justfile` mirrors the same workflow:

```bash
just dev
just fix
just ci
```

## Guardrails

Husky hooks are installed by `pnpm install`:

- `pre-commit`: formats/lints staged files and typechecks.
- `commit-msg`: enforces Conventional Commits.
- `pre-push`: runs full CI checks.

## Strategy

Read `docs/strategy-critique.md` before building features. The key constraint is simple: win with a high-trust, self-service, investor-ready Utah Startup Map rather than a fragile visualization demo.

## Database

Drizzle is initialized for PostgreSQL. Add `DATABASE_URL` in `.env`, define tables in `src/server/db/schema.ts`, then use:

```bash
pnpm run db:generate
pnpm run db:check
pnpm run db:migrate
pnpm run db:push
pnpm run db:studio
```

Generated SQL migrations live in `migrations/`. Read `docs/database-migrations.md` for the workflow before changing schema.
