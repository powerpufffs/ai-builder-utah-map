<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.

<!-- END:nextjs-agent-rules -->

# Project Guardrails

This repository is for the Startup State hackathon and is currently scoped to the Utah Startup Map. Do not build the Founder Navigator unless the human explicitly changes scope.

Before adding product features:

- Read `docs/strategy-critique.md`.
- Prefer data freshness, claimability, provenance, and fast exploration over cinematic complexity.
- Do not add production-time scraping. Enrichment belongs in one-time ETL scripts with saved provenance.
- Do not infer founder/company relationships with an LLM unless the UI labels them as unverified. Curated beats plausible.
- Keep shadcn components as source primitives, but expect heavy custom styling through project tokens and local component composition.
- For database changes, edit `src/server/db/schema.ts`, run `pnpm run db:generate`, review generated SQL in `migrations/`, and commit schema plus migrations together.
- Run `pnpm run check` before handoff when feasible, and `pnpm run ci` before changes that touch build/config/dependencies.
- Use Conventional Commits; `commit-msg` is enforced by Husky.
