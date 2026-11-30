# Reciter catalog caching

Status: accepted, 2026-11-30.

Cache the provider payload in localStorage only after it has produced a nonempty validated catalog. Reapply existing server and surah validation on every use. Reuse for 24 hours, refresh on the next visit after expiry, and allow an explicit refresh to bypass it. If the network fails, accept cached payloads up to seven days old and identify the stale result and saved time in the UI. Reject future timestamps, incompatible versions, malformed JSON, empty payloads, and older entries. Fall back to the curated list when no usable payload exists. Storage denial/quota errors must not affect playback or network loading.

This cache contains catalog metadata only, not Quran text, audio files, or a guarantee of offline playback. Updating the schema requires a new version/key.
