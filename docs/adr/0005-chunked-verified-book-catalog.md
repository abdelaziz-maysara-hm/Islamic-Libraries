# ADR 0005: Chunked verified book catalog

- Status: Accepted
- Date: 2026-12-12

## Context

Phase B needs the catalog to grow toward 5,000 books while every new source link is checked against the live page. The current generator writes one `kitab/{id}.html` file per search-catalog book, and `npm run validate` requires each of those files in `sitemap.xml`.

Minting thousands of near-duplicate HTML shells would fight the rule against mass-generated thin pages, slow validation (it reads every HTML file), and add repo weight without hosting the book text. GitHub Pages and Cloudflare can serve the files, but the existing 213 static pages are already the indexed URLs. `book.html` is `noindex`, and sitemap entries may not be query-string book URLs.

Shamela book pages respond with a Cloudflare challenge to this client, so a guessed Shamela id cannot be recorded as verified.

## Decision

- Keep `kitab/1.html` … `kitab/213.html` as the only static book pages. `book.html?book=ID` still redirects to them for those ids.
- Store newly verified books in numbered chunks under `assets/js/books/`, with a compact `manifest.js` (counts, ranges, chunk file names).
- `books-all.html` and `books.html` load every chunk and compute counts from `ALL_BOOKS.length`.
- Curated `books-*.html` pages stay small: they read manifest counts and link to `books-all.html?category=…`, which already searches, filters, and paginates.
- A catalog id without a static file renders on `book.html?book=ID` by loading only that id's chunk. The shell stays `noindex`. Its URL is not added to `sitemap.xml`. The noscript directory on `books-all.html` lists the on-site links.
- Global search keeps the generated `search-catalog.js` pointed at `kitab/{id}.html`. Verified additions load separately as `books-search-index.js` and link to `book.html?book=ID`.
- `scripts/ingest-verified-books.mjs` is the only writer. It accepts a Waqfeya book after the book URL itself returns HTTP 200 and the visible title and author match that page exactly.

## Consequences

- Existing public book URLs do not change.
- The indexed sitemap grows only when a real static page is added.
- Re-running ingestion is resumable from `scripts/.cache/book-ingest/` (not committed). `npm run validate` checks the chunk schema and counts locally; it does not refetch thousands of pages.
