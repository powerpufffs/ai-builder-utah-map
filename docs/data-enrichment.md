# Data Enrichment Runbook

The map should treat enrichment as one-time ETL plus ongoing profile incentives,
not production-time scraping. The job is to collect credible source documents,
extract event candidates, review the best ones, and promote only sourced facts
into the public timeline.

## Throughput Strategy

The current development machine has 16 logical CPUs and 128 GB RAM, so local
parsing is not the bottleneck. Network latency, provider rate limits, and
database round trips dominate. The enrichment CLI therefore uses bounded
network concurrency:

- Serper: defaults to 24 concurrent query jobs.
- Exa: defaults to 12 concurrent query jobs.
- Google News RSS: defaults to 10 concurrent query jobs.
- GDELT: defaults to 1 concurrent query job because the free endpoint asks for
  one request every 5 seconds.

Override with `--concurrency=N` when a provider rate limit or database pool is
the real constraint. Keep `--max-results` small at first; `6` to `10` results
per query is enough to create useful timeline texture.

## Storage Model

Enrichment writes to a staging layer before it touches public timeline rows.

1. `enrichment_runs`
   Records a one-time job, provider, concurrency, limits, timing, and summary
   counts.

2. `enrichment_queries`
   Stores each company/query/provider request. Failed queries are visible and
   rerunnable.

3. `source_documents`
   Stores canonical source metadata. Raw article bodies are not required for
   the demo; keep URL, title, publisher, published date, retrieved date, and
   compact metadata/snippets.

4. `company_source_links`
   Links a source to a company with relation `news_candidate`.

5. `enrichment_source_candidates`
   Stores deduped search results per company/provider/canonical URL with rank,
   snippet, provider payload, and review status.

6. `enrichment_event_candidates`
   Stores heuristic or AI-extracted timeline events. These are not public facts
   yet. They carry event type, event date, amount, confidence, source, dedupe
   key, and review status.

7. `company_events` and `event_sources`
   Public timeline rows. These should be populated after review or by an
   explicit high-confidence auto-promotion run.

This keeps the app honest: search tools discover evidence, while reviewed
events power the investor-facing timeline.

## Geocode Enrichment

The seed CSV contains street addresses but no coordinates. The public map
therefore falls back to city/county/state centroids until `company_locations`
has stored latitude and longitude values.

Use the Utah Geospatial Resource Center API as the first geocoder because it is
Utah-specific and backed by state/county address point and road centerline data.
The script stores the coordinates plus match metadata directly on
`company_locations`: provider, status, score, locator, match address, input,
source URL, payload, and geocoded timestamp.

Dry run the parsed address inputs:

```sh
pnpm run db:enrich:geocodes -- --dry-run --limit=20
```

Run the conservative pass:

```sh
UGRC_API_KEY=... pnpm run db:enrich:geocodes -- --concurrency=4
```

By default, only high-scoring UGRC address-point matches are accepted and
written to `latitude` / `longitude`. Road-centerline matches, tied candidates,
low scores, missing addresses, and non-Utah results are recorded as review
states instead of being promoted to map coordinates. Use
`--allow-road-centerlines` only when interpolated road coordinates are acceptable
for the demo.

## Logo Enrichment

Logos are stored as `media_assets` rows with `asset_type = logo`. The URL is a
hosted image URL, not base64. Each inserted logo also gets a `source_documents`
row and a `company_source_links` relation of `logo_asset`, so the provenance can
be reviewed later.

The logo pass uses this order:

1. Company website metadata: JSON-LD `logo`, apple touch icons, declared
   favicons, and social image metadata.
2. Logo.dev CDN when `LOGO_DEV_PUBLISHABLE_KEY` is present.
3. Google favicon service.
4. Favicon.im and DuckDuckGo favicon fallbacks for misses.

Clearbit is intentionally excluded because its public Logo API sunset on
December 1, 2025.

Dry run:

```sh
pnpm run db:enrich:logos -- --dry-run --limit=10
```

Seed hosted logo URLs:

```sh
pnpm run db:enrich:logos -- --concurrency=24
```

Refresh a small set:

```sh
pnpm run db:enrich:logos -- \
  --refresh \
  --slug=filevine,podium \
  --concurrency=4
```

Use `--storage=public` only when we intentionally want to download and self-host
assets under `public/company-logos`. The default `remote` mode avoids checking
logo binaries into the repo.

## Founding Year Enrichment

Founding years are written back to the seed CSV because the map timeline already
derives `founded` events from the structured `companies.year_founded` field.
The enrichment script adds provenance columns beside the year so estimates stay
auditable:

```sh
pnpm run db:enrich:founding-years -- --refresh
```

Use `--curated-only` after adding reviewed overrides to update only known
corrections without rerunning web search:

```sh
pnpm run db:enrich:founding-years -- --refresh --curated-only
```

Confidence labels:

- `sourced-high`: direct source or curated profile evidence.
- `sourced-medium`: useful third-party profile evidence that should still be
  checked during admin review.
- `estimated-domain`: domain registration year used as a proxy.
- `estimated-stage`: explicit educated guess from stage, employee band, and
  public profile context.

## News Announcement Enrichment

Dry run against two companies:

```sh
pnpm run db:enrich:news -- --provider=gdelt --limit=2 --dry-run
```

Cheap Google News-style pass with Serper:

```sh
SERPER_API_KEY=... pnpm run db:enrich:news -- \
  --provider=serper \
  --query-mode=core \
  --max-results=8 \
  --concurrency=24
```

Free Google News RSS pass:

```sh
pnpm run db:enrich:news -- \
  --provider=google-news \
  --query-mode=core \
  --max-results=8 \
  --concurrency=10
```

Semantic second pass with Exa:

```sh
EXA_API_KEY=... pnpm run db:enrich:news -- \
  --provider=exa \
  --query-mode=deep \
  --max-results=6 \
  --concurrency=12
```

Run a single company while tuning:

```sh
pnpm run db:enrich:news -- \
  --provider=gdelt \
  --slug=podium \
  --query-mode=deep \
  --max-results=5
```

Auto-promote only when you want to quickly seed visible timeline events:

```sh
SERPER_API_KEY=... pnpm run db:enrich:news -- \
  --provider=serper \
  --auto-promote-min=90
```

Auto-promoted events are inserted with `verification_status = pending` and an
`event_sources` link. For the final demo, review the event candidate queue and
promote curated rows rather than relying only on heuristics.

## Query Design

The CLI generates company-specific announcement queries:

- `"Company" Utah startup announcement`
- `"Company" raises funding Utah`
- `"Company" launches product Utah`
- `"Company" acquired Utah`
- `"Company" expands Utah headquarters`
- `"Company" award Utah technology`

`--query-mode=deep` adds funding rounds, partnerships, hiring/layoff language,
founder context, and generic press release searches.

The script also ORs in the normalized website domain when available. That helps
with generic company names while still allowing useful news articles that only
mention the company name.

## Review Priorities

Review and promote in this order:

1. Funding events with dollar amounts.
2. Acquisitions, IPOs, and shutdowns.
3. Product launches and Utah expansions.
4. Awards, grants, patents, and hiring updates.
5. General announcements only when they add real timeline texture.

Avoid marking a company closed unless the source plainly says it shut down,
dissolved, entered bankruptcy, or ceased operations. Legal dissolution is a
signal, not always proof of operational death.

## Demo Goal

The timeline should make Utah's startup map feel alive:

- Dots appear by founding/incorporation/first-known event.
- Major events pulse on the year they happened.
- Acquired companies stay visible with a lifecycle badge.
- Confirmed closures can dim, but suspected inactivity should stay internal.

The highest-value seed is not every article. It is a trustworthy event spine
with enough density that scrubbing through years visibly changes the ecosystem.
