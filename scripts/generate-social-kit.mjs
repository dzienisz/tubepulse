import { execFileSync } from 'node:child_process';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const rootDir = resolve(import.meta.dirname, '..');
const kitDir = resolve(rootDir, 'social-kit');
const tmpDir = '/tmp/tubepulse-social-tmp';
const promoVideo = resolve(rootDir, 'store-assets/tubepulse-promo.mp4');

mkdirSync(kitDir, { recursive: true });
rmSync(tmpDir, { recursive: true, force: true });
mkdirSync(tmpDir, { recursive: true });

function renderSvgToPng24(svgContent, width, height, outPngPath, baseName) {
  const svgPath = resolve(tmpDir, `${baseName}.svg`);
  const rawPng = resolve(tmpDir, `${baseName}.raw.png`);
  writeFileSync(svgPath, svgContent, 'utf8');
  execFileSync('/opt/homebrew/bin/rsvg-convert', [
    '-w',
    String(width),
    '-h',
    String(height),
    svgPath,
    '-o',
    rawPng
  ]);
  execFileSync('/opt/homebrew/bin/magick', [
    rawPng,
    '-background',
    '#090a0f',
    '-alpha',
    'remove',
    '-alpha',
    'off',
    `PNG24:${outPngPath}`
  ]);
  rmSync(svgPath, { force: true });
  rmSync(rawPng, { force: true });
}

// 1. Landscape Hero Card (1200x675) for X / LinkedIn
const heroSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="675" viewBox="0 0 1200 675">
  <defs>
    <linearGradient id="accentGrad" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#ff2e54"/>
      <stop offset="100%" stop-color="#00e5ff"/>
    </linearGradient>
    <radialGradient id="g1" cx="0.18" cy="0.2" r="0.6">
      <stop offset="0%" stop-color="#ff2e54" stop-opacity="0.24"/>
      <stop offset="100%" stop-color="#090a0f" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="g2" cx="0.85" cy="0.82" r="0.6">
      <stop offset="0%" stop-color="#00e5ff" stop-opacity="0.2"/>
      <stop offset="100%" stop-color="#090a0f" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="1200" height="675" fill="#090a0f"/>
  <rect width="1200" height="675" fill="url(#g1)"/>
  <rect width="1200" height="675" fill="url(#g2)"/>

  <!-- Left column -->
  <rect x="64" y="62" width="58" height="58" rx="16" fill="#121623" stroke="url(#accentGrad)" stroke-width="2.5"/>
  <path d="M74 92 H82 L87 77 L93 107 L99 73 L105 97 L109 87 H114" stroke="url(#accentGrad)" stroke-width="3.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
  <text x="138" y="88" fill="#f3f5fc" font-family="Inter, Arial, sans-serif" font-size="28" font-weight="900">TubePulse</text>
  <text x="138" y="114" fill="#00e5ff" font-family="Inter, Arial, sans-serif" font-size="14" font-weight="700">CHROME EXTENSION · MANIFEST V3</text>

  <text x="64" y="218" fill="#f3f5fc" font-family="Inter, Arial, sans-serif" font-size="50" font-weight="900">Your YouTube stats,</text>
  <text x="64" y="278" fill="#f3f5fc" font-family="Inter, Arial, sans-serif" font-size="50" font-weight="900">finally in one place.</text>
  <text x="64" y="330" fill="#94a3b8" font-family="Inter, Arial, sans-serif" font-size="21" font-weight="500">Live video telemetry, dislike ratio, playback time saved</text>
  <text x="64" y="360" fill="#94a3b8" font-family="Inter, Arial, sans-serif" font-size="21" font-weight="500">and personal Wrapped cards — 100% local, zero API keys.</text>

  <!-- Feature Pills -->
  <rect x="64" y="408" width="144" height="38" rx="19" fill="#161a28" stroke="#2d344d"/>
  <text x="136" y="432" text-anchor="middle" fill="#f3f5fc" font-family="Inter, Arial, sans-serif" font-size="14.5" font-weight="700">Dislike Ratio</text>

  <rect x="220" y="408" width="142" height="38" rx="19" fill="#161a28" stroke="#2d344d"/>
  <text x="291" y="432" text-anchor="middle" fill="#00e5ff" font-family="Inter, Arial, sans-serif" font-size="14.5" font-weight="700">Time Saved</text>

  <rect x="374" y="408" width="174" height="38" rx="19" fill="#161a28" stroke="#2d344d"/>
  <text x="461" y="432" text-anchor="middle" fill="#ff5a78" font-family="Inter, Arial, sans-serif" font-size="14.5" font-weight="700">16-Week Heatmap</text>

  <rect x="64" y="460" width="166" height="38" rx="19" fill="#161a28" stroke="#2d344d"/>
  <text x="147" y="484" text-anchor="middle" fill="#f3f5fc" font-family="Inter, Arial, sans-serif" font-size="14.5" font-weight="700">Wrapped PNG</text>

  <rect x="242" y="460" width="176" height="38" rx="19" fill="#161a28" stroke="#2d344d"/>
  <text x="330" y="484" text-anchor="middle" fill="#34d399" font-family="Inter, Arial, sans-serif" font-size="14.5" font-weight="700">Zero API Keys</text>

  <text x="64" y="610" fill="#646c88" font-family="Inter, Arial, sans-serif" font-size="17" font-weight="700">Free Chrome Extension  ·  dzienko.dev/tubepulse.html</text>

  <!-- Right Telemetry Card -->
  <rect x="688" y="68" width="448" height="538" rx="24" fill="#0e111b" stroke="url(#accentGrad)" stroke-width="2"/>
  <circle cx="726" cy="112" r="8" fill="#ff2e54"/>
  <text x="744" y="119" fill="#f3f5fc" font-family="Inter, Arial, sans-serif" font-size="21" font-weight="800">TubePulse Live</text>
  <rect x="996" y="96" width="108" height="30" rx="15" fill="#103628" stroke="#22c55e" stroke-opacity="0.5"/>
  <text x="1050" y="116" text-anchor="middle" fill="#34d399" font-family="Inter, Arial, sans-serif" font-size="15" font-weight="800">S+ · 94</text>

  <rect x="720" y="150" width="384" height="74" rx="14" fill="#1a1423" stroke="#39263a"/>
  <text x="740" y="180" fill="#949cb8" font-family="Inter, Arial, sans-serif" font-size="15">Finishes at: <tspan fill="#ffffff" font-weight="800">23:55</tspan>   Saved: <tspan fill="#00e5ff" font-weight="800">+5m 14s</tspan></text>
  <rect x="740" y="192" width="52" height="22" rx="6" fill="#12141e"/>
  <text x="766" y="207" text-anchor="middle" fill="#949cb8" font-family="Inter, Arial, sans-serif" font-size="12" font-weight="700">1x</text>
  <rect x="800" y="192" width="60" height="22" rx="6" fill="#ff2e54"/>
  <text x="830" y="207" text-anchor="middle" fill="#ffffff" font-family="Inter, Arial, sans-serif" font-size="12" font-weight="800">1.5x</text>
  <rect x="868" y="192" width="52" height="22" rx="6" fill="#12141e"/>
  <text x="894" y="207" text-anchor="middle" fill="#949cb8" font-family="Inter, Arial, sans-serif" font-size="12" font-weight="700">2x</text>

  <rect x="720" y="242" width="184" height="106" rx="14" fill="#161a28" stroke="#262c40"/>
  <text x="738" y="270" fill="#8e96b3" font-family="Inter, Arial, sans-serif" font-size="13.5">Approval (RYD)</text>
  <text x="738" y="310" fill="#f3f5fc" font-family="Inter, Arial, sans-serif" font-size="30" font-weight="800">98.7%</text>
  <rect x="738" y="324" width="148" height="6" rx="3" fill="#22c55e"/>

  <rect x="920" y="242" width="184" height="106" rx="14" fill="#161a28" stroke="#262c40"/>
  <text x="938" y="270" fill="#8e96b3" font-family="Inter, Arial, sans-serif" font-size="13.5">Velocity</text>
  <text x="938" y="310" fill="#00e5ff" font-family="Inter, Arial, sans-serif" font-size="28" font-weight="800">168K / d</text>
  <text x="938" y="334" fill="#8e96b3" font-family="Inter, Arial, sans-serif" font-size="12.5">7.42% engagement</text>

  <rect x="720" y="366" width="384" height="122" rx="14" fill="#121521" stroke="#262c40"/>
  <text x="740" y="396" fill="#8e96b3" font-family="Inter, Arial, sans-serif" font-size="13.5" font-weight="700">PERSONAL ANALYTICS</text>
  <text x="740" y="432" fill="#f3f5fc" font-family="Inter, Arial, sans-serif" font-size="24" font-weight="800">48h 22m watched  ·  19d streak</text>
  <text x="740" y="464" fill="#00e5ff" font-family="Inter, Arial, sans-serif" font-size="16" font-weight="700">+19h 23m saved at 1.40x avg speed</text>

  <rect x="720" y="508" width="384" height="62" rx="14" fill="url(#accentGrad)"/>
  <text x="912" y="546" text-anchor="middle" fill="#ffffff" font-family="Inter, Arial, sans-serif" font-size="19" font-weight="800">Export Wrapped PNG · Side Panel</text>
</svg>`;

// 2. Square Announcement Card (1080x1080)
const squareSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1080" viewBox="0 0 1080 1080">
  <defs>
    <linearGradient id="accentGrad" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#ff2e54"/>
      <stop offset="100%" stop-color="#00e5ff"/>
    </linearGradient>
    <radialGradient id="g1" cx="0.2" cy="0.2" r="0.65">
      <stop offset="0%" stop-color="#ff2e54" stop-opacity="0.25"/>
      <stop offset="100%" stop-color="#090a0f" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="g2" cx="0.82" cy="0.82" r="0.65">
      <stop offset="0%" stop-color="#00e5ff" stop-opacity="0.22"/>
      <stop offset="100%" stop-color="#090a0f" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="1080" height="1080" fill="#090a0f"/>
  <rect width="1080" height="1080" fill="url(#g1)"/>
  <rect width="1080" height="1080" fill="url(#g2)"/>

  <rect x="470" y="88" width="140" height="140" rx="34" fill="#121623" stroke="url(#accentGrad)" stroke-width="4"/>
  <path d="M493 160 H515 L527 125 L541 192 L555 116 L569 170 L580 148 H594" stroke="url(#accentGrad)" stroke-width="7.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>

  <text x="540" y="304" text-anchor="middle" fill="#f3f5fc" font-family="Inter, Arial, sans-serif" font-size="70" font-weight="900">TubePulse</text>
  <text x="540" y="356" text-anchor="middle" fill="#94a3b8" font-family="Inter, Arial, sans-serif" font-size="26" font-weight="600">YouTube Telemetry &amp; Watch Analytics</text>

  <!-- 2x2 Metric Tiles -->
  <rect x="110" y="420" width="414" height="214" rx="24" fill="#10131d" stroke="#282f45" stroke-width="1.5"/>
  <text x="148" y="470" fill="#8e96b3" font-family="Inter, Arial, sans-serif" font-size="20" font-weight="600">Live Video Health</text>
  <text x="148" y="544" fill="#34d399" font-family="Inter, Arial, sans-serif" font-size="58" font-weight="900">S+ · 94</text>
  <text x="148" y="592" fill="#94a3b8" font-family="Inter, Arial, sans-serif" font-size="18">Engagement &amp; velocity score</text>

  <rect x="556" y="420" width="414" height="214" rx="24" fill="#10131d" stroke="#282f45" stroke-width="1.5"/>
  <text x="594" y="470" fill="#8e96b3" font-family="Inter, Arial, sans-serif" font-size="20" font-weight="600">RYD Approval Bar</text>
  <text x="594" y="544" fill="#f3f5fc" font-family="Inter, Arial, sans-serif" font-size="58" font-weight="900">98.7%</text>
  <rect x="594" y="576" width="336" height="10" rx="5" fill="#22c55e"/>

  <rect x="110" y="666" width="414" height="214" rx="24" fill="#10131d" stroke="#282f45" stroke-width="1.5"/>
  <text x="148" y="716" fill="#8e96b3" font-family="Inter, Arial, sans-serif" font-size="20" font-weight="600">Time Saved (Speed)</text>
  <text x="148" y="790" fill="#00e5ff" font-family="Inter, Arial, sans-serif" font-size="56" font-weight="900">+19h 23m</text>
  <text x="148" y="838" fill="#94a3b8" font-family="Inter, Arial, sans-serif" font-size="18">Live "Finishes at HH:MM" clock</text>

  <rect x="556" y="666" width="414" height="214" rx="24" fill="#10131d" stroke="#282f45" stroke-width="1.5"/>
  <text x="594" y="716" fill="#8e96b3" font-family="Inter, Arial, sans-serif" font-size="20" font-weight="600">Wrapped Card Studio</text>
  <text x="594" y="790" fill="#ff5a78" font-family="Inter, Arial, sans-serif" font-size="48" font-weight="900">1080×1350</text>
  <text x="594" y="838" fill="#94a3b8" font-family="Inter, Arial, sans-serif" font-size="18">1-click PNG export · 100% local</text>

  <text x="540" y="968" text-anchor="middle" fill="#f3f5fc" font-family="Inter, Arial, sans-serif" font-size="24" font-weight="700">100% Local  ·  Chrome MV3  ·  dzienko.dev/tubepulse.html</text>
</svg>`;

// 3. 4-Slide Carousel (1080x1350 each)
function buildCarouselShell(slideNum, kicker, title1, title2, bodyHtml) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1350" viewBox="0 0 1080 1350">
  <defs>
    <linearGradient id="accentGrad" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#ff2e54"/>
      <stop offset="100%" stop-color="#00e5ff"/>
    </linearGradient>
    <radialGradient id="g1" cx="0.15" cy="0.15" r="0.65">
      <stop offset="0%" stop-color="#ff2e54" stop-opacity="0.22"/>
      <stop offset="100%" stop-color="#090a0f" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="g2" cx="0.85" cy="0.85" r="0.65">
      <stop offset="0%" stop-color="#00e5ff" stop-opacity="0.18"/>
      <stop offset="100%" stop-color="#090a0f" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="1080" height="1350" fill="#090a0f"/>
  <rect width="1080" height="1350" fill="url(#g1)"/>
  <rect width="1080" height="1350" fill="url(#g2)"/>

  <!-- Top Bar -->
  <rect x="76" y="68" width="44" height="44" rx="12" fill="#121623" stroke="url(#accentGrad)" stroke-width="2.2"/>
  <path d="M84 91 H90 L93 80 L98 102 L103 78 L107 95 L110 88 H113" stroke="url(#accentGrad)" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
  <text x="134" y="98" fill="#f3f5fc" font-family="Inter, Arial, sans-serif" font-size="24" font-weight="800">TubePulse</text>
  <rect x="894" y="72" width="110" height="36" rx="18" fill="#161a28" stroke="#2c334a"/>
  <text x="949" y="96" text-anchor="middle" fill="#00e5ff" font-family="Inter, Arial, sans-serif" font-size="16" font-weight="800">0${slideNum} / 04</text>

  <!-- Title -->
  <text x="76" y="184" fill="#00e5ff" font-family="Inter, Arial, sans-serif" font-size="19" font-weight="800" letter-spacing="2">${kicker}</text>
  <text x="76" y="250" fill="#f3f5fc" font-family="Inter, Arial, sans-serif" font-size="54" font-weight="900">${title1}</text>
  ${title2 ? `<text x="76" y="314" fill="#f3f5fc" font-family="Inter, Arial, sans-serif" font-size="54" font-weight="900">${title2}</text>` : ''}

  ${bodyHtml}

  <!-- Footer -->
  <text x="76" y="1282" fill="#646c88" font-family="Inter, Arial, sans-serif" font-size="20" font-weight="600">dzienko.dev/tubepulse.html</text>
  <text x="1004" y="1282" text-anchor="end" fill="#8e96b3" font-family="Inter, Arial, sans-serif" font-size="20" font-weight="700">${slideNum < 4 ? 'Swipe →' : 'Free for Chrome'}</text>
</svg>`;
}

const slide1Svg = buildCarouselShell(
  1,
  'THE PROBLEM',
  'Why install 5 YouTube',
  'extensions when 1 does it all?',
  `
  <rect x="76" y="382" width="928" height="230" rx="26" fill="#10131d" stroke="#252b40"/>
  <text x="116" y="438" fill="#ff5a78" font-family="Inter, Arial, sans-serif" font-size="22" font-weight="800">BEFORE: FRAGMENTED STACK</text>
  <text x="116" y="488" fill="#94a3b8" font-family="Inter, Arial, sans-serif" font-size="25">• One extension for dislikes</text>
  <text x="116" y="528" fill="#94a3b8" font-family="Inter, Arial, sans-serif" font-size="25">• Another for playback speed &amp; finish time</text>
  <text x="116" y="568" fill="#94a3b8" font-family="Inter, Arial, sans-serif" font-size="25">• A third for watch history &amp; Wrapped stats</text>

  <rect x="76" y="652" width="928" height="530" rx="28" fill="#111524" stroke="url(#accentGrad)" stroke-width="2.5"/>
  <text x="116" y="716" fill="#00e5ff" font-family="Inter, Arial, sans-serif" font-size="22" font-weight="800">NOW: TUBEPULSE (100% LOCAL · MANIFEST V3)</text>
  <text x="116" y="782" fill="#f3f5fc" font-family="Inter, Arial, sans-serif" font-size="32" font-weight="800">✓ Live Video Health &amp; RYD Dislike Bar</text>
  <text x="116" y="848" fill="#f3f5fc" font-family="Inter, Arial, sans-serif" font-size="32" font-weight="800">✓ Exact Finish Clock &amp; Time-Saved Counter</text>
  <text x="116" y="914" fill="#f3f5fc" font-family="Inter, Arial, sans-serif" font-size="32" font-weight="800">✓ 16-Week Heatmap &amp; 24h Chronotype</text>
  <text x="116" y="980" fill="#f3f5fc" font-family="Inter, Arial, sans-serif" font-size="32" font-weight="800">✓ 1-Click Wrapped PNG Export Studio</text>
  <text x="116" y="1046" fill="#f3f5fc" font-family="Inter, Arial, sans-serif" font-size="32" font-weight="800">✓ Docked Chrome Side Panel Companion</text>
  <text x="116" y="1124" fill="#8e96b3" font-family="Inter, Arial, sans-serif" font-size="22">Zero API keys. Zero tracking servers.</text>
`
);

const slide2Svg = buildCarouselShell(
  2,
  'ON-PAGE SHADOW DOM OVERLAY',
  'Live Telemetry Inside',
  'Every YouTube Video',
  `
  <rect x="76" y="382" width="928" height="790" rx="28" fill="#0d0f17" stroke="url(#accentGrad)" stroke-width="2.2"/>
  <circle cx="130" cy="444" r="10" fill="#ff2e54"/>
  <text x="156" y="453" fill="#f3f5fc" font-family="Inter, Arial, sans-serif" font-size="28" font-weight="800">TubePulse</text>
  <rect x="330" y="422" width="136" height="40" rx="20" fill="#103628" stroke="#22c55e" stroke-opacity="0.5"/>
  <text x="398" y="449" text-anchor="middle" fill="#34d399" font-family="Inter, Arial, sans-serif" font-size="20" font-weight="800">S+ · 94</text>

  <rect x="116" y="494" width="848" height="122" rx="18" fill="#1a1524" stroke="#3a283b"/>
  <text x="148" y="542" fill="#949cb8" font-family="Inter, Arial, sans-serif" font-size="24">Finishes at: <tspan fill="#ffffff" font-weight="800">23:55</tspan>     Saved here: <tspan fill="#00e5ff" font-weight="800">+5m 14s</tspan></text>
  <rect x="148" y="564" width="80" height="36" rx="9" fill="#12141e"/><text x="188" y="588" text-anchor="middle" fill="#949cb8" font-family="Inter, Arial, sans-serif" font-size="18" font-weight="700">1x</text>
  <rect x="242" y="564" width="92" height="36" rx="9" fill="#12141e"/><text x="288" y="588" text-anchor="middle" fill="#949cb8" font-family="Inter, Arial, sans-serif" font-size="18" font-weight="700">1.25x</text>
  <rect x="348" y="564" width="88" height="36" rx="9" fill="#ff2e54"/><text x="392" y="588" text-anchor="middle" fill="#ffffff" font-family="Inter, Arial, sans-serif" font-size="18" font-weight="800">1.5x</text>
  <rect x="450" y="564" width="92" height="36" rx="9" fill="#12141e"/><text x="496" y="588" text-anchor="middle" fill="#949cb8" font-family="Inter, Arial, sans-serif" font-size="18" font-weight="700">1.75x</text>
  <rect x="556" y="564" width="80" height="36" rx="9" fill="#12141e"/><text x="596" y="588" text-anchor="middle" fill="#949cb8" font-family="Inter, Arial, sans-serif" font-size="18" font-weight="700">2x</text>

  <rect x="116" y="642" width="408" height="170" rx="20" fill="#171b28" stroke="#282f45"/>
  <text x="146" y="688" fill="#8e96b3" font-family="Inter, Arial, sans-serif" font-size="20">Engagement Rate</text>
  <text x="146" y="752" fill="#f3f5fc" font-family="Inter, Arial, sans-serif" font-size="46" font-weight="900">7.42%</text>
  <text x="146" y="790" fill="#949cb8" font-family="Inter, Arial, sans-serif" font-size="18">59.2K likes · 3.3K comments</text>

  <rect x="556" y="642" width="408" height="170" rx="20" fill="#171b28" stroke="#282f45"/>
  <text x="586" y="688" fill="#8e96b3" font-family="Inter, Arial, sans-serif" font-size="20">Approval (RYD API)</text>
  <text x="586" y="752" fill="#f3f5fc" font-family="Inter, Arial, sans-serif" font-size="46" font-weight="900">98.7%</text>
  <rect x="586" y="776" width="340" height="10" rx="5" fill="#22c55e"/>

  <rect x="116" y="838" width="408" height="170" rx="20" fill="#171b28" stroke="#282f45"/>
  <text x="146" y="884" fill="#8e96b3" font-family="Inter, Arial, sans-serif" font-size="20">Views Velocity</text>
  <text x="146" y="948" fill="#f3f5fc" font-family="Inter, Arial, sans-serif" font-size="44" font-weight="900">168K / day</text>
  <text x="146" y="986" fill="#949cb8" font-family="Inter, Arial, sans-serif" font-size="18">842.2K total views</text>

  <rect x="556" y="838" width="408" height="170" rx="20" fill="#171b28" stroke="#282f45"/>
  <text x="586" y="884" fill="#8e96b3" font-family="Inter, Arial, sans-serif" font-size="20">Stream Health</text>
  <text x="586" y="948" fill="#00e5ff" font-family="Inter, Arial, sans-serif" font-size="44" font-weight="900">1080p60</text>
  <text x="586" y="986" fill="#949cb8" font-family="Inter, Arial, sans-serif" font-size="18">0 dropped frames</text>

  <rect x="116" y="1036" width="848" height="96" rx="18" fill="#121521" stroke="#252a3c"/>
  <text x="148" y="1093" fill="#949cb8" font-family="Inter, Arial, sans-serif" font-size="23">Personal history: <tspan fill="#ffffff" font-weight="800">6h 18m on this channel (14 videos)</tspan></text>
`
);

// Slide 3 heatmap & chronotype
const s3Heat = [];
const hp = ['#171a26', '#4c1627', '#8b1f3b', '#cc2749', '#ff2e54'];
for (let w = 0; w < 16; w++) {
  for (let d = 0; d < 7; d++) {
    const lv = (w * 3 + d * 5 + (w > 10 ? 2 : 0)) % 5;
    s3Heat.push(`<rect x="${118 + w * 51}" y="${456 + d * 42}" width="38" height="30" rx="6" fill="${hp[lv]}"/>`);
  }
}

const slide3Svg = buildCarouselShell(
  3,
  'PERSONAL ANALYTICS DASHBOARD',
  'Your Habits, Chronotype',
  '&amp; Wrapped PNG Studio',
  `
  <rect x="76" y="382" width="928" height="400" rx="26" fill="#10131d" stroke="#252b40"/>
  <text x="118" y="430" fill="#f3f5fc" font-family="Inter, Arial, sans-serif" font-size="25" font-weight="800">16-Week Watch Heatmap</text>
  ${s3Heat.join('\n  ')}

  <rect x="76" y="812" width="448" height="190" rx="24" fill="#151321" stroke="#3c2232"/>
  <text x="112" y="858" fill="#ff5a78" font-family="Inter, Arial, sans-serif" font-size="18" font-weight="800">⚡ VIEWER PERSONA</text>
  <text x="112" y="914" fill="#f3f5fc" font-family="Inter, Arial, sans-serif" font-size="34" font-weight="900">Turbo Speedrunner</text>
  <text x="112" y="960" fill="#949cb8" font-family="Inter, Arial, sans-serif" font-size="20">1.40x avg · +19h 23m saved</text>

  <rect x="556" y="812" width="448" height="190" rx="24" fill="#10131d" stroke="#252b40"/>
  <text x="592" y="858" fill="#00e5ff" font-family="Inter, Arial, sans-serif" font-size="18" font-weight="800">LONG-FORM VS SHORTS</text>
  <rect x="592" y="892" width="376" height="18" rx="9" fill="#ff2e54"/>
  <rect x="592" y="892" width="308" height="18" rx="9" fill="#00e5ff"/>
  <text x="592" y="958" fill="#f3f5fc" font-family="Inter, Arial, sans-serif" font-size="23" font-weight="700">82% Long-form · 18% Shorts</text>

  <rect x="76" y="1032" width="928" height="164" rx="24" fill="#10131d" stroke="#252b40"/>
  <text x="116" y="1084" fill="#f3f5fc" font-family="Inter, Arial, sans-serif" font-size="26" font-weight="800">Plus: Continue Watching &amp; 1-Click Wrapped PNG</text>
  <text x="116" y="1134" fill="#949cb8" font-family="Inter, Arial, sans-serif" font-size="22">Resume unfinished videos at ?t=Xs · Export 1080×1350 PNG &amp; JSON backup</text>
`
);

const slide4Svg = buildCarouselShell(
  4,
  'BUILT FOR PRIVACY &amp; WHAT IS NEXT',
  '100% Local. Zero API Keys.',
  'Free for Chrome.',
  `
  <rect x="76" y="392" width="928" height="330" rx="28" fill="#10131d" stroke="#252b40"/>
  <text x="118" y="454" fill="#00e5ff" font-family="Inter, Arial, sans-serif" font-size="24" font-weight="800">PRIVACY BY DESIGN</text>
  <text x="118" y="516" fill="#f3f5fc" font-family="Inter, Arial, sans-serif" font-size="30" font-weight="700">• Watch history stays in chrome.storage.local</text>
  <text x="118" y="572" fill="#f3f5fc" font-family="Inter, Arial, sans-serif" font-size="30" font-weight="700">• No analytics servers or accounts required</text>
  <text x="118" y="628" fill="#f3f5fc" font-family="Inter, Arial, sans-serif" font-size="30" font-weight="700">• Optional RYD dislike check (toggleable)</text>
  <text x="118" y="684" fill="#f3f5fc" font-family="Inter, Arial, sans-serif" font-size="30" font-weight="700">• Full JSON export &amp; instant 1-click reset</text>

  <rect x="76" y="762" width="928" height="236" rx="28" fill="#151422" stroke="#3c263e"/>
  <text x="118" y="822" fill="#ff5a78" font-family="Inter, Arial, sans-serif" font-size="22" font-weight="800">NEXT UP · TUBEPULSE LOUNGE</text>
  <text x="118" y="878" fill="#f3f5fc" font-family="Inter, Arial, sans-serif" font-size="32" font-weight="800">Private Extension-Only Chat in Side Panel</text>
  <text x="118" y="932" fill="#949cb8" font-family="Inter, Arial, sans-serif" font-size="23">Modular Side Panel architecture ready for video-synced friend rooms.</text>

  <rect x="130" y="1054" width="820" height="104" rx="52" fill="url(#accentGrad)"/>
  <text x="540" y="1117" text-anchor="middle" fill="#ffffff" font-family="Inter, Arial, sans-serif" font-size="31" font-weight="900">Get TubePulse → dzienko.dev/tubepulse.html</text>
`
);

// 4. Vertical 9:16 Reel Wrapper Background (1080x1920)
const reelBgSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1920" viewBox="0 0 1080 1920">
  <defs>
    <linearGradient id="accentGrad" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#ff2e54"/>
      <stop offset="100%" stop-color="#00e5ff"/>
    </linearGradient>
    <radialGradient id="g1" cx="0.2" cy="0.15" r="0.6">
      <stop offset="0%" stop-color="#ff2e54" stop-opacity="0.26"/>
      <stop offset="100%" stop-color="#090a0f" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="g2" cx="0.8" cy="0.85" r="0.6">
      <stop offset="0%" stop-color="#00e5ff" stop-opacity="0.22"/>
      <stop offset="100%" stop-color="#090a0f" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="1080" height="1920" fill="#090a0f"/>
  <rect width="1080" height="1920" fill="url(#g1)"/>
  <rect width="1080" height="1920" fill="url(#g2)"/>

  <!-- Top Brand Header -->
  <rect x="466" y="168" width="148" height="148" rx="36" fill="#121623" stroke="url(#accentGrad)" stroke-width="4"/>
  <path d="M490 244 H513 L526 208 L541 278 L556 198 L571 255 L583 231 H598" stroke="url(#accentGrad)" stroke-width="8" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
  <text x="540" y="400" text-anchor="middle" fill="#f3f5fc" font-family="Inter, Arial, sans-serif" font-size="76" font-weight="900">TubePulse</text>
  <text x="540" y="458" text-anchor="middle" fill="#00e5ff" font-family="Inter, Arial, sans-serif" font-size="29" font-weight="700">YOUTUBE STATS &amp; LIVE TELEMETRY</text>

  <!-- Glowing frame around 1020x574 video viewport centered at y=673 -->
  <rect x="24" y="667" width="1032" height="586" rx="22" fill="#0d0f17" stroke="url(#accentGrad)" stroke-width="4"/>

  <!-- Bottom Feature Highlights + CTA -->
  <rect x="92" y="1338" width="430" height="72" rx="18" fill="#161a28" stroke="#2c334a"/>
  <text x="307" y="1383" text-anchor="middle" fill="#f3f5fc" font-family="Inter, Arial, sans-serif" font-size="25" font-weight="700">Dislike Ratio &amp; S+ Score</text>

  <rect x="558" y="1338" width="430" height="72" rx="18" fill="#161a28" stroke="#2c334a"/>
  <text x="773" y="1383" text-anchor="middle" fill="#00e5ff" font-family="Inter, Arial, sans-serif" font-size="25" font-weight="700">Finish Clock &amp; Time Saved</text>

  <rect x="92" y="1434" width="430" height="72" rx="18" fill="#161a28" stroke="#2c334a"/>
  <text x="307" y="1479" text-anchor="middle" fill="#ff5a78" font-family="Inter, Arial, sans-serif" font-size="25" font-weight="700">16-Week Watch Heatmap</text>

  <rect x="558" y="1434" width="430" height="72" rx="18" fill="#161a28" stroke="#2c334a"/>
  <text x="773" y="1479" text-anchor="middle" fill="#f3f5fc" font-family="Inter, Arial, sans-serif" font-size="25" font-weight="700">1080×1350 Wrapped PNG</text>

  <rect x="120" y="1576" width="840" height="96" rx="48" fill="url(#accentGrad)"/>
  <text x="540" y="1635" text-anchor="middle" fill="#ffffff" font-family="Inter, Arial, sans-serif" font-size="31" font-weight="900">Free for Chrome · dzienko.dev/tubepulse.html</text>
  <text x="540" y="1730" text-anchor="middle" fill="#646c88" font-family="Inter, Arial, sans-serif" font-size="24" font-weight="600">100% Local  ·  Zero API Keys  ·  Manifest V3</text>
</svg>`;

console.log('Rendering social media PNGs...');
renderSvgToPng24(heroSvg, 1200, 675, resolve(kitDir, 'x-linkedin-hero-1200x675.png'), 'hero');
renderSvgToPng24(squareSvg, 1080, 1080, resolve(kitDir, 'instagram-square-1080x1080.png'), 'square');

const slide1Png = resolve(kitDir, 'carousel-1-hook.png');
const slide2Png = resolve(kitDir, 'carousel-2-overlay.png');
const slide3Png = resolve(kitDir, 'carousel-3-dashboard.png');
const slide4Png = resolve(kitDir, 'carousel-4-cta.png');

renderSvgToPng24(slide1Svg, 1080, 1350, slide1Png, 'c1');
renderSvgToPng24(slide2Svg, 1080, 1350, slide2Png, 'c2');
renderSvgToPng24(slide3Svg, 1080, 1350, slide3Png, 'c3');
renderSvgToPng24(slide4Svg, 1080, 1350, slide4Png, 'c4');

console.log('Compiling LinkedIn PDF carousel...');
execFileSync('/opt/homebrew/bin/magick', [
  slide1Png,
  slide2Png,
  slide3Png,
  slide4Png,
  resolve(kitDir, 'tubepulse-linkedin-carousel.pdf')
]);

console.log('Rendering 9:16 vertical Reel/Shorts video...');
const reelBgPng = resolve(tmpDir, 'reel-bg.png');
renderSvgToPng24(reelBgSvg, 1080, 1920, reelBgPng, 'reel-bg');

execFileSync('/opt/homebrew/bin/ffmpeg', [
  '-y',
  '-framerate',
  '30',
  '-loop',
  '1',
  '-i',
  reelBgPng,
  '-i',
  promoVideo,
  '-filter_complex',
  '[1:v]scale=1020:574[vid];[0:v][vid]overlay=(W-w)/2:673:shortest=1[outv]',
  '-map',
  '[outv]',
  '-map',
  '1:a',
  '-c:v',
  'libx264',
  '-preset',
  'medium',
  '-crf',
  '18',
  '-pix_fmt',
  'yuv420p',
  '-c:a',
  'aac',
  '-b:a',
  '192k',
  '-movflags',
  '+faststart',
  '-shortest',
  resolve(kitDir, 'tubepulse-reel-9x16.mp4')
]);

rmSync(tmpDir, { recursive: true, force: true });
console.log('Social kit generated cleanly in social-kit/');
