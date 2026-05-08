# Map Architecture

## Provider Decision

The app starts with MapLibre GL JS for the basemap and deck.gl for the startup visualization layer.

- MapLibre owns tiles, camera, controls, and style URL loading.
- deck.gl owns company points, picking, labels, future heatmaps, arcs, and timeline overlays.
- Product state is not stored in MapLibre or deck.gl objects.

Mapbox should remain swappable by keeping provider-specific code at the map canvas boundary. Domain layers should accept plain `StartupMapCompany[]` data and return deck.gl layers.

## URL State

The URL is the source of truth for shareable map state:

- `sector`
- `stage`
- `county`
- `company`
- `year`
- `view`
- `q`
- `lat`, `lng`, `z`, `pitch`, `bearing`

Filters, selected company, timeline year, and camera position must round-trip through query params. This gives us Google Maps-style links, link previews, reproducible bug reports, and eventually indexable company/map states.

## Current Data Contract

`GET /api/map/companies` returns:

- filtered `companies`
- global `facets`
- `summary` counts

The current CSV has no real coordinates, so the API resolves city/county centroids and marks each point with `coordinatePrecision`. Address-level geocoding should be a separate enrichment step with source evidence, not hidden inside UI code.

## Guardrails

- Do not put startup rendering logic inside provider-specific MapLibre code.
- Do not invent historical events or precise coordinates from the seed CSV.
- Do not introduce URL state that cannot be shared or restored.
- Do not depend on a paid map provider for core product data layers.
