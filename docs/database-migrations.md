# How Drizzle Migrations Work

Migrations are the database equivalent of Git commits. They let every environment apply schema changes in the same order.

The app schema starts in TypeScript:

```ts
// src/server/db/schema.ts
import { pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";

export const companies = pgTable("companies", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});
```

Then Drizzle compares that schema to its last snapshot and generates SQL:

```bash
pnpm run db:generate
```

That creates files in `migrations/`, for example:

```sql
CREATE TABLE "companies" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "name" text NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL
);
```

To apply pending migrations to the database:

```bash
pnpm run db:migrate
```

Drizzle records applied migrations in a table inside the database, so it knows what has already run.

## PlanetScale Postgres

The app is meant to run against PlanetScale Postgres, not a throwaway local
database. Use two URLs when possible:

```bash
DATABASE_URL="postgresql://ROLE.BRANCH:PASSWORD@HOST.horizon.psdb.cloud:6432/postgres?sslmode=require"
DIRECT_DATABASE_URL="postgresql://ROLE.BRANCH:PASSWORD@HOST.horizon.psdb.cloud:5432/postgres?sslmode=require"
```

`DATABASE_URL` is for the Next.js app. Prefer the PgBouncer port `6432` for
application traffic. `DIRECT_DATABASE_URL` is for Drizzle migrations and admin
imports. It should point at the direct primary connection on `5432`.

The code also accepts `DATABASE_URL2` as a temporary privileged fallback because
some PlanetScale copy/paste flows make it easy to add a second URL before
renaming it. Prefer `DIRECT_DATABASE_URL` once the project settles.

To seed the Startup State map after migrations:

```bash
pnpm run db:seed:map-csv
```

That command reads `SEED_CSV_PATH` or defaults to `data/seed/map-data-builder-day.csv`.

## Rules Of Thumb

- Change tables in `src/server/db/schema.ts`, not directly in SQL first.
- Commit generated migration SQL and Drizzle metadata.
- Read generated SQL before applying it.
- Use `db:migrate` for real environments.
- Use `db:push` only for throwaway local prototyping.
- If a migration has been applied anywhere shared, do not edit it. Create a new migration instead.
