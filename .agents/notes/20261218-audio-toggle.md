# Audio toggle (bottom-left glass mute)

Status: implemented

- Added `src/audio-toggle.js`: fixed bottom-left frosted-glass speaker button.
- Toggles `AppState` key `Global/audioEnabled` (same path as original NavUI mute).
- Appears after 4s with a 1s opacity/transform fade (`is-visible`) on desktop only.
- Phone layout: button stays hidden (`is-phone-hidden`) and background music is forced muted (`silencePhone`).
- Original MusicPlayer / Nav audio chrome stays hidden via `hide-chrome.js`.
- Wired through `scripts/build.mjs`, `scripts/check.mjs`, and README feature note.
