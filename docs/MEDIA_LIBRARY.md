# Listening library — deferred lab

An audio-library and transport reference using shared tokens, media strip and
semantic rows. Original local vector covers, collection/title search, independent
fixed queue, explicit previous/next, play/pause and position, media-event
derived state and visible error handling. Selection loads a preview without
autoplay. The actual audio source is a bounded original low-amplitude PCM WAV
tone generated in memory (6–10 seconds, mono 16kHz); only the current object URL
is retained. No recordings, network, streaming, provider, account, history,
persistence or dependencies. The browser playback engine handles decoding and
time; this is not a released Music player or an audio-quality qualification.
The existing browser regression suites verify responsive layout, metadata,
queue boundaries, filtering, focus, seek and no autoplay. Physical audio output,
screen readers, touch, real zoom, real media integration and independent
visual acceptance remain separate.

The transport precedes the collections in both visual and document order;
it stays directly reachable without a fixed overlay. Pending playback may be
cancelled explicitly. No automatic track advance is introduced.

WebKit exposed same-origin generated blob URLs to the test interception layer.
The harness permits only its own loopback-origin blobs in addition to the
existing loopback HTTP resources; external requests remain blocked. Playback
status announcements change only on actual state transitions.
