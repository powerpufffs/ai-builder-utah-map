# Startup State Map Build Plan

## Requirements From The Prompt

- Working, clickable prototype.
- Non-technical content updates without redeploy.
- Self-service company profiles with basic verification.
- Rich profile fields: name, website, employees, sector, year founded, LinkedIn, description, address, hiring status, job postings, and photo gallery.
- Fast map filtering by sector, size, stage, hiring status, and location.
- Dual audience: time-pressed founders and investors seeing Utah for the first time.
- Production quality suitable for state government and international investors.
- Depth over breadth: one polished product beats two rushed ones.

## Build Chunks

1. **Data Foundation**
   - Drizzle schema for companies, sectors, stages, locations, events, sources, verification, claims, jobs, media, and relationships.
   - Seed importer for the provided CSV.
   - Generated SQL migrations committed under `migrations/`.
   - Acceptance: `pnpm run db:generate`, `pnpm run db:check`, `pnpm run db:seed:map-csv`, and `pnpm run ci` pass against a configured Postgres database.

2. **Seeded Map API**
   - Read-only API endpoints for companies, filters, selected profile, and timeline summaries.
   - Query params via `nuqs` shape: sector, stage, size, hiring, verified, city/county, year.
   - Acceptance: API returns deterministic seed data with counts and filter facets.

3. **Map Shell**
   - Mapbox/deck.gl canvas with token-driven dark/light visual system.
   - Left filters, right profile panel, bottom timeline scaffold.
   - Acceptance: usable local app with seed companies rendered as list/map-ready data.

4. **Timeline Layer**
   - Event model powering founding/funding/exit/closure density.
   - Seed only known CSV profile events initially, then enrich via sourced candidate events.
   - Acceptance: timeline scrubber changes active company/event counts.

5. **Self-Service Trust Loop**
   - Claim profile, domain-email verification, change request queue, freshness badges.
   - Hiring status expires after 30 days unless reconfirmed.
   - Acceptance: a founder can request ownership and submit a profile update.

6. **Enrichment Pipeline**
   - Deterministic public APIs first: Utah corporations, SEC Form D/EDGAR, SBIR, USAspending, USPTO.
   - AI/search tools only produce sourced candidate events, never directly trusted facts.
   - Acceptance: candidate events have source documents, confidence, and review status.

## Current Seed CSV Mapping

Relevant columns:

- `Startup Name` -> `companies.name`
- `Website` -> `companies.website_url`, `companies.normalized_website_domain`
- `LinkedIn Link` -> `companies.linkedin_url`
- `Description of startup` -> `companies.description`
- `Stage` -> `stages` and `companies.stage_id`
- `# of Employees` -> `companies.employee_band`, min/max employee counts
- `Section` -> `sectors` and `company_sectors`
- `Full Address` -> `company_locations.full_address`, parsed city/state/postal when possible

Not present in CSV:

- founding year
- hiring status
- job postings
- photo gallery
- latitude/longitude
- timeline events
- verification/claim state

Those should be added through enrichment, founder updates, and sourced evidence rather than invented.

## Seed Import Command

The competition CSV is copied to `data/seed/map-data-builder-day.csv`. Once `DATABASE_URL` points at a reachable Postgres database, run:

```bash
pnpm run db:migrate
pnpm run db:seed:map-csv
```

The importer is intentionally conservative. It dedupes by normalized website domain, preserves raw rows in `seed_import_rows`, and keeps the CSV as evidence through `source_documents` instead of pretending the seed data is verified founder-confirmed data.
