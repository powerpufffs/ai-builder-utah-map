# Seed Data Verification

Verified on May 8, 2026 against local Postgres 17.7 on port `55432`.

## Commands Run

```bash
DATABASE_URL="postgresql://isaactai@localhost:55432/startup_state" pnpm run db:migrate
DATABASE_URL="postgresql://isaactai@localhost:55432/startup_state" pnpm run db:seed:map-csv
```

The seed command was run twice to verify idempotency.

## Import Result

```json
{
  "companyCount": 218,
  "originalRows": 222,
  "usableRows": 220,
  "mergedCompanies": 218
}
```

## Persisted Counts

| Relation    | Count |
| ----------- | ----: |
| companies   |   218 |
| locations   |   210 |
| sectors     |     7 |
| stages      |     7 |
| source_rows |   220 |

## Sector Counts

| Sector           | Companies |
| ---------------- | --------: |
| B2B Software     |       120 |
| Consumer         |        37 |
| Bio/Medical Tech |        18 |
| FinTech          |        18 |
| Energy           |         9 |
| Security         |         9 |
| Marketplaces     |         7 |

## Stage Counts

| Stage        | Companies |
| ------------ | --------: |
| Bootstrapped |         3 |
| Pre-Seed     |        15 |
| Seed         |       113 |
| Series A     |        53 |
| Series B     |        18 |
| Series C     |         8 |
| Series D+    |         8 |

## Notes

- The importer dedupes by normalized website domain first, then by company name and city when no website exists.
- Duplicate-domain rows collapse into a single company while every source row remains auditable in `seed_import_rows`.
- The CSV does not include latitude/longitude, founding year, hiring status, jobs, photo gallery, funding events, or verification state.
