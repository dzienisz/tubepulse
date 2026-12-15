# Privacy Policy — TubePulse

**Last updated:** December 15, 2026

TubePulse ("the Extension") is a privacy-first browser extension designed to provide YouTube video telemetry and personal watch-time analytics.

## 1. Local-First Data Storage
All personal viewing analytics—including watched video titles, video IDs, channel names, watch duration, playback speeds, daily goals, and user preferences—are stored **strictly locally** on your device using Chrome's `chrome.storage.local` API.

TubePulse does **not** operate any backend analytics server, does **not** require account registration, and does **not** upload your viewing history to the developer or any third party.

## 2. Optional Third-Party Request (Return YouTube Dislike API)
When **"Fetch dislike estimates (Return YouTube Dislike)"** is enabled in TubePulse Settings (enabled by default), the extension's background service worker sends an HTTPS `GET` request containing **only the active YouTube `videoId`** to:

`https://returnyoutubedislikeapi.com/votes?videoId=<id>`

No cookies, user identifiers, watch history, or personal data are included in this request. You can disable this integration at any time in TubePulse Settings.

## 3. Uninstall Survey
When TubePulse is uninstalled, your browser opens an optional Google Form. Answers are anonymous and covered by Google's [Privacy Policy](https://policies.google.com/privacy). The link includes no data or identifiers, such as video IDs or watch history.

## 4. Permissions Used
- **`storage`**: Saves your personal statistics and preferences locally on your device.
- **`sidePanel`**: Displays the optional live telemetry companion panel in Chrome's Side Panel.
- **`https://www.youtube.com/*` & `https://music.youtube.com/*` (Content Scripts)**: Reads active playback state and public video/track metadata on YouTube and YouTube Music pages to calculate watch statistics and render the on-page overlay.
- **`https://returnyoutubedislikeapi.com/*` (Host Permission)**: Fetches public crowd-sourced dislike statistics for the currently viewed video when enabled.

## 5. Data Control & Deletion
You have complete control over your data inside the TubePulse Dashboard under **Settings -> Data Management**:
- **Export JSON**: Download a full copy of your local statistics at any time.
- **Import JSON**: Restore a previous local backup.
- **Reset All Data**: Permanently erase all locally stored watch history and channel statistics immediately.

Uninstalling the extension from Chrome also deletes all `chrome.storage.local` data associated with TubePulse.

## 6. Contact
For privacy questions or support, please contact the developer via the support link on the Chrome Web Store listing page.
