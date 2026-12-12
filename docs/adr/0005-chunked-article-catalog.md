# ADR 0005: Chunked static catalog for article pages

- Status: Accepted
- Date: 2026-12-12

## Context

The article library is a set of static HTML pages. Putting every card into `articles.html` made the featured list clear for 34 articles, and it does not scale to a thousand pages: the HTML, the ItemList, and the first load would all grow with the full text of the catalog.

The public routes of the original articles stay as they are. New articles need their own crawlable URLs, sitemap entries, and search hits, without a frontend framework or a build step in the browser.

## Decision

- New articles are static pages at `articles/{slug}.html`, generated from reviewed lesson records in `scripts/articles/banks/`.
- The generator is `npm run generate:articles`. `npm run validate` checks that the pages, topic indexes, and chunked catalog match that generator.
- Lesson records must quote the vendored Uthmani text (`data/quran/uthmani.json`, Hafs) by surah and ayah, or cite a wording restricted to Bukhari, Muslim, or both. The generator rejects short pages, duplicate prose, and grades outside the two Sahihs.
- `articles.html` keeps the original featured groups. A generated block adds topic links, and `assets/js/articles-browse.js` loads `assets/js/articles-index/chunk-*.js` for search, topic filtering, and pagination.
- Crawlable lists live at `articles/topics/{category}.html`. New articles are added to the generated search catalog; the original 34 stay in `SITE_INDEX`.
- The service worker cache version moves to v5 because the precached search catalog changes. Article HTML is not precached in bulk.
- The first generated batch is 516 pages (114 surah guides, passage notes, sahihayn hadith lessons, and shorter sets in aqeedah and seerah). Banks that only reached the length gate by repeating boilerplate were not published. The featured 34 pages stay, so the public index lists 550 articles.

## Consequences

- A new article is added by editing a bank file and rerunning `npm run generate:articles`, `npm run generate:search`, and `npm run generate:sitemap`.
- The Quran text file is public static data, not a rendered page.
- Generated HTML should be regenerated rather than hand-edited, or the validator will fail.
