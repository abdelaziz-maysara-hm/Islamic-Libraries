# ADR 0005: Chunked fatwa catalog

Date: 2026-12-12 · Status: Accepted

## Context
Phase C needs the fatwa catalog to grow toward 10,000 records without a single huge script and without slowing the first paint of `fatawa.html`. The existing 259 records stay in `fatawa-data.js` and `fatawa-expand-old*` / `fatawa-extra*` so their ids and shareable `?fatwa=` URLs do not move.

IslamHouse publishes Arabic fatwas through its public API and allows websites to store that text when the wording is unchanged and the author and IslamHouse are cited. Other large public fatwa sites checked for this batch reserve republication.

## Decision
- New fatwas are JSON chunks in `assets/data/fatawa/`, listed by `manifest.json`, fetched in parallel only on the catalog page (`#fatwaContainer`).
- Each record keeps the runtime field `category` and also stores `cat` with the same value, plus `tags`, `source`, and `sourceUrl`.
- `scripts/ingest-islamhouse-fatwas.mjs` refetches the Arabic `fatwa` collection, drops duplicates, and keeps a record only after `https://islamhouse.com/ar/fatwa/{id}` returns the same title.
- `assets/data/fatawa/id-map.json` keeps site ids stable across later ingest runs. New ids start after the legacy catalog.
- Section anchors `sec-*` show counts from the loaded array. Category pages no longer load the catalog, so their headings stay their own titles.

## Consequences
The first HTML response still carries only the small base file. The measured addition is 7 JSON files totaling 532 KB, the largest about 163 KB, fetched together after the catalog page opens. Search, filters, and pagination run on the combined array after the chunks arrive. Reaching 10,000 records means another source with a comparable reuse permission; this pipeline can append chunks without renaming public URLs.
