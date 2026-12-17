# Islamic Libraries

Islamic Libraries is a production static website for Islamic books, Quran reading and recitation, fatwas, educational videos, reference content, and practical tools. The public site uses HTML, CSS, and Vanilla JavaScript and is designed to remain compatible with static hosting.

## Project structure

- `assets/css/` — shared presentation styles.
- `assets/js/` — shared behavior and curated data.
- `adhkar/`, `aqeedah/`, `fatawa/`, `fiqh/`, `hadith/`, `seerah/`, `tafsir/` — topic pages.
- Root HTML files — primary navigation and product pages, plus `about.html`, `contact.html`, `privacy.html` and `terms.html` (linked from every footer; keep them linked when adding pages).
- `kitab/` — generated static pages for each book (`kitab/{id}.html`).
- `scripts/` — repository validation tooling; not required by the published site.
- `docs/adr/` — architectural decision records.
- [December 10 crawl and usability handoff](docs/crawl-and-usability-handoff-2026-12-10.md) — shipped improvements, verification steps, and open priorities.

## Development

The public site does not require a build step. Serve the repository root with any static HTTP server and open `index.html` through that server.

Use Node.js 20 or newer for validation:

```sh
npm ci
npm run generate:search
npm run generate:book-pages
npm run generate:sitemap
npm run inventory
npm run validate
```

The search-generation command rebuilds the compact lazy-loaded search catalog from the checked-in base-book snapshot, local book additions, and all fatwa data files. Run it whenever book or fatwa data changes. `generate:book-pages` writes a static `kitab/{id}.html` page for each catalogued book (unique title, description, and canonical). The legacy `book.html?book=ID` links stay valid and redirect to the new URL. `generate:sitemap` rebuilds `sitemap.xml` from indexable canonicals, including those book pages, and sets `<lastmod>` from each file's last Git commit date. The inventory command reports content totals and rejects duplicate or incomplete fatwa records, invalid source URLs, unknown categories, duplicate local book IDs, and a stale homepage fatwa count. The validation command includes this inventory check, then checks JavaScript syntax, CSS structure, essential HTML, SEO, accessibility and external-link security contracts, PWA files, local links, breadcrumb names, sitemap lastmod values, and that generated book pages and the sitemap are up to date. Pull requests that change public pages or assets also run Lighthouse against representative home, Quran, and book-library routes; performance and best-practice regressions are reported while accessibility and SEO minimums are enforced.

## Deployment

GitHub Pages is the canonical deployment target. Cloudflare compatibility is preserved, but Netlify configuration is intentionally not maintained. Do not rename public files or folders because their paths are indexed URLs.

The site includes a web app manifest and a root service worker. Visitors can install it from a supported browser, and core pages remain available after a successful first visit when the connection is interrupted. The shared application script resolves repository-relative paths, so the same PWA files work on a custom domain and under a GitHub Pages project path.

## Quality goals

- Lighthouse category scores above 95 where third-party services permit.
- WCAG 2.2 AA accessibility.
- Stable canonical URLs and complete structured metadata.
- Safe DOM rendering and restrictive hosting headers where compatible.
- Fast Arabic and English-aware search with lazy-loaded large datasets.

## Contributions and AI-assisted work

Read `AGENTS.md` and `AI_RULES.md` before making changes. Work in small phases, preserve content and architecture, record significant decisions in `docs/adr/`, and run `npm run validate` before every commit.

### Offline scope

After a successful service-worker installation, core page shells and shared Quran/search scripts are cached. Previously visited same-origin pages can be reused when the network fails. A page that has not been cached displays an explicit offline 503 response, rather than showing the homepage at the wrong URL. Quran text, tafsir, and audio are not pre-downloaded; the same-origin book data is cached on first use, so page-shell availability does not guarantee those features work offline. The separately saved reciter catalog stores metadata only. Cache upgrades remove only this application's caches.
