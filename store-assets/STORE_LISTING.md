# TubePulse — Chrome Web Store Listing Kit

Gotowe teksty i odpowiedzi do formularza w **Chrome Web Store Developer Dashboard** (`https://chrome.google.com/webstore/devconsole`).

---

## 1. Store Listing — Podstawowe pola

- **Item name:** `TubePulse — YouTube Stats & Insights`
- **Short summary (max 132 chars — 127 chars):**
  `Live YouTube video telemetry, dislike ratio, playback time-saved tracker, personal watch analytics, Wrapped cards & Side Panel.`
- **Category:** `Productivity`
- **Default Language:** `Polish (pl)` (plus `English (en)` optional localization)

### Detailed Description (Polski — do wklejenia w CWS)

```text
TubePulse zamienia YouTube w kompletne centrum telemetrii wideo i prywatnych statystyk oglądania — w 100% lokalnie w Twojej przeglądarce, bez kluczy API i bez zewnętrznych serwerów śledzących.

🔥 NAKŁADKA NA ŻYWO NA YOUTUBE (Shadow DOM)
• Ocena kondycji filmu (S+ do C) na podstawie zaangażowania i aprobaty widzów
• Szacowana liczba łapek w dół i pasek aprobaty (Return YouTube Dislike API, opcjonalne w ustawieniach)
• Dokładna godzina zakończenia filmu („Koniec o HH:MM”) wyliczana na żywo z uwzględnieniem prędkości odtwarzania
• Licznik zaoszczędzonego czasu przy przyspieszeniu (1.25x, 1.5x, 1.75x, 2x) + szybkie przyciski prędkości
• Dynamika wyświetleń (wyśw./dzień), jakość strumienia (rozdzielczość + zgubione klatki), klikalne tagi do kopiowania i link do miniatury HD
• Osobista historia dla kanału i filmu („Ten kanał: Xh Ym · Ten film: N-ty raz”)

📊 PEŁNY DASHBOARD ANALITYCZNY
• Dzienny cel oglądania, seria dni (Streak) i automatyczna persona widza (np. Turbo Speedrunner, Nocny Marek, Surfer Shortsów)
• 16-tygodniowa mapa aktywności (heatmapa) oraz chronotyp 24h
• Oddzielne śledzenie YouTube Shorts i długich filmów + podział na kategorie
• Sekcja „Oglądaj dalej” z bezpośrednim wznowieniem od ostatniej sekundy
• Generator karty TubePulse Wrapped (eksport PNG 1080×1350 i podsumowanie tekstowe)
• Eksport i import kopii zapasowej JSON

🧩 PANEL BOCZNY CHROME (SIDE PANEL)
• Podgląd telemetrii na żywo i statystyk dnia obok oglądanego wideo
• Modułowa architektura przygotowana pod przyszły prywatny czat społecznościowy TubePulse Lounge
```

### Detailed Description (English — paste into CWS English listing)

```text
TubePulse transforms YouTube into a live video telemetry cockpit and personal watch-time analytics suite — running 100% locally in your browser with zero API keys and zero tracking servers.

🔥 LIVE ON-PAGE YOUTUBE OVERLAY (Shadow DOM)
• Instant Video Health Grade (S+ to C) from engagement and viewer approval
• Estimated dislike count & approval ratio bar via Return YouTube Dislike API (optional in settings)
• Live finish-time clock ("Finishes at HH:MM") calculated dynamically from remaining duration & playback speed
• Real-time time-saved counter & 1-click speed pills (1x, 1.25x, 1.5x, 1.75x, 2x)
• Views/day velocity, stream health (resolution & dropped frames), clickable video tags, and 1-click HD thumbnail link
• Personal watch history right on the page ("This channel: Xh Ym · Watch #N")

📊 FULL ANALYTICS DASHBOARD
• Daily watch goal ring, active streaks, and automatic Viewer Persona badge
• 16-week activity heatmap & 24-hour watching chronotype chart
• Separate tracking for Long-form videos vs YouTube Shorts + category breakdown
• "Continue Watching" cards that resume at your exact last timestamp
• TubePulse Wrapped Card Studio — export crisp 1080×1350 PNG cards locally
• Full JSON backup export & import

🧩 CHROME SIDE PANEL COMPANION
• Docked Live & Today tabs beside YouTube without cluttering the player
• Modular Side Panel architecture ready for future opt-in community features
```

---

## 2. Privacy Practices Tab (Wypełnienie ankiety CWS)

### Single Purpose Description
`TubePulse tracks the user's local YouTube watch time and playback speed while displaying public video telemetry and personal viewing analytics.`

### Permission Justifications

- **`storage`**:
  `Stores the user's personal YouTube watch-time history, channel statistics, and extension preferences strictly locally inside chrome.storage.local.`
- **`sidePanel`**:
  `Opens the TubePulse companion panel in Chrome's Side Panel to display live video telemetry and daily watch-time summaries alongside YouTube.`
- **Host permission `https://returnyoutubedislikeapi.com/*`**:
  `Optional background request by the service worker to fetch public crowd-sourced dislike estimates for the active YouTube video ID when enabled in user settings.`
- **Content scripts on `https://www.youtube.com/*`**:
  `Reads active HTML5 video playback state (playing/paused/playbackRate/currentTime) and public on-page video metadata to log local watch stats and render the collapsible Shadow DOM overlay.`

### Data Usage Questionnaire Answers
- **Are you using remote code?** -> **No, I am not using remote code.** (All JS/CSS/React bundles are packaged locally inside the extension.)
- **What user data do you plan to collect from users now or in the future?**
  - Check **Website content** / **User activity** ONLY if CWS considers local watch history? **Important CWS rule:** Data that never leaves the user's device (stored only in `chrome.storage.local`) is NOT "collected" by the developer, EXCEPT the `videoId` sent to `returnyoutubedislikeapi.com` when the dislike feature is enabled. Declare clearly in the Privacy Policy and CWS form:
    - Do you sell user data to third parties? **No**
    - Do you use or transfer user data for purposes unrelated to the item's single purpose? **No**
    - Do you use or transfer user data to determine creditworthiness or for lending purposes? **No**
- **Optional uninstall survey**: After uninstall, the browser opens a Google Form for voluntary feedback. Responses are anonymous and covered by Google's Privacy Policy; the link includes no video IDs, watch history, or identifiers.
