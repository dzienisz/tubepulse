# TubePulse — YouTube Watch Time, Live Telemetry & Wrapped Stats

[![Chrome Web Store](https://img.shields.io/badge/Chrome%20Web%20Store-Install%20TubePulse-ff2e54?style=for-the-badge&logo=googlechrome&logoColor=white)](https://chromewebstore.google.com/detail/tubepulse/hmafjlkbcklombchdmciohhcfkpmbeon)
[![Version](https://img.shields.io/badge/version-1.3.0-00e5ff?style=for-the-badge)](https://github.com/dzienisz/tubepulse/releases)
[![Languages](https://img.shields.io/badge/languages-12-10b981?style=for-the-badge)](#12-global-languages)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue?style=for-the-badge)](LICENSE)

A privacy-first, zero-API-key **Manifest V3** browser extension (Chrome, Edge & Firefox) that unifies live on-page YouTube telemetry with personal watch-time analytics, shareable Wrapped PNG cards, and a docked Side Panel companion.

**[Install on Chrome Web Store](https://chromewebstore.google.com/detail/tubepulse/hmafjlkbcklombchdmciohhcfkpmbeon)** · **[Project Page & Demo Video](https://dzienko.dev/tubepulse.html)** · **[Privacy Policy](https://dzienko.dev/tubepulse-privacy.html)**

---

## Screenshots

| Analytics Dashboard | Live YouTube Overlay |
| :---: | :---: |
| ![TubePulse Dashboard](store-assets/screenshot-1-dashboard.png) | ![TubePulse On-Page Overlay](store-assets/screenshot-2-overlay.png) |

| Wrapped PNG Studio & Side Panel | Toolbar Popup & Streak | 12 Global Languages |
| :---: | :---: | :---: |
| ![TubePulse Wrapped Card](store-assets/screenshot-3-wrapped.png) | ![TubePulse Popup](store-assets/screenshot-4-popup.png) | ![TubePulse 12 Languages](store-assets/screenshot-5-sidepanel-i18n.png) |

---

## Features

- **Shadow DOM On-Page Overlay**: Video Health Grade (`S+`–`C`), engagement rate, views/day velocity, optional Return YouTube Dislike approval bar, stream health, clickable tags, HD thumbnail link, live `Finishes at HH:MM` clock, 1-click speed pills (`1x`–`2x`), and personal channel watch history across **YouTube** and **YouTube Music (`music.youtube.com`)**.
- **Popup & Side Panel Companion**: Real-time "Now Watching" telemetry, daily goal ring, active streak, 7-day sparkline, Continue Watching `?t=Xs` resume list, and a modular `Lounge` tab ready for future extension-only video chat rooms.
- **Full Analytics Dashboard**: 16-week watch heatmap, 24-hour chronotype chart, Long-form vs Shorts split, category breakdown, Viewer Persona badge, first-install onboarding & 90-day demo data loader, JSON export/import, and a pure Canvas 2D **Wrapped PNG Studio** (`1080×1350`).
- **Local-First Privacy**: All personal watch history lives inside `chrome.storage.local` — zero accounts, zero API keys, and zero third-party tracking servers. An optional anonymous Google Form opens after uninstall; no viewing data or identifiers are included with the link.

## 12 Global Languages

Auto-detects browser locale with instant manual switching and native WebExtension `_locales/` store indexing in:
**English (`en`), Polski (`pl`), Español (`es`), Português Brasil (`pt_BR`), Deutsch (`de`), Français (`fr`), Italiano (`it`), 日本語 (`ja`), 한국어 (`ko`), 简体中文 (`zh_CN`), हिन्दी (`hi`), Bahasa Indonesia (`id`).**

## Scripts

```bash
npm install
npm run typecheck    # TypeScript strict check
npm test             # Vitest unit tests (analytics + 12-language i18n)
npm run build        # Build unpacked Chrome extension into dist/
npm run build:edge   # Build unpacked Edge extension into dist-edge/
npm run build:firefox # Build unpacked Firefox MV3 extension into dist-firefox/
npm run package      # Build all targets & create Chrome/Edge/Firefox zips in release/
npm run social-kit   # Generate social media graphics, PDF carousel & 9:16 Reel
```

## Load Unpacked Locally

- **Chrome**: `chrome://extensions/` -> Developer mode -> Load unpacked -> `dist/`
- **Microsoft Edge**: `edge://extensions/` -> Developer mode -> Load unpacked -> `dist-edge/`
- **Mozilla Firefox**: `about:debugging#/runtime/this-firefox` -> Load Temporary Add-on -> `dist-firefox/manifest.json`

## Release & Promotion Assets

- `release/` — `tubepulse-v1.3.0.zip` (Chrome), `tubepulse-edge-v1.3.0.zip` (Edge), `tubepulse-firefox-v1.3.0.zip` (Firefox), and `tubepulse-firefox-source-v1.3.0.zip` (AMO source review archive)
- `store-assets/` — 5 store screenshots (`1280×800`), `icon-128`, `440×280` & `1400×560` promo tiles, `STORE_LISTING.md`, `STORE_LISTING_I18N.md`, `EDGE_AND_FIREFOX_PUBLISHING.md`, `PRIVACY_POLICY.md`
- `social-kit/` & `all-promos/` — `1200×675` hero, `1080×1080` square card, 4-slide LinkedIn PDF carousel, `1080×1920` 9:16 Reel, `1920×1080` 15s promo video, `POSTS.md`, and `DEVTO_ARTICLE.md`

## Automated Store Publishing (CI/CD)

Pushing a tag (`vX.Y.Z`) or dispatching `.github/workflows/release.yml` automatically tests, builds Chrome/Edge/Firefox packages, attaches zips to the GitHub Release, and submits updates to **Chrome Web Store**, **Firefox Add-ons (AMO)**, and **Microsoft Edge Add-ons** (see `store-secrets.tpl`).
