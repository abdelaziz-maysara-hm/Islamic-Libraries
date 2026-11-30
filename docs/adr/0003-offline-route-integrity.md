# Offline route integrity

Accepted: 2026-11-30.

Serve a cached same-origin route when network retrieval fails. Do not substitute the homepage for an uncached arbitrary URL. Instead return a self-contained Arabic offline explanation with HTTP 503, no-store and noindex. A navigation after connectivity returns retries the real route.

Precache the existing core page shells and their shared Quran/search dependencies. This does not pre-download external text, tafsir, recordings, or pinned base-book data. Document the distinction rather than promising full offline content.

Application cache versions use the islamic-libraries- prefix. Activation removes only older matching caches; unrelated caches are preserved. Successful network retrieval remains useful even if updating its cache fails.
