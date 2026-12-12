# ADR 0005: Chunked, verified video catalog

- Status: Accepted
- Date: 2026-12-12

## Context

Phase D asks for about 5,000 lessons that stay on the site, with working YouTube ids. A single script large enough for that catalog would slow the first view of every video page. The ids also cannot be invented: a wrong id plays the wrong lesson or nothing.

## Decision

- Store the catalog as `window.VIDEOS_MANIFEST` plus section chunks under `assets/js/videos/`. `videos-catalog.js` loads the manifest first, then only the chunks for the open section (or every chunk on `videos.html`).
- Each record is `id`, `title`, `sheikh`, `section`, `youtubeId`, `url`, optional `playlist`, `duration`, and `verified: true`. The page builds DOM nodes from those fields and swaps a fixed-ratio thumbnail for a `youtube-nocookie.com` iframe on click.
- `scripts/ingest-videos.mjs` reads `scripts/video-sources.json`, extracts playlist metadata with `yt-dlp` (no media download), classifies titles into the existing sections plus الحديث والتزكية والتلاوات, and keeps a video only when YouTube oEmbed returns HTTP 200 and `author_url` matches the source channel.
- Existing hand-built lesson cards and their fragment URLs stay in the HTML.

## Consequences

- The public site stays static and does not need a build step to render. Regenerating the catalog needs Node, `yt-dlp`, and network, then `npm run validate`.
- Section sizes follow what the trusted channels actually publish. السيرة and التزكية are smaller than the other sections because fewer titles matched those subjects.
- Playback still depends on YouTube. The facade avoids loading the player until the visitor chooses a lesson.
