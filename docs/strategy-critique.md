# Startup State Map Strategy Critique

Source prompt: https://startupstate.netlify.app/

## Hard Read Of The Prompt

The prompt explicitly says one exceptional product beats two rushed products. Prioritizing the Utah Startup Map is strategically sound, but only if the map is genuinely useful for founders and investors. A beautiful map that cannot answer "who should I talk to?" will lose to a quieter product with better discovery.

Judging weights matter:

- Usability & Experience: 30%
- Technical Execution: 25%
- Design & Visual Impact: 25%
- Innovation & Creativity: 20%

That means the winning bet is not maximum novelty. It is high-trust exploration with enough visual drama to feel investor-ready.

## Pushbacks

1. Do not let the 3D force graph become the product. It is a strong demo moment, but the prompt asks for a fast, filterable, self-service company map. If the force graph steals time from profile quality, filtering, or claim flow, it becomes a liability.

2. "Every business in Utah's startup ecosystem" is an impossible accuracy claim. The product should present provenance and freshness: dataset source, last confirmed date, claimed status, and confidence. Trust beats false completeness.

3. Production-time scraping is a dead end. The state cannot own a fragile scraper or a ToS problem. One-time enrichment is fine, but persisted structured data plus self-service updates must be the system of record.

4. Sponsorship/reinvestment is politically delicate. It is a good long-term story, but for the hackathon it should be framed as optional ecosystem funding, not advertising. It is not in the non-negotiable requirements.

5. PostGIS is desirable, not sacred. Verify PlanetScale Postgres extension support before relying on it. If extension support is constrained, store latitude/longitude and use H3 or bounding-box queries first; migrate to native spatial indexes later.

6. Hackathon scope update, May 9: treat self-service data like a trusted communal sheet. A magic-link verified email is enough to add a business, claim a profile, or publish a correction immediately. The abuse controls are a max of two claimed businesses per verified email, visible provenance/audit records, and admin ownership overrides.

7. LLM-inferred "mafia" relationships are dangerous. Founder genealogies should be curated, cited, and labeled. Hallucinated relationship edges are reputationally worse than missing edges.

8. A Web Component wrapper is infrastructure, not an MVP blocker. Build the Next app and API boundaries cleanly first. Package the embeddable surface only once the data contract is stable.

## Stronger Winning Angle

Make data freshness the hero metric. Every profile should be able to say:

- Claimed or unclaimed
- Last confirmed date
- Hiring status expires in 30 days unless refreshed
- Source of key facts
- Suggested corrections pending review

That turns the map from a static visualization into state infrastructure.

## MVP North Star

In the demo, an investor should understand Utah's startup density in 30 seconds, filter to a sector or region in 10 seconds, and open a company profile that feels credible. A founder should find adjacent companies, customers, partners, or acquirers without learning the interface.

## Data Model North Star

Do not implement these models yet, but the architecture should bend toward:

- Company
- CompanyLocation
- CompanyEvent
- CompanyClaim
- CompanyVerification
- Person
- Relationship
- JobPosting
- MediaAsset
- DataSource

The relationship graph should be a layer on top of the company directory, not a parallel database.
