<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.

<!-- END:nextjs-agent-rules -->

# Project Guardrails

This repository is for the Startup State hackathon and is currently scoped to the Utah Startup Map. Do not build the Founder Navigator unless the human explicitly changes scope.

## Competition Memory

Source prompt: https://startupstate.netlify.app/ (checked May 8, 2026).

This is the Utah Governor's Office of Economic Development AI Builder Day. The winning build can go live on `startup.utah.gov` and be shown to international investors and entrepreneurs. Treat this as a production-quality civic/economic-development product, not a toy demo.

### Official Challenge

The prompt describes two possible products on one platform:

- **Part 1: The Founder's Navigator**: help founders find relevant state resources in under two minutes.
- **Part 2: The Utah Startup Map**: show what is being built in Utah with an interactive, visual, useful startup ecosystem map.

The prompt explicitly says one exceptional product beats two half-baked ones. Our agreed strategy is to prioritize **Part 2: The Utah Startup Map** and only touch the Navigator if the human explicitly changes scope.

### Non-Negotiable Requirements

- Working prototype: live, clickable demo; not slides or static mockups.
- Personalized experience: the tool should feel different for different users and contexts.
- Easily updatable: new companies/resources must be editable by non-technical users without redeploy.
- Map self-service: companies can add or claim listings with a basic verification flow.
- Rich profile fields: name, website, employees, sector, year founded, LinkedIn, description, address, hiring status, job postings, and photo gallery.
- Map filters: sector, size, stage, hiring status, and location.
- Dual audience: useful for founders moving fast and investors seeing Utah for the first time.
- Production quality: credible enough for a state government website and international investor presentation.

### Rubric

- 30% Usability & Experience: would a real founder actually use this?
- 25% Technical Execution: does it work, and is it scalable?
- 25% Design & Visual Impact: investor-ready presentation quality.
- 20% Innovation & Creativity: did it surprise the judges?

Optimize for a complete, polished, trustworthy map over breadth. The highest-leverage product is a fast ecosystem exploration tool with credible profiles, clear provenance, and self-service freshness loops.

### Agreed Priorities

1. **Map first, always**: keep the Utah Startup Map as the top priority. Do not spend core time on the Founder Navigator.
2. **Trust over spectacle**: provenance, last-confirmed dates, verification state, source links, and admin review beat flashy but untrusted data.
3. **Data freshness is the growth loop**: claimed profiles, 30-day hiring refresh, correction suggestions, and admin review are the mechanism that keeps the map alive.
4. **Shareable URL state**: map view, filters, camera, selected company, timeline year, and mode should be represented in URL state so links are durable and previewable.
5. **Timeline dimension matters**: represent startup formation, funding, exits, closures, moves, hiring changes, and announcements over time when sourced data exists. Never invent dated events.
6. **Self-service profile creation matters**: users should be able to add a business declaratively, ideally by pinning/confirming location on the map or entering an address, then entering evidence.
7. **Admin workflow matters**: admins need a review queue, workspace admin management, and clear action states for approve/reject/needs-info/duplicate.
8. **Performance is product quality**: avoid full-page rerenders on filters, map drag, or URL updates. Keep expensive map/profile layers memoized and measured.
9. **Light/dark theme must be first-class**: the geometric Palantir/retro map UI should retheme cleanly, including basemap styles and contrast.
10. **PlanetScale is the real database**: do not rely on local Postgres as source of truth. Use Drizzle migrations against PlanetScale Postgres, with privileged URLs for migrations/seed and app URLs for runtime.

### Strategic Pushbacks To Preserve

- Do not build production-time scraping. One-time enrichment scripts are allowed only if results are stored with provenance.
- Do not let a 3D force graph become the product. It is a stretch/wow layer after the map, profiles, filters, claim/add flows, and admin review work.
- Do not hallucinate founder genealogies or "mafias". Relationship edges must be curated, cited, and labeled by confidence.
- Do not imply the database is complete. Say what is seeded, claimed, confirmed, sourced, or pending review.
- Do not overbuild sponsorship/reinvestment before core map requirements. If it appears, frame it as ecosystem reinvestment, not advertising.
- Do not require passwords. Prefer Better Auth magic links and lightweight verification.

### Current Stack/Architecture Agreements

- Next.js App Router, TypeScript, Tailwind CSS v4, heavily customized shadcn primitives.
- Drizzle ORM with SQL migrations in `migrations/`.
- PlanetScale Postgres is the real environment.
- Better Auth magic-link foundation for users/admins.
- TanStack Query for server state, `nuqs` for URL state, Zustand/Jotai only when local/global client state truly needs them.
- Map provider should remain swappable. MapLibre is the default; keep provider boundaries clean enough to move to Mapbox/deck.gl as needed.
- `cmdk`, command palettes, or similar quick-jump UX can be useful, but should support map/profile/admin workflows rather than becoming a separate product.

Before adding product features:

- Read `docs/strategy-critique.md`.
- Check this `Competition Memory` section and preserve the priority order unless the human explicitly changes strategy.
- Prefer data freshness, claimability, provenance, and fast exploration over cinematic complexity.
- Do not add production-time scraping. Enrichment belongs in one-time ETL scripts with saved provenance.
- Do not infer founder/company relationships with an LLM unless the UI labels them as unverified. Curated beats plausible.
- Keep shadcn components as source primitives, but expect heavy custom styling through project tokens and local component composition.
- For database changes, edit `src/server/db/schema.ts`, run `pnpm run db:generate`, review generated SQL in `migrations/`, and commit schema plus migrations together.
- Run `pnpm run check` before handoff when feasible, and `pnpm run ci` before changes that touch build/config/dependencies.
- Use Conventional Commits; `commit-msg` is enforced by Husky.
- Log workflow progress in frequent, focused commits. Prefer committing early and often (or after stable checkpoints) so the history documents iterative work rather than long, opaque batches.
