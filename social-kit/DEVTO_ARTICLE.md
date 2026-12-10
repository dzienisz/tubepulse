---
title: "How I Built TubePulse: A Zero-API-Key YouTube Telemetry & Wrapped Chrome Extension (MV3 + Shadow DOM)"
published: false
description: "Unifying live YouTube video health, Return YouTube Dislike ratios, playback finish-time clocks, 16-week watch heatmaps, and 1080x1350 Wrapped PNG exports in one 100% local Manifest V3 extension."
tags: chromeextension, typescript, react, webdev
cover_image: https://dzienko.dev/photos/tubepulse/dashboard.png
canonical_url: https://dzienko.dev/tubepulse.html
---

Most heavy YouTube viewers end up installing 3 or 4 separate extensions: one to see estimated dislike ratios, one for playback speed shortcuts, one for channel/tag metadata, and another to track screen time.

I wanted a single, fast, privacy-first **Manifest V3** cockpit that combines creator-style video telemetry with personal watch analytics — **with zero YouTube API keys and zero backend tracking servers**.

That became **[TubePulse](https://chromewebstore.google.com/detail/tubepulse/hmafjlkbcklombchdmciohhcfkpmbeon)** ([source on GitHub](https://github.com/dzienisz/tubepulse)).

## What TubePulse Does

1. **Live Shadow DOM On-Page Overlay**:
   - **Video Health Grade (`S+` to `C`)** computed from engagement rate, approval ratio, and views/day velocity.
   - **Optional Return YouTube Dislike bar** fetched cleanly from the background service worker (sends `videoId` only, toggleable in settings).
   - **Live Finish Clock (`Finishes at HH:MM`)** dynamically recalculated from remaining video duration and playback speed (`1x`, `1.25x`, `1.5x`, `1.75x`, `2x`) + cumulative time saved.
   - **Personal History on the Page**: Shows how many hours you've spent on that channel and how many times you've watched the current video.
2. **Full Local Analytics Dashboard**:
   - 16-week watch activity heatmap & 24-hour chronotype chart.
   - Long-form vs. YouTube Shorts breakdown, categories, streaks, and automatic **Viewer Persona** (`Turbo Speedrunner`, `Midnight Owl`, `Shorts Surfer`, `Channel Loyalist`, etc.).
   - **Continue Watching** cards with `?t=Xs` exact resume links.
   - **Wrapped PNG Studio**: Generates crisp `1080×1350` PNG recap cards client-side via Canvas 2D, plus full JSON export/import and a 1-click 90-day demo mode.
3. **Browser Side Panel + 12 Languages**:
   - Docked Live & Today tabs alongside YouTube without covering the player.
   - Localized in **12 languages** (`EN, PL, ES, PT-BR, DE, FR, IT, JA, KO, ZH, HI, ID`) with native `_locales/` manifests.

## Four Interesting Engineering Details

### 1. Isolating Styles Inside YouTube with Shadow DOM
YouTube's Polymer DOM has aggressive global styles and frequent re-renders. Rendering TubePulse's on-page overlay inside an attached **Shadow DOM** root with inlined CSS (`overlay.css?inline` via Vite) prevents both style leaks and layout shifts, while keeping React strictly for the Popup, Side Panel, and Dashboard.

### 2. MAIN-World Bridge for Rich Metadata Across SPA Transitions
Content scripts run in an isolated world and cannot directly read `window.ytInitialPlayerResponse`. TubePulse uses a tiny `MAIN`-world script (`page-bridge.js`) declared in the MV3 manifest that listens to YouTube's `yt-page-data-updated` SPA events and forwards clean metadata (video ID, exact publish date, views, likes, tags, category) over `window.postMessage` to the isolated tracker.

### 3. Accurate Playback Heartbeats & Serialized Storage Queue
Counting tab-open time wildly overestimates watch time. TubePulse samples `<video>` `currentTime`, `paused`, `seeking`, `readyState`, and `playbackRate`, logging both `realWatchSec` (wall-clock elapsed) and `contentWatchSec` (`real * rate`) only while playback actually advances. All heartbeats pass through a serialized promise queue in the MV3 service worker so rapid updates or multi-tab Shorts never drop stats inside `chrome.storage.local`.

### 4. Taint-Free Client-Side Wrapped PNG Exports
Drawing remote channel avatars onto HTML5 `<canvas>` taints the canvas and blocks `toDataURL('image/png')`. TubePulse's Wrapped Studio renders purely with radial gradients, typography, and local metrics, exporting clean `1080×1350` PNGs offline in milliseconds.

## Try It & Contribute

- **Install on Chrome Web Store:** https://chromewebstore.google.com/detail/tubepulse/hmafjlkbcklombchdmciohhcfkpmbeon
- **Project page & 15s demo:** https://dzienko.dev/tubepulse.html
- **GitHub (Chrome, Edge & Firefox MV3 builds):** https://github.com/dzienisz/tubepulse

If you build browser extensions or watch too much technical YouTube at 1.75x speed, I'd love to hear your feedback!
