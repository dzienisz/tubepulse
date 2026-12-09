# TubePulse — YouTube Stats & Live Telemetry

A privacy-first, zero-API-key **Chrome Manifest V3** extension that unifies live on-page YouTube telemetry with personal watch-time analytics, Wrapped PNG cards, and a Chrome Side Panel companion.

## Features

- **Shadow DOM On-Page Overlay**: Video Health Grade (`S+`–`C`), engagement rate, views/day velocity, optional Return YouTube Dislike approval bar, stream health, clickable tags, HD thumbnail link, live `Finishes at HH:MM` clock, 1-click speed pills (`1x`–`2x`), and personal channel watch history.
- **Popup & Chrome Side Panel**: Real-time "Now Watching" telemetry, daily goal ring, active streak, 7-day sparkline, Continue Watching resume list, and a modular `Lounge` tab ready for future extension-only video chat rooms.
- **Full Analytics Dashboard**: 16-week watch heatmap, 24-hour chronotype chart, Long-form vs Shorts split, category breakdown, Viewer Persona badge, 1-click 90-day demo data loader, JSON export/import, and a pure Canvas 2D **Wrapped PNG Studio** (`1080×1350`).

## Scripts

```bash
npm install
npm run typecheck    # TypeScript strict check
npm test             # Vitest unit tests
npm run build        # Build unpacked Chrome extension into dist/
npm run package      # Build & create release/tubepulse-v1.0.0.zip for CWS
npm run video        # Render 27s 1080p Nano Banana launch trailer
npm run social-kit   # Generate social media graphics, PDF carousel & 9:16 Reel
```

## Load Unpacked in Chrome

1. Run `npm install && npm run build`.
2. Open `chrome://extensions/` and enable **Developer mode**.
3. Click **Load unpacked** and select the `dist/` directory.

## Store, Video & Social Assets

- `release/tubepulse-v1.0.0.zip` — Chrome Web Store submission bundle
- `store-assets/` — CWS PNGs (`icon-128`, `1280×800` screenshots, `440×280` & `1400×560` promo tiles), `STORE_LISTING.md`, `PRIVACY_POLICY.md`, `tubepulse-promo.mp4`
- `social-kit/` — `1200×675` hero, `1080×1080` square card, 4-slide LinkedIn PDF carousel, `1080×1920` 9:16 Reel, and `POSTS.md`
