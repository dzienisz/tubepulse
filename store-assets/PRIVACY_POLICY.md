# Privacy Policy — TubePulse

**Last updated:** December 18, 2026

TubePulse ("the Extension") is a privacy-first browser extension designed to provide calm, personal YouTube and YouTube Music watch-time analytics.

## 1. 100% Local Data Storage (Zero External Requests)
All personal viewing analytics—including daily watch time, channel totals, optional individual video history, daily limits, and user preferences—are stored **strictly locally** on your device using your browser's `chrome.storage.local` API.

TubePulse does **not** operate any backend analytics server, does **not** require account registration, does **not** make external API requests, and does **not** sell or transmit your viewing history to the developer or any third party.

## 2. Uninstall Survey
When TubePulse is uninstalled, your browser opens an optional Google Form. Answers are anonymous and covered by Google's [Privacy Policy](https://policies.google.com/privacy). The link includes no data or identifiers, such as video IDs or watch history.

## 3. Permissions Used
- **`storage`**: Saves your personal statistics and preferences locally on your device.
- **`sidePanel`** (Chrome / Edge): Displays the optional companion panel in the browser's Side Panel.
- **`https://www.youtube.com/*` & `https://music.youtube.com/*` (Content Scripts)**: Silently reads active playback state and public video/track metadata on YouTube and YouTube Music pages to calculate your local watch-time statistics. No UI overlay is injected onto YouTube pages.

## 4. Data Control & Deletion
You have complete control over your data inside the TubePulse Dashboard under **Settings**:
- **Pause tracking** with one click at any time.
- **Disable individual video history** so only daily and channel totals are stored (zero video titles).
- **Clear Today**, **Clear Video Titles Only**, or **Reset All Data** permanently at any time.
- **Export / Import JSON** backups locally.

Uninstalling the extension also deletes all `chrome.storage.local` data associated with TubePulse.

## 5. Contact
For privacy questions or support, please contact the developer via the support link on the store listing page or GitHub (`https://github.com/dzienisz/tubepulse`).
