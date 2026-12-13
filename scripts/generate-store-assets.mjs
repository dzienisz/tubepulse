import { execFileSync } from 'node:child_process';
import { cpSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const rootDir = resolve(import.meta.dirname, '..');
const assetsDir = resolve(rootDir, 'store-assets');
const svgDir = resolve(assetsDir, 'svg');

mkdirSync(svgDir, { recursive: true });

// 1. Dashboard Overview Screenshot (1280x800)
const heatmapRects = [];
const heatPalette = ['#171a26', '#4c1627', '#8b1f3b', '#cc2749', '#ff2e54'];
for (let w = 0; w < 16; w++) {
  for (let d = 0; d < 7; d++) {
    const level = (w * 3 + d * 5 + (w > 10 ? 2 : 0)) % 5;
    const x = 446 + w * 24;
    const y = 326 + d * 24;
    heatmapRects.push(
      `<rect x="${x}" y="${y}" width="18" height="18" rx="4" fill="${heatPalette[level]}"/>`
    );
  }
}

const hourlyBars = [];
const heights = [18, 12, 8, 6, 4, 5, 10, 18, 28, 42, 48, 38, 44, 52, 46, 54, 62, 74, 88, 96, 112, 126, 104, 64];
for (let h = 0; h < 24; h++) {
  const bh = heights[h];
  const x = 304 + h * 20;
  const y = 716 - bh;
  const fill = h === 21 ? 'url(#accentGrad)' : h >= 18 ? '#1594b0' : '#263147';
  hourlyBars.push(`<rect x="${x}" y="${y}" width="13" height="${bh}" rx="4" fill="${fill}"/>`);
}

const dashboardSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="800" viewBox="0 0 1280 800">
  <defs>
    <linearGradient id="accentGrad" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#ff2e54"/>
      <stop offset="100%" stop-color="#00e5ff"/>
    </linearGradient>
    <radialGradient id="glow1" cx="0.2" cy="0.15" r="0.6">
      <stop offset="0%" stop-color="#ff2e54" stop-opacity="0.18"/>
      <stop offset="100%" stop-color="#090a0f" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="glow2" cx="0.85" cy="0.85" r="0.6">
      <stop offset="0%" stop-color="#00e5ff" stop-opacity="0.14"/>
      <stop offset="100%" stop-color="#090a0f" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="1280" height="800" fill="#090a0f"/>
  <rect width="1280" height="800" fill="url(#glow1)"/>
  <rect width="1280" height="800" fill="url(#glow2)"/>

  <!-- Sidebar -->
  <rect x="0" y="0" width="248" height="800" fill="#10131d"/>
  <line x1="248" y1="0" x2="248" y2="800" stroke="#222638" stroke-width="1"/>
  <rect x="24" y="28" width="38" height="38" rx="11" fill="url(#accentGrad)"/>
  <path d="M31 47 H37 L41 37 L46 56 L51 34 L55 47 H60" stroke="#ffffff" stroke-width="2.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
  <text x="74" y="46" fill="#f3f5fc" font-family="Inter, Arial, sans-serif" font-size="19" font-weight="800">TubePulse</text>
  <text x="74" y="64" fill="#8e96b3" font-family="Inter, Arial, sans-serif" font-size="11.5">v1.2 · 12 Languages</text>

  <!-- Sidebar Nav -->
  <rect x="20" y="98" width="208" height="42" rx="11" fill="#161a28" stroke="#30364c"/>
  <circle cx="42" cy="119" r="5" fill="#ff2e54"/>
  <text x="58" y="124" fill="#f3f5fc" font-family="Inter, Arial, sans-serif" font-size="14" font-weight="700">Overview</text>
  <text x="58" y="172" fill="#8e96b3" font-family="Inter, Arial, sans-serif" font-size="14" font-weight="600">Channels</text>
  <text x="58" y="216" fill="#8e96b3" font-family="Inter, Arial, sans-serif" font-size="14" font-weight="600">History &amp; Resume</text>
  <text x="58" y="260" fill="#8e96b3" font-family="Inter, Arial, sans-serif" font-size="14" font-weight="600">Wrapped Card</text>
  <text x="58" y="304" fill="#8e96b3" font-family="Inter, Arial, sans-serif" font-size="14" font-weight="600">Lounge (Soon)</text>
  <text x="58" y="348" fill="#8e96b3" font-family="Inter, Arial, sans-serif" font-size="14" font-weight="600">Settings</text>

  <!-- Header -->
  <text x="284" y="54" fill="#f3f5fc" font-family="Inter, Arial, sans-serif" font-size="25" font-weight="800">Personal YouTube Analytics Dashboard</text>
  <text x="284" y="76" fill="#8e96b3" font-family="Inter, Arial, sans-serif" font-size="13.5">Zero API keys · Real watch time vs playback-speed time saved · 16-week activity &amp; chronotype</text>

  <!-- 4 KPI Cards -->
  <rect x="284" y="102" width="224" height="126" rx="16" fill="#10131d" stroke="#222638"/>
  <text x="304" y="130" fill="#8e96b3" font-family="Inter, Arial, sans-serif" font-size="12.5" font-weight="600">Total Watch Time</text>
  <text x="304" y="176" fill="#f3f5fc" font-family="Inter, Arial, sans-serif" font-size="34" font-weight="800">48h 22m</text>
  <text x="304" y="204" fill="#8e96b3" font-family="Inter, Arial, sans-serif" font-size="12">Content time: 67h 45m</text>

  <rect x="526" y="102" width="224" height="126" rx="16" fill="#10131d" stroke="#222638"/>
  <text x="546" y="130" fill="#8e96b3" font-family="Inter, Arial, sans-serif" font-size="12.5" font-weight="600">Time Saved (Speed)</text>
  <text x="546" y="176" fill="#00e5ff" font-family="Inter, Arial, sans-serif" font-size="34" font-weight="800">+19h 23m</text>
  <text x="546" y="204" fill="#8e96b3" font-family="Inter, Arial, sans-serif" font-size="12">Avg playback speed: 1.40x</text>

  <rect x="768" y="102" width="224" height="126" rx="16" fill="#10131d" stroke="#222638"/>
  <text x="788" y="130" fill="#8e96b3" font-family="Inter, Arial, sans-serif" font-size="12.5" font-weight="600">Videos Watched</text>
  <text x="788" y="176" fill="#f3f5fc" font-family="Inter, Arial, sans-serif" font-size="34" font-weight="800">342</text>
  <text x="788" y="204" fill="#8e96b3" font-family="Inter, Arial, sans-serif" font-size="12">214 Long-form · 128 Shorts</text>

  <rect x="1010" y="102" width="234" height="126" rx="16" fill="#10131d" stroke="#222638"/>
  <text x="1030" y="130" fill="#8e96b3" font-family="Inter, Arial, sans-serif" font-size="12.5" font-weight="600">Active Streak</text>
  <text x="1030" y="176" fill="#f3f5fc" font-family="Inter, Arial, sans-serif" font-size="34" font-weight="800">19 days</text>
  <text x="1030" y="204" fill="#ff2e54" font-family="Inter, Arial, sans-serif" font-size="12" font-weight="700">Best streak: 27 days</text>

  <!-- Persona Card -->
  <rect x="284" y="248" width="320" height="264" rx="16" fill="#141320" stroke="#362230"/>
  <rect x="306" y="272" width="154" height="26" rx="13" fill="#3b1625" stroke="#ff2e54" stroke-opacity="0.45"/>
  <text x="322" y="289" fill="#ff5a78" font-family="Inter, Arial, sans-serif" font-size="12" font-weight="700">⚡ 1.5x+ Speedrunner</text>
  <text x="306" y="336" fill="#f3f5fc" font-family="Inter, Arial, sans-serif" font-size="24" font-weight="800">Turbo Speedrunner</text>
  <text x="306" y="366" fill="#8e96b3" font-family="Inter, Arial, sans-serif" font-size="13">Averaging 1.40x across 64 channels.</text>
  <text x="306" y="388" fill="#8e96b3" font-family="Inter, Arial, sans-serif" font-size="13">You outrun the clock every week.</text>
  <rect x="306" y="446" width="276" height="42" rx="11" fill="url(#accentGrad)"/>
  <text x="372" y="472" fill="#ffffff" font-family="Inter, Arial, sans-serif" font-size="14" font-weight="700">Open Wrapped Card</text>

  <!-- 16-Week Heatmap -->
  <rect x="624" y="248" width="620" height="264" rx="16" fill="#10131d" stroke="#222638"/>
  <text x="646" y="282" fill="#f3f5fc" font-family="Inter, Arial, sans-serif" font-size="16" font-weight="700">16-Week Watch Heatmap</text>
  <text x="1110" y="282" fill="#8e96b3" font-family="Inter, Arial, sans-serif" font-size="12">Less ■■■■■ More</text>
  <g transform="translate(200, 0)">
    ${heatmapRects.join('\n    ')}
  </g>
  <text x="646" y="492" fill="#646c88" font-family="Inter, Arial, sans-serif" font-size="12">112 days tracked locally · Daily goal: 90m</text>

  <!-- 24h Chronotype -->
  <rect x="284" y="532" width="520" height="236" rx="16" fill="#10131d" stroke="#222638"/>
  <text x="304" y="564" fill="#f3f5fc" font-family="Inter, Arial, sans-serif" font-size="16" font-weight="700">Your Watching Chronotype (24h)</text>
  <rect x="652" y="544" width="132" height="26" rx="13" fill="#0d2936" stroke="#00e5ff" stroke-opacity="0.4"/>
  <text x="668" y="561" fill="#00e5ff" font-family="Inter, Arial, sans-serif" font-size="12" font-weight="700">Peak: 21:00</text>
  ${hourlyBars.join('\n  ')}
  <text x="304" y="744" fill="#646c88" font-family="Inter, Arial, sans-serif" font-size="11.5">00:00</text>
  <text x="430" y="744" fill="#646c88" font-family="Inter, Arial, sans-serif" font-size="11.5">06:00</text>
  <text x="548" y="744" fill="#646c88" font-family="Inter, Arial, sans-serif" font-size="11.5">12:00</text>
  <text x="666" y="744" fill="#646c88" font-family="Inter, Arial, sans-serif" font-size="11.5">18:00</text>
  <text x="752" y="744" fill="#646c88" font-family="Inter, Arial, sans-serif" font-size="11.5">23:00</text>

  <!-- Long-form vs Shorts & Categories -->
  <rect x="824" y="532" width="420" height="236" rx="16" fill="#10131d" stroke="#222638"/>
  <text x="846" y="564" fill="#f3f5fc" font-family="Inter, Arial, sans-serif" font-size="16" font-weight="700">Long-form vs Shorts &amp; Categories</text>
  <rect x="846" y="584" width="376" height="14" rx="7" fill="#ff2e54"/>
  <rect x="846" y="584" width="308" height="14" rx="7" fill="#00e5ff"/>
  <text x="846" y="618" fill="#00e5ff" font-family="Inter, Arial, sans-serif" font-size="12.5" font-weight="700">82% Long-form (39h 40m)</text>
  <text x="1088" y="618" fill="#ff5a78" font-family="Inter, Arial, sans-serif" font-size="12.5" font-weight="700">18% Shorts</text>

  <text x="846" y="654" fill="#f3f5fc" font-family="Inter, Arial, sans-serif" font-size="13">Tech &amp; Code</text>
  <text x="1166" y="654" fill="#8e96b3" font-family="Inter, Arial, sans-serif" font-size="13">46%</text>
  <rect x="846" y="662" width="376" height="7" rx="3.5" fill="#1d2234"/>
  <rect x="846" y="662" width="174" height="7" rx="3.5" fill="url(#accentGrad)"/>

  <text x="846" y="694" fill="#f3f5fc" font-family="Inter, Arial, sans-serif" font-size="13">Science &amp; Edu</text>
  <text x="1166" y="694" fill="#8e96b3" font-family="Inter, Arial, sans-serif" font-size="13">29%</text>
  <rect x="846" y="702" width="376" height="7" rx="3.5" fill="#1d2234"/>
  <rect x="846" y="702" width="110" height="7" rx="3.5" fill="url(#accentGrad)"/>

  <text x="846" y="734" fill="#f3f5fc" font-family="Inter, Arial, sans-serif" font-size="13">Podcast &amp; Talk</text>
  <text x="1166" y="734" fill="#8e96b3" font-family="Inter, Arial, sans-serif" font-size="13">15%</text>
  <rect x="846" y="742" width="376" height="7" rx="3.5" fill="#1d2234"/>
  <rect x="846" y="742" width="58" height="7" rx="3.5" fill="url(#accentGrad)"/>
</svg>`;

// 2. YouTube On-Page Telemetry Overlay Screenshot (1280x800)
const overlaySvg = `<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="800" viewBox="0 0 1280 800">
  <defs>
    <linearGradient id="accentGrad" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#ff2e54"/>
      <stop offset="100%" stop-color="#00e5ff"/>
    </linearGradient>
    <linearGradient id="playerGrad" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#1b1e2f"/>
      <stop offset="50%" stop-color="#141826"/>
      <stop offset="100%" stop-color="#0d1018"/>
    </linearGradient>
  </defs>
  <rect width="1280" height="800" fill="#0f0f12"/>
  <!-- Top YT mock header -->
  <rect x="0" y="0" width="1280" height="58" fill="#121318"/>
  <rect x="28" y="16" width="34" height="24" rx="6" fill="#ff0033"/>
  <polygon points="41,22 41,34 52,28" fill="#ffffff"/>
  <text x="72" y="34" fill="#ffffff" font-family="Inter, Arial, sans-serif" font-size="18" font-weight="800">YouTube</text>
  <rect x="380" y="12" width="460" height="34" rx="17" fill="#1c1d24" stroke="#2c2e3a"/>
  <text x="404" y="34" fill="#777c91" font-family="Inter, Arial, sans-serif" font-size="13">Search videos...</text>

  <!-- Video Player Mock -->
  <rect x="32" y="78" width="760" height="430" rx="16" fill="url(#playerGrad)" stroke="#252938"/>
  <circle cx="412" cy="278" r="46" fill="#ff2e54" fill-opacity="0.22" stroke="#ff2e54" stroke-opacity="0.6" stroke-width="2"/>
  <polygon points="399,256 399,300 436,278" fill="#ffffff"/>
  <rect x="52" y="472" width="720" height="6" rx="3" fill="#32374a"/>
  <rect x="52" y="472" width="410" height="6" rx="3" fill="#ff2e54"/>
  <circle cx="462" cy="475" r="7" fill="#ffffff"/>
  <text x="52" y="498" fill="#cbd5e1" font-family="Inter, Arial, sans-serif" font-size="12" font-weight="600">14:22 / 24:50   ·   1.5x Speed   ·   1080p60</text>

  <!-- Video Title & Channel -->
  <text x="32" y="544" fill="#f8fafc" font-family="Inter, Arial, sans-serif" font-size="21" font-weight="800">How Modern GPUs Compute Shaders at 120 FPS</text>
  <circle cx="52" cy="586" r="18" fill="url(#accentGrad)"/>
  <text x="82" y="582" fill="#f8fafc" font-family="Inter, Arial, sans-serif" font-size="15" font-weight="700">Branch Education</text>
  <text x="82" y="600" fill="#94a3b8" font-family="Inter, Arial, sans-serif" font-size="12">1.84M subscribers</text>
  <rect x="32" y="624" width="760" height="142" rx="14" fill="#171923" stroke="#252938"/>
  <text x="52" y="654" fill="#e2e8f0" font-family="Inter, Arial, sans-serif" font-size="13.5" font-weight="700">842,190 views  ·  Published 5 days ago</text>
  <text x="52" y="682" fill="#94a3b8" font-family="Inter, Arial, sans-serif" font-size="13">Deep dive into GPU shader pipelines, warp execution, memory bandwidth, and real-time ray tracing.</text>

  <!-- TubePulse Shadow DOM Overlay Card on the Right Sidebar -->
  <rect x="816" y="78" width="432" height="532" rx="18" fill="#0d0f17" stroke="#30364d" stroke-width="1.5"/>
  <!-- Header -->
  <circle cx="846" cy="110" r="6" fill="#ff2e54"/>
  <text x="862" y="115" fill="#f3f5fc" font-family="Inter, Arial, sans-serif" font-size="17" font-weight="800">TubePulse</text>
  <rect x="960" y="97" width="84" height="24" rx="12" fill="#103628" stroke="#22c55e" stroke-opacity="0.5"/>
  <text x="974" y="113" fill="#34d399" font-family="Inter, Arial, sans-serif" font-size="12" font-weight="800">S+ · 94</text>
  <rect x="1090" y="96" width="60" height="26" rx="8" fill="#171b28" stroke="#2a3044"/>
  <text x="1104" y="113" fill="#949cb8" font-family="Inter, Arial, sans-serif" font-size="11.5" font-weight="600">Panel</text>
  <rect x="1158" y="96" width="72" height="26" rx="8" fill="#171b28" stroke="#2a3044"/>
  <text x="1168" y="113" fill="#949cb8" font-family="Inter, Arial, sans-serif" font-size="11.5" font-weight="600">Stats</text>

  <!-- Speed & Finish Time Bar -->
  <rect x="836" y="138" width="392" height="62" rx="12" fill="#1c1522" stroke="#3a2838"/>
  <text x="852" y="162" fill="#949cb8" font-family="Inter, Arial, sans-serif" font-size="12">Finishes at: <tspan fill="#ffffff" font-weight="800">23:55</tspan>   Saved: <tspan fill="#00e5ff" font-weight="800">+5m 14s</tspan></text>
  <rect x="852" y="172" width="44" height="21" rx="6" fill="#11131b" stroke="#2b3042"/>
  <text x="867" y="186" fill="#949cb8" font-family="Inter, Arial, sans-serif" font-size="11" font-weight="700">1x</text>
  <rect x="902" y="172" width="52" height="21" rx="6" fill="#11131b" stroke="#2b3042"/>
  <text x="912" y="186" fill="#949cb8" font-family="Inter, Arial, sans-serif" font-size="11" font-weight="700">1.25x</text>
  <rect x="960" y="172" width="48" height="21" rx="6" fill="#ff2e54"/>
  <text x="971" y="186" fill="#ffffff" font-family="Inter, Arial, sans-serif" font-size="11" font-weight="800">1.5x</text>
  <rect x="1014" y="172" width="52" height="21" rx="6" fill="#11131b" stroke="#2b3042"/>
  <text x="1024" y="186" fill="#949cb8" font-family="Inter, Arial, sans-serif" font-size="11" font-weight="700">1.75x</text>
  <rect x="1072" y="172" width="44" height="21" rx="6" fill="#11131b" stroke="#2b3042"/>
  <text x="1087" y="186" fill="#949cb8" font-family="Inter, Arial, sans-serif" font-size="11" font-weight="700">2x</text>

  <!-- 4 Telemetry Tiles -->
  <rect x="836" y="214" width="190" height="92" rx="12" fill="#171b28" stroke="#272c40"/>
  <text x="850" y="236" fill="#949cb8" font-family="Inter, Arial, sans-serif" font-size="11.5">Engagement</text>
  <text x="850" y="268" fill="#f3f5fc" font-family="Inter, Arial, sans-serif" font-size="23" font-weight="800">7.42%</text>
  <text x="850" y="290" fill="#949cb8" font-family="Inter, Arial, sans-serif" font-size="11">59.2K likes · 3.3K comments</text>

  <rect x="1038" y="214" width="190" height="92" rx="12" fill="#171b28" stroke="#272c40"/>
  <text x="1052" y="236" fill="#949cb8" font-family="Inter, Arial, sans-serif" font-size="11.5">Approval (RYD)</text>
  <text x="1052" y="268" fill="#f3f5fc" font-family="Inter, Arial, sans-serif" font-size="23" font-weight="800">98.7%</text>
  <rect x="1052" y="282" width="162" height="6" rx="3" fill="#ef4444" fill-opacity="0.4"/>
  <rect x="1052" y="282" width="158" height="6" rx="3" fill="#22c55e"/>

  <rect x="836" y="318" width="190" height="92" rx="12" fill="#171b28" stroke="#272c40"/>
  <text x="850" y="340" fill="#949cb8" font-family="Inter, Arial, sans-serif" font-size="11.5">Velocity</text>
  <text x="850" y="372" fill="#f3f5fc" font-family="Inter, Arial, sans-serif" font-size="22" font-weight="800">168K / day</text>
  <text x="850" y="394" fill="#949cb8" font-family="Inter, Arial, sans-serif" font-size="11">842.2K total views</text>

  <rect x="1038" y="318" width="190" height="92" rx="12" fill="#171b28" stroke="#272c40"/>
  <text x="1052" y="340" fill="#949cb8" font-family="Inter, Arial, sans-serif" font-size="11.5">Stream Health</text>
  <text x="1052" y="372" fill="#00e5ff" font-family="Inter, Arial, sans-serif" font-size="22" font-weight="800">1080p60</text>
  <text x="1052" y="394" fill="#949cb8" font-family="Inter, Arial, sans-serif" font-size="11">0 dropped frames</text>

  <!-- Personal History Strip -->
  <rect x="836" y="424" width="392" height="42" rx="10" fill="#121521" stroke="#252a3c"/>
  <text x="852" y="450" fill="#949cb8" font-family="Inter, Arial, sans-serif" font-size="12">This channel: <tspan fill="#ffffff" font-weight="700">6h 18m (14 videos)</tspan>   ·   Watch #1</text>

  <!-- Tags Drawer -->
  <text x="836" y="494" fill="#949cb8" font-family="Inter, Arial, sans-serif" font-size="11.5" font-weight="700">CLICKABLE VIDEO TAGS</text>
  <rect x="836" y="508" width="66" height="26" rx="7" fill="#171b28" stroke="#272c40"/>
  <text x="850" y="525" fill="#cbd5e1" font-family="Inter, Arial, sans-serif" font-size="11.5">#gpu</text>
  <rect x="910" y="508" width="88" height="26" rx="7" fill="#171b28" stroke="#272c40"/>
  <text x="924" y="525" fill="#cbd5e1" font-family="Inter, Arial, sans-serif" font-size="11.5">#shaders</text>
  <rect x="1006" y="508" width="112" height="26" rx="7" fill="#171b28" stroke="#272c40"/>
  <text x="1020" y="525" fill="#cbd5e1" font-family="Inter, Arial, sans-serif" font-size="11.5">#architecture</text>
  <rect x="1126" y="508" width="82" height="26" rx="7" fill="#171b28" stroke="#272c40"/>
  <text x="1140" y="525" fill="#cbd5e1" font-family="Inter, Arial, sans-serif" font-size="11.5">#3dtech</text>

  <text x="836" y="576" fill="#949cb8" font-family="Inter, Arial, sans-serif" font-size="12">Category: <tspan fill="#ffffff" font-weight="700">Tech &amp; Code</tspan></text>
  <text x="1116" y="576" fill="#00e5ff" font-family="Inter, Arial, sans-serif" font-size="12" font-weight="700">HD Thumbnail ↗</text>

  <!-- Up Next Mock Cards -->
  <rect x="816" y="628" width="432" height="68" rx="12" fill="#151720"/>
  <rect x="828" y="638" width="96" height="48" rx="8" fill="#232838"/>
  <text x="938" y="656" fill="#e2e8f0" font-family="Inter, Arial, sans-serif" font-size="13" font-weight="700">How Ray Tracing Works Under the Hood</text>
  <text x="938" y="676" fill="#94a3b8" font-family="Inter, Arial, sans-serif" font-size="11.5">Branch Education · 1.2M views</text>

  <rect x="816" y="706" width="432" height="68" rx="12" fill="#151720"/>
  <rect x="828" y="716" width="96" height="48" rx="8" fill="#232838"/>
  <text x="938" y="734" fill="#e2e8f0" font-family="Inter, Arial, sans-serif" font-size="13" font-weight="700">Inside Modern CPU Caches</text>
  <text x="938" y="754" fill="#94a3b8" font-family="Inter, Arial, sans-serif" font-size="11.5">Veritasium · 3.9M views</text>
</svg>`;

// 3. Wrapped Card + Side Panel Showcase (1280x800)
const wrappedSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="800" viewBox="0 0 1280 800">
  <defs>
    <linearGradient id="accentGrad" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#ff2e54"/>
      <stop offset="100%" stop-color="#00e5ff"/>
    </linearGradient>
    <radialGradient id="glow1" cx="0.25" cy="0.2" r="0.6">
      <stop offset="0%" stop-color="#ff2e54" stop-opacity="0.22"/>
      <stop offset="100%" stop-color="#090a0f" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="glow2" cx="0.75" cy="0.8" r="0.6">
      <stop offset="0%" stop-color="#00e5ff" stop-opacity="0.18"/>
      <stop offset="100%" stop-color="#090a0f" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="1280" height="800" fill="#090a0f"/>
  <rect width="1280" height="800" fill="url(#glow1)"/>
  <rect width="1280" height="800" fill="url(#glow2)"/>

  <!-- Left: Wrapped Card -->
  <rect x="80" y="54" width="540" height="692" rx="28" fill="#0d0f17" stroke="#31364c" stroke-width="2"/>
  <text x="122" y="114" fill="#f3f5fc" font-family="Inter, Arial, sans-serif" font-size="28" font-weight="900">TubePulse WRAPPED</text>
  <text x="122" y="142" fill="#00e5ff" font-family="Inter, Arial, sans-serif" font-size="14" font-weight="700">LAST 30 DAYS · LOCAL TELEMETRY</text>

  <rect x="122" y="172" width="456" height="86" rx="18" fill="#171926" stroke="#2c3148"/>
  <text x="148" y="204" fill="#ff5a78" font-family="Inter, Arial, sans-serif" font-size="13" font-weight="700">⚡ 1.5x+ SPEEDRUNNER</text>
  <text x="148" y="238" fill="#f3f5fc" font-family="Inter, Arial, sans-serif" font-size="24" font-weight="800">Turbo Speedrunner</text>

  <rect x="122" y="280" width="220" height="110" rx="18" fill="#121521" stroke="#252a3c"/>
  <text x="144" y="312" fill="#8e96b3" font-family="Inter, Arial, sans-serif" font-size="13">Total Watch Time</text>
  <text x="144" y="362" fill="#f3f5fc" font-family="Inter, Arial, sans-serif" font-size="32" font-weight="800">26h 40m</text>

  <rect x="358" y="280" width="220" height="110" rx="18" fill="#121521" stroke="#252a3c"/>
  <text x="380" y="312" fill="#8e96b3" font-family="Inter, Arial, sans-serif" font-size="13">Time Saved</text>
  <text x="380" y="362" fill="#00e5ff" font-family="Inter, Arial, sans-serif" font-size="32" font-weight="800">+11h 12m</text>

  <rect x="122" y="406" width="220" height="110" rx="18" fill="#121521" stroke="#252a3c"/>
  <text x="144" y="438" fill="#8e96b3" font-family="Inter, Arial, sans-serif" font-size="13">Videos Watched</text>
  <text x="144" y="488" fill="#f3f5fc" font-family="Inter, Arial, sans-serif" font-size="32" font-weight="800">184</text>

  <rect x="358" y="406" width="220" height="110" rx="18" fill="#121521" stroke="#252a3c"/>
  <text x="380" y="438" fill="#8e96b3" font-family="Inter, Arial, sans-serif" font-size="13">Avg Speed</text>
  <text x="380" y="488" fill="#f3f5fc" font-family="Inter, Arial, sans-serif" font-size="32" font-weight="800">1.42x</text>

  <text x="122" y="556" fill="#8e96b3" font-family="Inter, Arial, sans-serif" font-size="13" font-weight="700">TOP CHANNELS</text>
  <rect x="122" y="572" width="456" height="44" rx="12" fill="#161a28"/>
  <text x="144" y="599" fill="#00e5ff" font-family="Inter, Arial, sans-serif" font-size="14" font-weight="800">#1</text>
  <text x="180" y="599" fill="#f3f5fc" font-family="Inter, Arial, sans-serif" font-size="14" font-weight="700">Branch Education</text>
  <text x="510" y="599" fill="#cbd5e1" font-family="Inter, Arial, sans-serif" font-size="14" font-weight="700">7h 15m</text>

  <rect x="122" y="626" width="456" height="44" rx="12" fill="#161a28"/>
  <text x="144" y="653" fill="#00e5ff" font-family="Inter, Arial, sans-serif" font-size="14" font-weight="800">#2</text>
  <text x="180" y="653" fill="#f3f5fc" font-family="Inter, Arial, sans-serif" font-size="14" font-weight="700">Veritasium</text>
  <text x="510" y="653" fill="#cbd5e1" font-family="Inter, Arial, sans-serif" font-size="14" font-weight="700">5h 42m</text>

  <text x="122" y="710" fill="#646c88" font-family="Inter, Arial, sans-serif" font-size="12.5">Export as 1080×1350 PNG · dzienko.dev/tubepulse</text>

  <!-- Right: Feature Highlights + Popup / Side Panel Mock -->
  <text x="680" y="114" fill="#f3f5fc" font-family="Inter, Arial, sans-serif" font-size="30" font-weight="900">Shareable Wrapped Cards</text>
  <text x="680" y="148" fill="#8e96b3" font-family="Inter, Arial, sans-serif" font-size="16">&amp; Chrome Side Panel Companion</text>

  <!-- Popup Mock -->
  <rect x="680" y="186" width="520" height="560" rx="22" fill="#10131d" stroke="#282d40" stroke-width="1.5"/>
  <rect x="706" y="214" width="468" height="44" rx="12" fill="#161a28"/>
  <text x="774" y="241" fill="#f3f5fc" font-family="Inter, Arial, sans-serif" font-size="14" font-weight="700">Live</text>
  <text x="920" y="241" fill="#8e96b3" font-family="Inter, Arial, sans-serif" font-size="14" font-weight="700">Today</text>
  <text x="1076" y="241" fill="#8e96b3" font-family="Inter, Arial, sans-serif" font-size="14" font-weight="700">Lounge</text>

  <rect x="706" y="280" width="468" height="148" rx="16" fill="#171a29" stroke="#2c3148"/>
  <text x="730" y="314" fill="#00e5ff" font-family="Inter, Arial, sans-serif" font-size="12" font-weight="700">NOW WATCHING · 1.5x</text>
  <text x="730" y="348" fill="#f3f5fc" font-family="Inter, Arial, sans-serif" font-size="18" font-weight="800">Building a Zero-Latency Synth in WebAudio</text>
  <text x="730" y="376" fill="#8e96b3" font-family="Inter, Arial, sans-serif" font-size="13.5">Fireship · Finishes at 23:52 · Grade S</text>
  <rect x="730" y="396" width="420" height="7" rx="3.5" fill="#252a3d"/>
  <rect x="730" y="396" width="275" height="7" rx="3.5" fill="url(#accentGrad)"/>

  <rect x="706" y="448" width="224" height="114" rx="16" fill="#161a28" stroke="#272c40"/>
  <text x="728" y="482" fill="#8e96b3" font-family="Inter, Arial, sans-serif" font-size="13">Daily Watch Goal</text>
  <text x="728" y="528" fill="#f3f5fc" font-family="Inter, Arial, sans-serif" font-size="30" font-weight="800">74% · 67m</text>

  <rect x="950" y="448" width="224" height="114" rx="16" fill="#161a28" stroke="#272c40"/>
  <text x="972" y="482" fill="#8e96b3" font-family="Inter, Arial, sans-serif" font-size="13">Time Saved Today</text>
  <text x="972" y="528" fill="#00e5ff" font-family="Inter, Arial, sans-serif" font-size="30" font-weight="800">+22m 10s</text>

  <rect x="706" y="582" width="468" height="132" rx="16" fill="#141824" stroke="#272c40"/>
  <text x="730" y="616" fill="#f3f5fc" font-family="Inter, Arial, sans-serif" font-size="15" font-weight="700">Continue Watching — Resume Exactly Where You Left Off</text>
  <text x="730" y="648" fill="#94a3b8" font-family="Inter, Arial, sans-serif" font-size="13">• AI &amp; Future of Software Engineering — Resume at 19:00 (33%)</text>
  <text x="730" y="676" fill="#94a3b8" font-family="Inter, Arial, sans-serif" font-size="13">• Why Neutron Stars Spin 700 Times/Sec — Resume at 11:45 (45%)</text>
</svg>`;

// 3B. Toolbar Popup + ASO Feature Highlights (1280x800)
const popupSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="800" viewBox="0 0 1280 800">
  <defs>
    <linearGradient id="accentGrad" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#ff2e54"/>
      <stop offset="100%" stop-color="#00e5ff"/>
    </linearGradient>
    <radialGradient id="glow1" cx="0.2" cy="0.2" r="0.65">
      <stop offset="0%" stop-color="#ff2e54" stop-opacity="0.22"/>
      <stop offset="100%" stop-color="#090a0f" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="glow2" cx="0.82" cy="0.8" r="0.65">
      <stop offset="0%" stop-color="#00e5ff" stop-opacity="0.18"/>
      <stop offset="100%" stop-color="#090a0f" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="1280" height="800" fill="#090a0f"/>
  <rect width="1280" height="800" fill="url(#glow1)"/>
  <rect width="1280" height="800" fill="url(#glow2)"/>

  <!-- Left ASO Value Prop -->
  <rect x="76" y="96" width="184" height="32" rx="16" fill="#181c2c" stroke="#2d344c"/>
  <text x="168" y="117" text-anchor="middle" fill="#00e5ff" font-family="Inter, Arial, sans-serif" font-size="13" font-weight="700">1-CLICK TOOLBAR POPUP</text>

  <text x="76" y="196" fill="#f3f5fc" font-family="Inter, Arial, sans-serif" font-size="44" font-weight="900">Instant Daily Goal,</text>
  <text x="76" y="250" fill="#f3f5fc" font-family="Inter, Arial, sans-serif" font-size="44" font-weight="900">Streak &amp; Speed</text>
  <text x="76" y="304" fill="#00e5ff" font-family="Inter, Arial, sans-serif" font-size="44" font-weight="900">Time Savings.</text>

  <text x="76" y="356" fill="#94a3b8" font-family="Inter, Arial, sans-serif" font-size="18">See what you're watching right now, track your daily ring,</text>
  <text x="76" y="384" fill="#94a3b8" font-family="Inter, Arial, sans-serif" font-size="18">and inspect your 7-day habit without leaving the current tab.</text>

  <rect x="76" y="432" width="520" height="72" rx="16" fill="#111420" stroke="#252b40"/>
  <circle cx="110" cy="468" r="14" fill="#ff2e54" fill-opacity="0.2" stroke="#ff2e54"/>
  <text x="140" y="463" fill="#f3f5fc" font-family="Inter, Arial, sans-serif" font-size="16" font-weight="700">Finish Clock &amp; Saved Time</text>
  <text x="140" y="486" fill="#8e96b3" font-family="Inter, Arial, sans-serif" font-size="13.5">Real-time finish hour calculated for 1.25x, 1.5x, 1.75x &amp; 2x speeds</text>

  <rect x="76" y="520" width="520" height="72" rx="16" fill="#111420" stroke="#252b40"/>
  <circle cx="110" cy="556" r="14" fill="#00e5ff" fill-opacity="0.2" stroke="#00e5ff"/>
  <text x="140" y="551" fill="#f3f5fc" font-family="Inter, Arial, sans-serif" font-size="16" font-weight="700">Daily Goal Ring &amp; Streak Counter</text>
  <text x="140" y="574" fill="#8e96b3" font-family="Inter, Arial, sans-serif" font-size="13.5">Build intentional watch habits with zero API keys or tracking</text>

  <rect x="76" y="608" width="520" height="72" rx="16" fill="#111420" stroke="#252b40"/>
  <circle cx="110" cy="644" r="14" fill="#34d399" fill-opacity="0.2" stroke="#34d399"/>
  <text x="140" y="639" fill="#f3f5fc" font-family="Inter, Arial, sans-serif" font-size="16" font-weight="700">7-Day Sparkline &amp; Top Channels</text>
  <text x="140" y="662" fill="#8e96b3" font-family="Inter, Arial, sans-serif" font-size="13.5">Spot Shorts vs long-form spikes and launch Dashboard or Side Panel</text>

  <!-- Right Popup Window Mock -->
  <rect x="676" y="56" width="510" height="688" rx="26" fill="#10131e" stroke="url(#accentGrad)" stroke-width="2"/>
  <rect x="708" y="88" width="40" height="40" rx="12" fill="url(#accentGrad)"/>
  <path d="M715 108 H722 L726 97 L731 118 L736 95 L741 108 H745" stroke="#ffffff" stroke-width="2.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
  <text x="760" y="106" fill="#f3f5fc" font-family="Inter, Arial, sans-serif" font-size="20" font-weight="800">TubePulse</text>
  <text x="760" y="125" fill="#8e96b3" font-family="Inter, Arial, sans-serif" font-size="12">YouTube Telemetry &amp; Analytics</text>
  <rect x="1046" y="92" width="108" height="32" rx="16" fill="#2c1623" stroke="#ff2e54" stroke-opacity="0.5"/>
  <text x="1100" y="113" text-anchor="middle" fill="#ff5a78" font-family="Inter, Arial, sans-serif" font-size="13" font-weight="800">🔥 19 days</text>

  <!-- Now Watching Card -->
  <rect x="708" y="152" width="446" height="126" rx="16" fill="#171725" stroke="#362438"/>
  <text x="730" y="180" fill="#00e5ff" font-family="Inter, Arial, sans-serif" font-size="11.5" font-weight="800">NOW WATCHING</text>
  <rect x="998" y="164" width="136" height="24" rx="12" fill="#0f2c3a" stroke="#00e5ff" stroke-opacity="0.45"/>
  <text x="1066" y="180" text-anchor="middle" fill="#00e5ff" font-family="Inter, Arial, sans-serif" font-size="12" font-weight="700">▶ 1.5x · 23:55</text>
  <text x="730" y="212" fill="#f3f5fc" font-family="Inter, Arial, sans-serif" font-size="16" font-weight="800">How Modern GPUs Actually Compute Shaders</text>
  <text x="730" y="236" fill="#8e96b3" font-family="Inter, Arial, sans-serif" font-size="13">Branch Education · 1080p60</text>
  <rect x="730" y="252" width="402" height="6" rx="3" fill="#252a3d"/>
  <rect x="730" y="252" width="246" height="6" rx="3" fill="url(#accentGrad)"/>

  <!-- Goal Ring + KPI Grid -->
  <rect x="708" y="294" width="214" height="148" rx="16" fill="#141826" stroke="#262c40"/>
  <circle cx="766" cy="368" r="38" fill="none" stroke="#252a3d" stroke-width="9"/>
  <circle cx="766" cy="368" r="38" fill="none" stroke="url(#accentGrad)" stroke-width="9" stroke-dasharray="186 240" stroke-linecap="round"/>
  <text x="766" y="374" text-anchor="middle" fill="#f3f5fc" font-family="Inter, Arial, sans-serif" font-size="16" font-weight="800">78%</text>
  <text x="820" y="352" fill="#8e96b3" font-family="Inter, Arial, sans-serif" font-size="12">Today</text>
  <text x="820" y="380" fill="#f3f5fc" font-family="Inter, Arial, sans-serif" font-size="22" font-weight="800">1h 10m</text>
  <text x="820" y="404" fill="#00e5ff" font-family="Inter, Arial, sans-serif" font-size="12" font-weight="700">+22m saved</text>

  <rect x="940" y="294" width="214" height="148" rx="16" fill="#141826" stroke="#262c40"/>
  <text x="960" y="324" fill="#8e96b3" font-family="Inter, Arial, sans-serif" font-size="12.5" font-weight="700">LAST 7 DAYS</text>
  <rect x="964" y="392" width="18" height="32" rx="4" fill="#2b364d"/>
  <rect x="990" y="374" width="18" height="50" rx="4" fill="#2b364d"/>
  <rect x="1016" y="362" width="18" height="62" rx="4" fill="#1594b0"/>
  <rect x="1042" y="384" width="18" height="40" rx="4" fill="#2b364d"/>
  <rect x="1068" y="346" width="18" height="78" rx="4" fill="#1594b0"/>
  <rect x="1094" y="354" width="18" height="70" rx="4" fill="url(#accentGrad)"/>
  <rect x="1120" y="366" width="18" height="58" rx="4" fill="url(#accentGrad)"/>

  <!-- Top Channels -->
  <rect x="708" y="458" width="446" height="190" rx="16" fill="#141826" stroke="#262c40"/>
  <text x="730" y="490" fill="#8e96b3" font-family="Inter, Arial, sans-serif" font-size="12.5" font-weight="700">TOP CHANNELS</text>
  <text x="730" y="526" fill="#f3f5fc" font-family="Inter, Arial, sans-serif" font-size="14" font-weight="700">#1 Branch Education</text>
  <text x="1078" y="526" fill="#00e5ff" font-family="Inter, Arial, sans-serif" font-size="14" font-weight="800">7h 15m</text>
  <text x="730" y="566" fill="#f3f5fc" font-family="Inter, Arial, sans-serif" font-size="14" font-weight="700">#2 Veritasium</text>
  <text x="1078" y="566" fill="#cbd5e1" font-family="Inter, Arial, sans-serif" font-size="14" font-weight="700">5h 42m</text>
  <text x="730" y="606" fill="#f3f5fc" font-family="Inter, Arial, sans-serif" font-size="14" font-weight="700">#3 Fireship</text>
  <text x="1078" y="606" fill="#cbd5e1" font-family="Inter, Arial, sans-serif" font-size="14" font-weight="700">4h 18m</text>

  <!-- Action Buttons -->
  <rect x="708" y="668" width="215" height="48" rx="13" fill="url(#accentGrad)"/>
  <text x="815" y="698" text-anchor="middle" fill="#ffffff" font-family="Inter, Arial, sans-serif" font-size="14.5" font-weight="800">Full Dashboard</text>
  <rect x="939" y="668" width="215" height="48" rx="13" fill="#181c2c" stroke="#2f364e"/>
  <text x="1046" y="698" text-anchor="middle" fill="#f3f5fc" font-family="Inter, Arial, sans-serif" font-size="14.5" font-weight="800">Side Panel</text>
</svg>`;

// 3C. Side Panel + 12 Global Languages (1280x800)
const sidePanelI18nSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="800" viewBox="0 0 1280 800">
  <defs>
    <linearGradient id="accentGrad" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#ff2e54"/>
      <stop offset="100%" stop-color="#00e5ff"/>
    </linearGradient>
    <radialGradient id="glow1" cx="0.18" cy="0.22" r="0.65">
      <stop offset="0%" stop-color="#ff2e54" stop-opacity="0.22"/>
      <stop offset="100%" stop-color="#090a0f" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="glow2" cx="0.82" cy="0.78" r="0.65">
      <stop offset="0%" stop-color="#00e5ff" stop-opacity="0.18"/>
      <stop offset="100%" stop-color="#090a0f" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="1280" height="800" fill="#090a0f"/>
  <rect width="1280" height="800" fill="url(#glow1)"/>
  <rect width="1280" height="800" fill="url(#glow2)"/>

  <!-- Left: Global Languages & Privacy Value Prop -->
  <rect x="76" y="90" width="224" height="32" rx="16" fill="#181c2c" stroke="#2d344c"/>
  <text x="188" y="111" text-anchor="middle" fill="#00e5ff" font-family="Inter, Arial, sans-serif" font-size="13" font-weight="700">12 LANGUAGES · 100% LOCAL</text>

  <text x="76" y="190" fill="#f3f5fc" font-family="Inter, Arial, sans-serif" font-size="44" font-weight="900">Built for Global</text>
  <text x="76" y="244" fill="#f3f5fc" font-family="Inter, Arial, sans-serif" font-size="44" font-weight="900">YouTube Viewers.</text>
  <text x="76" y="298" fill="#00e5ff" font-family="Inter, Arial, sans-serif" font-size="44" font-weight="900">Zero API Keys.</text>

  <text x="76" y="348" fill="#94a3b8" font-family="Inter, Arial, sans-serif" font-size="18">Auto-detects your browser language or switch anytime in Settings.</text>

  <!-- 12 Language Pills Grid -->
  <rect x="76" y="388" width="166" height="44" rx="12" fill="#141826" stroke="#2b3148"/>
  <text x="159" y="415" text-anchor="middle" fill="#f3f5fc" font-family="Inter, Arial, sans-serif" font-size="13.5" font-weight="700"><tspan fill="#00e5ff">EN</tspan> · English</text>
  <rect x="256" y="388" width="166" height="44" rx="12" fill="#141826" stroke="#ff2e54" stroke-opacity="0.55"/>
  <text x="339" y="415" text-anchor="middle" fill="#f3f5fc" font-family="Inter, Arial, sans-serif" font-size="13.5" font-weight="700"><tspan fill="#ff5a78">PL</tspan> · Polski</text>
  <rect x="436" y="388" width="166" height="44" rx="12" fill="#141826" stroke="#2b3148"/>
  <text x="519" y="415" text-anchor="middle" fill="#f3f5fc" font-family="Inter, Arial, sans-serif" font-size="13.5" font-weight="700"><tspan fill="#00e5ff">ES</tspan> · Español</text>

  <rect x="76" y="446" width="166" height="44" rx="12" fill="#141826" stroke="#2b3148"/>
  <text x="159" y="473" text-anchor="middle" fill="#f3f5fc" font-family="Inter, Arial, sans-serif" font-size="13.5" font-weight="700"><tspan fill="#00e5ff">PT</tspan> · Português</text>
  <rect x="256" y="446" width="166" height="44" rx="12" fill="#141826" stroke="#2b3148"/>
  <text x="339" y="473" text-anchor="middle" fill="#f3f5fc" font-family="Inter, Arial, sans-serif" font-size="13.5" font-weight="700"><tspan fill="#00e5ff">DE</tspan> · Deutsch</text>
  <rect x="436" y="446" width="166" height="44" rx="12" fill="#141826" stroke="#2b3148"/>
  <text x="519" y="473" text-anchor="middle" fill="#f3f5fc" font-family="Inter, Arial, sans-serif" font-size="13.5" font-weight="700"><tspan fill="#00e5ff">FR</tspan> · Français</text>

  <rect x="76" y="504" width="166" height="44" rx="12" fill="#141826" stroke="#2b3148"/>
  <text x="159" y="531" text-anchor="middle" fill="#f3f5fc" font-family="Inter, Arial, sans-serif" font-size="13.5" font-weight="700"><tspan fill="#00e5ff">IT</tspan> · Italiano</text>
  <rect x="256" y="504" width="166" height="44" rx="12" fill="#141826" stroke="#2b3148"/>
  <text x="339" y="531" text-anchor="middle" fill="#f3f5fc" font-family="Inter, Arial, sans-serif" font-size="13.5" font-weight="700"><tspan fill="#00e5ff">JA</tspan> · 日本語</text>
  <rect x="436" y="504" width="166" height="44" rx="12" fill="#141826" stroke="#2b3148"/>
  <text x="519" y="531" text-anchor="middle" fill="#f3f5fc" font-family="Inter, Arial, sans-serif" font-size="13.5" font-weight="700"><tspan fill="#00e5ff">KO</tspan> · 한국어</text>

  <rect x="76" y="562" width="166" height="44" rx="12" fill="#141826" stroke="#2b3148"/>
  <text x="159" y="589" text-anchor="middle" fill="#f3f5fc" font-family="Inter, Arial, sans-serif" font-size="13.5" font-weight="700"><tspan fill="#00e5ff">ZH</tspan> · 简体中文</text>
  <rect x="256" y="562" width="166" height="44" rx="12" fill="#141826" stroke="#2b3148"/>
  <text x="339" y="589" text-anchor="middle" fill="#f3f5fc" font-family="Inter, Arial, sans-serif" font-size="13.5" font-weight="700"><tspan fill="#00e5ff">HI</tspan> · हिन्दी</text>
  <rect x="436" y="562" width="166" height="44" rx="12" fill="#141826" stroke="#2b3148"/>
  <text x="519" y="589" text-anchor="middle" fill="#f3f5fc" font-family="Inter, Arial, sans-serif" font-size="13.5" font-weight="700"><tspan fill="#00e5ff">ID</tspan> · Indonesia</text>

  <rect x="76" y="636" width="526" height="68" rx="16" fill="#101a21" stroke="#00e5ff" stroke-opacity="0.35"/>
  <text x="102" y="665" fill="#00e5ff" font-family="Inter, Arial, sans-serif" font-size="15" font-weight="800">Chrome Local Storage Only + JSON Backup</text>
  <text x="102" y="688" fill="#94a3b8" font-family="Inter, Arial, sans-serif" font-size="13">No accounts · No tracking servers · Export or reset your stats anytime</text>

  <!-- Right: Docked Chrome Side Panel + Lounge Architecture -->
  <rect x="688" y="56" width="516" height="688" rx="26" fill="#10131e" stroke="url(#accentGrad)" stroke-width="2"/>
  <text x="720" y="106" fill="#f3f5fc" font-family="Inter, Arial, sans-serif" font-size="20" font-weight="800">Side Panel Companion</text>
  <rect x="1044" y="82" width="128" height="32" rx="10" fill="#181c2c" stroke="#2c324a"/>
  <text x="1108" y="103" text-anchor="middle" fill="#cbd5e1" font-family="Inter, Arial, sans-serif" font-size="12.5" font-weight="700">Dashboard ↗</text>

  <!-- 3 Tabs -->
  <rect x="720" y="136" width="452" height="44" rx="12" fill="#161a28"/>
  <rect x="726" y="141" width="142" height="34" rx="9" fill="#23283d"/>
  <text x="797" y="163" text-anchor="middle" fill="#f3f5fc" font-family="Inter, Arial, sans-serif" font-size="13.5" font-weight="800">Live</text>
  <text x="946" y="163" text-anchor="middle" fill="#8e96b3" font-family="Inter, Arial, sans-serif" font-size="13.5" font-weight="700">Today</text>
  <text x="1096" y="163" text-anchor="middle" fill="#8e96b3" font-family="Inter, Arial, sans-serif" font-size="13.5" font-weight="700">Lounge</text>

  <!-- Live Telemetry Card -->
  <rect x="720" y="200" width="452" height="162" rx="16" fill="#141826" stroke="#272c40"/>
  <rect x="742" y="220" width="110" height="24" rx="12" fill="#0d2936"/>
  <text x="797" y="236" text-anchor="middle" fill="#00e5ff" font-family="Inter, Arial, sans-serif" font-size="12" font-weight="700">Tech &amp; Code</text>
  <rect x="1062" y="220" width="88" height="24" rx="12" fill="#103628"/>
  <text x="1106" y="236" text-anchor="middle" fill="#34d399" font-family="Inter, Arial, sans-serif" font-size="12" font-weight="800">S+ · 94/100</text>
  <text x="742" y="276" fill="#f3f5fc" font-family="Inter, Arial, sans-serif" font-size="17" font-weight="800">How Modern GPUs Compute Shaders</text>
  <text x="742" y="302" fill="#8e96b3" font-family="Inter, Arial, sans-serif" font-size="13">Branch Education</text>
  <text x="742" y="340" fill="#cbd5e1" font-family="Inter, Arial, sans-serif" font-size="13" font-weight="700">Finishes at 23:55</text>
  <text x="1044" y="340" fill="#00e5ff" font-family="Inter, Arial, sans-serif" font-size="13" font-weight="700">1.5x · 14:22 / 29:00</text>

  <!-- Metrics 2x2 -->
  <rect x="720" y="378" width="218" height="92" rx="14" fill="#141826" stroke="#272c40"/>
  <text x="742" y="408" fill="#8e96b3" font-family="Inter, Arial, sans-serif" font-size="12">Engagement</text>
  <text x="742" y="446" fill="#f3f5fc" font-family="Inter, Arial, sans-serif" font-size="24" font-weight="800">7.42%</text>
  <rect x="954" y="378" width="218" height="92" rx="14" fill="#141826" stroke="#272c40"/>
  <text x="976" y="408" fill="#8e96b3" font-family="Inter, Arial, sans-serif" font-size="12">Approval (RYD)</text>
  <text x="976" y="446" fill="#34d399" font-family="Inter, Arial, sans-serif" font-size="24" font-weight="800">98.7%</text>

  <!-- Future Lounge Preview -->
  <rect x="720" y="490" width="452" height="222" rx="16" fill="#141522" stroke="#30364c"/>
  <rect x="742" y="512" width="240" height="26" rx="13" fill="#0f2c3a"/>
  <text x="862" y="529" text-anchor="middle" fill="#00e5ff" font-family="Inter, Arial, sans-serif" font-size="11.5" font-weight="700">COMING SOON • ARCHITECTURE READY</text>
  <text x="742" y="570" fill="#f3f5fc" font-family="Inter, Arial, sans-serif" font-size="18" font-weight="800">TubePulse Lounge — Private Chat</text>
  <text x="742" y="604" fill="#94a3b8" font-family="Inter, Arial, sans-serif" font-size="13">✓ Per-video rooms synced with current Video ID</text>
  <text x="742" y="632" fill="#94a3b8" font-family="Inter, Arial, sans-serif" font-size="13">✓ Share Wrapped badges &amp; timestamp reactions</text>
  <text x="742" y="660" fill="#94a3b8" font-family="Inter, Arial, sans-serif" font-size="13">✓ End-to-end encrypted rooms for friends</text>
  <text x="742" y="694" fill="#646c88" font-family="Inter, Arial, sans-serif" font-size="12">Chrome Side Panel · Edge Side Panel · Firefox Sidebar</text>
</svg>`;

// 4. Small Promo Tile (440x280)
const promoSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="440" height="280" viewBox="0 0 440 280">
  <defs>
    <linearGradient id="accentGrad" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#ff2e54"/>
      <stop offset="100%" stop-color="#00e5ff"/>
    </linearGradient>
    <radialGradient id="glow1" cx="0.2" cy="0.2" r="0.7">
      <stop offset="0%" stop-color="#ff2e54" stop-opacity="0.32"/>
      <stop offset="100%" stop-color="#090a0f" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="glow2" cx="0.85" cy="0.85" r="0.7">
      <stop offset="0%" stop-color="#00e5ff" stop-opacity="0.26"/>
      <stop offset="100%" stop-color="#090a0f" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="440" height="280" fill="#090a0f"/>
  <rect width="440" height="280" fill="url(#glow1)"/>
  <rect width="440" height="280" fill="url(#glow2)"/>
  <rect x="16" y="16" width="408" height="248" rx="22" fill="none" stroke="#ffffff" stroke-opacity="0.12" stroke-width="1.5"/>

  <!-- Logo Icon -->
  <rect x="44" y="54" width="68" height="68" rx="18" fill="#131724" stroke="url(#accentGrad)" stroke-width="2.5"/>
  <path d="M55 90 H64 L69 75 L76 104 L83 70 L90 95 L95 85 H103" stroke="url(#accentGrad)" stroke-width="4.2" fill="none" stroke-linecap="round" stroke-linejoin="round"/>

  <text x="128" y="86" fill="#f3f5fc" font-family="Inter, Arial, sans-serif" font-size="34" font-weight="900">TubePulse</text>
  <text x="130" y="114" fill="#00e5ff" font-family="Inter, Arial, sans-serif" font-size="13.5" font-weight="700">YOUTUBE STATS &amp; TELEMETRY</text>

  <rect x="44" y="152" width="112" height="30" rx="15" fill="#171b28" stroke="#2d3348"/>
  <text x="61" y="171" fill="#f3f5fc" font-family="Inter, Arial, sans-serif" font-size="12" font-weight="700">Dislike Ratio</text>

  <rect x="166" y="152" width="112" height="30" rx="15" fill="#171b28" stroke="#2d3348"/>
  <text x="184" y="171" fill="#00e5ff" font-family="Inter, Arial, sans-serif" font-size="12" font-weight="700">Time Saved</text>

  <rect x="288" y="152" width="108" height="30" rx="15" fill="#171b28" stroke="#2d3348"/>
  <text x="313" y="171" fill="#ff5a78" font-family="Inter, Arial, sans-serif" font-size="12" font-weight="700">Wrapped</text>

  <text x="46" y="226" fill="#949cb8" font-family="Inter, Arial, sans-serif" font-size="13.5">Live video health, heatmaps &amp; watch analytics — 100% local.</text>
</svg>`;

// 5. Marquee Promo Tile (1400x560)
const marqueeSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="1400" height="560" viewBox="0 0 1400 560">
  <defs>
    <linearGradient id="accentGrad" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#ff2e54"/>
      <stop offset="100%" stop-color="#00e5ff"/>
    </linearGradient>
    <radialGradient id="glow1" cx="0.18" cy="0.2" r="0.6">
      <stop offset="0%" stop-color="#ff2e54" stop-opacity="0.28"/>
      <stop offset="100%" stop-color="#090a0f" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="glow2" cx="0.85" cy="0.85" r="0.6">
      <stop offset="0%" stop-color="#00e5ff" stop-opacity="0.22"/>
      <stop offset="100%" stop-color="#090a0f" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="1400" height="560" fill="#090a0f"/>
  <rect width="1400" height="560" fill="url(#glow1)"/>
  <rect width="1400" height="560" fill="url(#glow2)"/>

  <!-- Left Brand & Value Prop -->
  <rect x="76" y="72" width="76" height="76" rx="20" fill="#131724" stroke="url(#accentGrad)" stroke-width="3"/>
  <path d="M90 112 H101 L107 94 L115 130 L123 89 L131 118 L137 105 H144" stroke="url(#accentGrad)" stroke-width="4.8" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
  <text x="172" y="108" fill="#f3f5fc" font-family="Inter, Arial, sans-serif" font-size="38" font-weight="900">TubePulse</text>
  <text x="174" y="138" fill="#00e5ff" font-family="Inter, Arial, sans-serif" font-size="16" font-weight="700">YOUTUBE STATS &amp; LIVE TELEMETRY</text>

  <text x="76" y="234" fill="#f3f5fc" font-family="Inter, Arial, sans-serif" font-size="48" font-weight="900">The Ultimate YouTube</text>
  <text x="76" y="292" fill="#f3f5fc" font-family="Inter, Arial, sans-serif" font-size="48" font-weight="900">Stats &amp; Telemetry Cockpit.</text>
  <text x="76" y="348" fill="#94a3b8" font-family="Inter, Arial, sans-serif" font-size="22" font-weight="500">Video health grades, dislike ratios, playback time saved, 16-week</text>
  <text x="76" y="378" fill="#94a3b8" font-family="Inter, Arial, sans-serif" font-size="22" font-weight="500">heatmaps &amp; Wrapped PNG cards — 100% local with zero API keys.</text>

  <rect x="76" y="424" width="166" height="44" rx="22" fill="#171b28" stroke="#2d3348"/>
  <text x="159" y="452" text-anchor="middle" fill="#f3f5fc" font-family="Inter, Arial, sans-serif" font-size="16" font-weight="700">Dislike Ratio</text>

  <rect x="256" y="424" width="166" height="44" rx="22" fill="#171b28" stroke="#2d3348"/>
  <text x="339" y="452" text-anchor="middle" fill="#00e5ff" font-family="Inter, Arial, sans-serif" font-size="16" font-weight="700">Time Saved</text>

  <rect x="436" y="424" width="190" height="44" rx="22" fill="#171b28" stroke="#2d3348"/>
  <text x="531" y="452" text-anchor="middle" fill="#ff5a78" font-family="Inter, Arial, sans-serif" font-size="16" font-weight="700">Wrapped PNG</text>

  <rect x="640" y="424" width="166" height="44" rx="22" fill="#171b28" stroke="#2d3348"/>
  <text x="723" y="452" text-anchor="middle" fill="#34d399" font-family="Inter, Arial, sans-serif" font-size="16" font-weight="700">100% Local</text>

  <!-- Right Telemetry Preview Card -->
  <rect x="876" y="56" width="452" height="448" rx="24" fill="#0e111b" stroke="url(#accentGrad)" stroke-width="2.2"/>
  <circle cx="914" cy="100" r="8" fill="#ff2e54"/>
  <text x="934" y="107" fill="#f3f5fc" font-family="Inter, Arial, sans-serif" font-size="21" font-weight="800">TubePulse Live</text>
  <rect x="1186" y="84" width="108" height="30" rx="15" fill="#103628" stroke="#22c55e" stroke-opacity="0.5"/>
  <text x="1240" y="104" text-anchor="middle" fill="#34d399" font-family="Inter, Arial, sans-serif" font-size="15" font-weight="800">S+ · 94</text>

  <rect x="908" y="138" width="388" height="72" rx="14" fill="#1a1423" stroke="#39263a"/>
  <text x="930" y="168" fill="#949cb8" font-family="Inter, Arial, sans-serif" font-size="15">Finishes at: <tspan fill="#ffffff" font-weight="800">23:55</tspan>   Saved: <tspan fill="#00e5ff" font-weight="800">+5m 14s</tspan></text>
  <rect x="930" y="180" width="52" height="20" rx="6" fill="#12141e"/><text x="956" y="194" text-anchor="middle" fill="#949cb8" font-family="Inter, Arial, sans-serif" font-size="12" font-weight="700">1x</text>
  <rect x="990" y="180" width="60" height="20" rx="6" fill="#ff2e54"/><text x="1020" y="194" text-anchor="middle" fill="#ffffff" font-family="Inter, Arial, sans-serif" font-size="12" font-weight="800">1.5x</text>
  <rect x="1058" y="180" width="52" height="20" rx="6" fill="#12141e"/><text x="1084" y="194" text-anchor="middle" fill="#949cb8" font-family="Inter, Arial, sans-serif" font-size="12" font-weight="700">2x</text>

  <rect x="908" y="226" width="186" height="106" rx="14" fill="#161a28" stroke="#262c40"/>
  <text x="926" y="254" fill="#8e96b3" font-family="Inter, Arial, sans-serif" font-size="13.5">Approval (RYD)</text>
  <text x="926" y="294" fill="#f3f5fc" font-family="Inter, Arial, sans-serif" font-size="30" font-weight="800">98.7%</text>
  <rect x="926" y="308" width="150" height="6" rx="3" fill="#22c55e"/>

  <rect x="1110" y="226" width="186" height="106" rx="14" fill="#161a28" stroke="#262c40"/>
  <text x="1128" y="254" fill="#8e96b3" font-family="Inter, Arial, sans-serif" font-size="13.5">Velocity</text>
  <text x="1128" y="294" fill="#00e5ff" font-family="Inter, Arial, sans-serif" font-size="28" font-weight="800">168K / d</text>
  <text x="1128" y="318" fill="#8e96b3" font-family="Inter, Arial, sans-serif" font-size="12.5">7.42% engagement</text>

  <rect x="908" y="350" width="388" height="122" rx="14" fill="#121521" stroke="#262c40"/>
  <text x="930" y="380" fill="#8e96b3" font-family="Inter, Arial, sans-serif" font-size="13.5" font-weight="700">PERSONAL WATCH ANALYTICS</text>
  <text x="930" y="416" fill="#f3f5fc" font-family="Inter, Arial, sans-serif" font-size="23" font-weight="800">48h 22m watched · 19d streak</text>
  <text x="930" y="448" fill="#00e5ff" font-family="Inter, Arial, sans-serif" font-size="16" font-weight="700">+19h 23m saved at 1.40x avg speed</text>
</svg>`;

const jobs = [
  { name: 'screenshot-1-dashboard', svg: dashboardSvg, w: 1280, h: 800 },
  { name: 'screenshot-2-overlay', svg: overlaySvg, w: 1280, h: 800 },
  { name: 'screenshot-3-wrapped', svg: wrappedSvg, w: 1280, h: 800 },
  { name: 'screenshot-4-popup', svg: popupSvg, w: 1280, h: 800 },
  { name: 'screenshot-5-sidepanel-i18n', svg: sidePanelI18nSvg, w: 1280, h: 800 },
  { name: 'promo-small-440x280', svg: promoSvg, w: 440, h: 280 },
  { name: 'promo-marquee-1400x560', svg: marqueeSvg, w: 1400, h: 560 }
];

for (const job of jobs) {
  const svgPath = resolve(svgDir, `${job.name}.svg`);
  const tmpPng = resolve(svgDir, `${job.name}.raw.png`);
  const finalPng = resolve(assetsDir, `${job.name}.png`);

  writeFileSync(svgPath, job.svg, 'utf8');
  execFileSync('/opt/homebrew/bin/rsvg-convert', [
    '-w',
    String(job.w),
    '-h',
    String(job.h),
    svgPath,
    '-o',
    tmpPng
  ]);
  // Strip alpha channel to 24-bit opaque PNG required by Chrome Web Store
  execFileSync('/opt/homebrew/bin/magick', [
    tmpPng,
    '-background',
    '#090a0f',
    '-alpha',
    'remove',
    '-alpha',
    'off',
    `PNG24:${finalPng}`
  ]);
  rmSync(tmpPng, { force: true });
}

cpSync(resolve(rootDir, 'public/icons/icon128.png'), resolve(assetsDir, 'icon-128.png'));
console.log('Generated Chrome Web Store assets in store-assets/');
