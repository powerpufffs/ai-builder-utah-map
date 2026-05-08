# Database Migrations

This folder stores generated SQL migrations for Drizzle.

## Mental Model

There are three pieces:

1. `src/server/db/schema.ts`
   The source of truth for table definitions in TypeScript.

2. `migrations/*.sql`
   Versioned SQL files generated from schema changes. Commit these files.

3. `migrations/meta/*`
   Drizzle bookkeeping metadata. Commit this too. Do not hand-edit it unless you are deliberately repairing migration history.

## Normal Workflow

1. Edit `src/server/db/schema.ts`.
2. Run `pnpm run db:generate`.
3. Read the generated SQL in `migrations/`.
4. Run `pnpm run db:migrate` against your development database.
5. Commit the schema change and generated migration files together.

## Commands

```bash
pnpm run db:generate
pnpm run db:check
pnpm run db:migrate
pnpm run db:studio
```

`pnpm run db:push` is useful for quick local prototyping, but avoid it for shared databases because it applies schema changes without a reviewed migration file.
