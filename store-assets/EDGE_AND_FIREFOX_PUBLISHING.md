# TubePulse — Microsoft Edge & Firefox Publishing Guide

All browser builds and zip packages are generated automatically via `npm run package`:
- **Chrome**: `release/tubepulse-v1.0.0.zip` (`dist/`)
- **Microsoft Edge**: `release/tubepulse-edge-v1.0.0.zip` (`dist-edge/`)
- **Mozilla Firefox**: `release/tubepulse-firefox-v1.0.0.zip` (`dist-firefox/`)
- **Firefox AMO Reviewer Source Archive**: `release/tubepulse-firefox-source-v1.0.0.zip`

---

## 1. Microsoft Edge Add-ons (`https://partner.microsoft.com/en-us/dashboard/microsoftedge/overview`)

1. Sign in with your Microsoft Partner Center account (free developer registration).
2. Click **Create new extension** and upload `release/tubepulse-edge-v1.0.0.zip`.
3. Under **Properties**:
   - Category: `Productivity`
   - Privacy policy URL: `https://dzienko.dev/tubepulse-privacy.html`
   - Website URL: `https://dzienko.dev/tubepulse.html`
4. Under **Store listings**:
   - Copy descriptions from `store-assets/STORE_LISTING.md`.
   - Upload `store-assets/icon-128.png`, `store-assets/screenshot-1-dashboard.png`, `screenshot-2-overlay.png`, `screenshot-3-wrapped.png`, and `promo-small-440x280.png` (Edge accepts the same 1280×800 PNGs and 440×280 tile).
5. **Notes for certification**:
   - State: *"TubePulse runs 100% locally using chrome.storage.local and chrome.sidePanel. Optional Return YouTube Dislike estimates query only the active videoId via https://returnyoutubedislikeapi.com/votes and can be disabled in Settings. No login or API key is required."*

### Load Unpacked in Edge (Local Test)
1. Open `edge://extensions/` and turn on **Developer mode**.
2. Click **Load unpacked** and select `dist-edge/`.

---

## 2. Mozilla Firefox Add-ons — AMO (`https://addons.mozilla.org/developers/`)

`public/manifest.firefox.json` includes Firefox MV3 adaptations:
- `sidebar_action` (replaces Chrome's `side_panel`) + companion popup fallback when triggered from YouTube page overlay
- `background.scripts` ESM array (replaces `service_worker`)
- `browser_specific_settings.gecko.id`: `tubepulse@dzienko.dev`
- `browser_specific_settings.gecko.strict_min_version`: `140.0`
- `browser_specific_settings.gecko.data_collection_permissions.required`: `["none"]`

### Upload Steps on AMO
1. Sign in at `https://addons.mozilla.org/developers/` and click **Submit a New Add-on**.
2. Choose **On this site** (listed on AMO) and upload **`release/tubepulse-firefox-v1.0.0.zip`**.
3. Because TubePulse bundles TypeScript/React with Vite, AMO asks *"Does your add-on require source code submission?"* -> select **Yes** and upload **`release/tubepulse-firefox-source-v1.0.0.zip`**.
4. Paste these **Build Instructions for AMO Reviewers** verbatim:
   ```text
   Environment: Node.js 22+ and npm 10+.
   Commands:
     npm ci
     npm run build:firefox
   Output directory to compare against submitted XPI/ZIP:
     dist-firefox/
   ```
5. Complete listing details using `store-assets/STORE_LISTING.md`, `https://dzienko.dev/tubepulse.html`, `https://dzienko.dev/tubepulse-privacy.html`, and screenshots from `store-assets/`.

### Load Temporarily in Firefox (Local Test)
1. Open `about:debugging#/runtime/this-firefox`.
2. Click **Load Temporary Add-on...** and select `dist-firefox/manifest.json`.
