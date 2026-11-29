# MTR Next Train (v1.2.1 · Build 20261129_1529)

Flat single-folder GitHub Pages release — unzip and upload all files directly to your repository root.

## Files (All in Root Folder)
- `index.html` — Main HTML page with bookmark & mobile Home Screen icon tags
- `styles.css` — Compact 1-pager mobile stylesheet
- `data.js` — 5 MTR lines (`KTL`, `TWL`, `ISL`, `TKL`, `TCL`) and 56 stations with GPS coordinates
- `i18n.js` — English / Traditional Chinese (HK) strings & storage helpers
- `geo.js` — Haversine nearest-station calculation & two-stage GPS geolocation
- `api.js` — DATA.GOV.HK MTR Next Train API client, parser, and Demo fallback
- `ui.js` — DOM rendering for station header, arrival boards, and station picker
- `app.js` — App state, 30s auto-refresh timer, and event orchestration
- `favicon.png`, `apple-touch-icon.png`, `icon-192.png`, `icon-512.png`, `manifest.webmanifest` — Bright app icons & PWA manifest
