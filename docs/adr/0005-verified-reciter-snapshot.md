# Reciter snapshot and extra audio hosts

Status: accepted, 2026-12-12.

MP3Quran’s Arabic catalog has 245 distinct reciters. The page previously showed that live list, and fell back to about 60 curated identities when the API failed. A same-origin snapshot now publishes 302 distinct reciters immediately: the verified MP3Quran recordings plus full-surah files from the Islamic Network CDN and QuranicAudio for people who are not already in MP3Quran.

Riwayat stay grouped by reciter identity. Live responses still refresh MP3Quran server URLs and surah lists, and can add reciters, but they do not drop the verified snapshot when the network fails. Playback URLs are built only for HTTPS hosts the catalog already trusts. The snapshot stores catalog metadata, not audio files.
