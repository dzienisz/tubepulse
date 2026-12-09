import { execFile } from 'node:child_process';
import { mkdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);

const rootDir = resolve(import.meta.dirname, '..');
const scenesDir = resolve(rootDir, 'store-assets/nano-scenes');
const outPath = resolve(rootDir, 'store-assets/tubepulse-promo.mp4');

const bgVideoPath = '/tmp/tp-bg-cinema.mp4';
const hudDir = '/tmp/tp-hud-frames';
const wavPath = '/tmp/tp-cinema-audio.wav';

const FPS = 30;
const DURATION_SEC = 27.0;
const TOTAL_FRAMES = Math.round(FPS * DURATION_SEC); // 810
const WIDTH = 1920;
const HEIGHT = 1080;

const clamp01 = (v) => Math.max(0, Math.min(1, v));
const lerp = (a, b, t) => a + (b - a) * t;
const easeOutCubic = (t) => 1 - Math.pow(1 - clamp01(t), 3);
const easeOutExpo = (t) => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * clamp01(t)));

function sceneAlpha(t, start, end, fadeIn = 0.4, fadeOut = 0.4) {
  if (t < start || t > end) return 0;
  const a = fadeIn > 0 ? clamp01((t - start) / fadeIn) : 1;
  const b = fadeOut > 0 ? clamp01((end - t) / fadeOut) : 1;
  return Math.min(a, b);
}

/**
 * Generates a 27s stereo 44.1kHz cinematic electronic trailer soundtrack
 * with warm synth pads, 124 BPM pulse bass, 16th-note stereo arp, risers, and cut impacts.
 */
function generateCinemaSoundtrack(filePath) {
  const sampleRate = 44100;
  const numChannels = 2;
  const totalSamples = Math.floor(DURATION_SEC * sampleRate);

  const chords = [
    { root: 110.0, notes: [220.0, 261.63, 329.63, 392.0, 493.88] }, // Am9 (0-4.5)
    { root: 87.31, notes: [174.61, 220.0, 261.63, 329.63, 392.0] }, // Fmaj7 (4.5-9.5)
    { root: 130.81, notes: [196.0, 246.94, 293.66, 329.63, 392.0] }, // Cmaj7 (9.5-13.5)
    { root: 82.41, notes: [164.81, 246.94, 293.66, 392.0, 493.88] }, // Em7 (13.5-18.5)
    { root: 98.0, notes: [196.0, 246.94, 293.66, 329.63, 440.0] }, // G6 (18.5-23.0)
    { root: 110.0, notes: [220.0, 261.63, 329.63, 440.0, 523.25] } // Am add9 finale (23-27)
  ];
  const cutTimes = [4.5, 9.5, 13.5, 18.5, 23.0];
  const beatDur = 60 / 124; // ~0.4838s

  const left = new Float32Array(totalSamples);
  const right = new Float32Array(totalSamples);
  let lpNoise = 0;

  for (let i = 0; i < totalSamples; i++) {
    const t = i / sampleRate;
    let cIdx = 0;
    if (t >= 23.0) cIdx = 5;
    else if (t >= 18.5) cIdx = 4;
    else if (t >= 13.5) cIdx = 3;
    else if (t >= 9.5) cIdx = 2;
    else if (t >= 4.5) cIdx = 1;
    const chord = chords[cIdx];

    // 1. Wide warm pad
    let padL = 0;
    let padR = 0;
    for (let c = 0; c < chord.notes.length; c++) {
      const f = chord.notes[c];
      const detune = 1 + (c - 2) * 0.0021;
      const pan = c / (chord.notes.length - 1);
      const voice = Math.sin(2 * Math.PI * f * detune * t) * 0.095;
      padL += voice * (1.1 - pan * 0.45);
      padR += voice * (0.65 + pan * 0.45);
    }

    // 2. Driving 124 BPM sub-bass pulse + soft kick
    const beatPos = t % beatDur;
    const eighthPos = t % (beatDur * 0.5);
    let bass = 0;
    let kick = 0;
    if (t > 0.8 && t < DURATION_SEC - 1.5) {
      const bassEnv = Math.exp(-eighthPos * 6.5) * 0.22;
      bass = Math.sin(2 * Math.PI * chord.root * t) * bassEnv;

      if (beatPos < 0.2) {
        const kEnv = Math.exp(-beatPos * 19);
        const kFreq = 46 + 85 * Math.exp(-beatPos * 34);
        kick = Math.sin(2 * Math.PI * kFreq * beatPos) * kEnv * 0.3;
      }
    }

    // 3. Shimmering stereo 16th-note arpeggio (scenes 2-5)
    let arpL = 0;
    let arpR = 0;
    if (t >= 4.3 && t <= 23.4) {
      const stepDur = beatDur * 0.25;
      const stepIdx = Math.floor(t / stepDur);
      const stepT = t % stepDur;
      const noteFreq = chord.notes[stepIdx % chord.notes.length] * 2;
      const env = Math.exp(-stepT * 14) * 0.065;
      const tone = Math.sin(2 * Math.PI * noteFreq * stepT);
      const pan = stepIdx % 2 === 0 ? 0.78 : 0.22;
      arpL = tone * env * (1 - pan * 0.5);
      arpR = tone * env * (0.5 + pan * 0.5);
    }

    // 4. White-noise risers before cuts + sub-bass impacts on cuts
    const rand = Math.sin(i * 12.9898 + 78.233) * 43758.5453;
    const white = (rand - Math.floor(rand)) * 2 - 1;
    lpNoise = lpNoise * 0.92 + white * 0.08;

    let fxL = 0;
    let fxR = 0;
    for (const ct of cutTimes) {
      const pre = ct - t;
      if (pre > 0 && pre < 1.15) {
        const rise = Math.pow(1 - pre / 1.15, 2.2);
        fxL += (lpNoise * 0.22 + white * 0.05 * rise) * rise;
        fxR += (lpNoise * 0.22 + white * 0.05 * rise) * rise;
      }
      const post = t - ct;
      if (post >= 0 && post < 0.75) {
        const boomEnv = Math.exp(-post * 5.2);
        const boomFreq = 42 + 45 * Math.exp(-post * 12);
        const boom = Math.sin(2 * Math.PI * boomFreq * post) * boomEnv * 0.36;
        fxL += boom;
        fxR += boom;
      }
    }

    const fadeIn = clamp01(t / 0.7);
    const fadeOut = clamp01((DURATION_SEC - t) / 1.5);
    const master = fadeIn * fadeOut * 0.88;

    left[i] = Math.tanh((padL + bass + kick + arpL + fxL) * master);
    right[i] = Math.tanh((padR + bass + kick + arpR + fxR) * master);
  }

  const dataBytes = totalSamples * numChannels * 2;
  const buf = Buffer.alloc(44 + dataBytes);
  buf.write('RIFF', 0);
  buf.writeUInt32LE(36 + dataBytes, 4);
  buf.write('WAVE', 8);
  buf.write('fmt ', 12);
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20);
  buf.writeUInt16LE(numChannels, 22);
  buf.writeUInt32LE(sampleRate, 24);
  buf.writeUInt32LE(sampleRate * numChannels * 2, 28);
  buf.writeUInt16LE(numChannels * 2, 32);
  buf.writeUInt16LE(16, 34);
  buf.write('data', 36);
  buf.writeUInt32LE(dataBytes, 40);

  let off = 44;
  for (let i = 0; i < totalSamples; i++) {
    buf.writeInt16LE(Math.round(Math.max(-1, Math.min(1, left[i])) * 30500), off);
    buf.writeInt16LE(Math.round(Math.max(-1, Math.min(1, right[i])) * 30500), off + 2);
    off += 4;
  }
  writeFileSync(filePath, buf);
}

/**
 * Step 1: Build seamless 27.0s 1920x1080 background cinema track from the 6 Nano Banana scenes
 */
async function buildCinemaBackground() {
  const clips = [
    {
      file: resolve(scenesDir, 'scene-1.png'),
      dur: 5.1,
      zoomExpr: "1.0+0.09*(on/153)",
      xExpr: "iw/2-(iw/zoom/2)",
      yExpr: "ih/2-(ih/zoom/2)"
    },
    {
      file: resolve(scenesDir, 'scene-2.png'),
      dur: 5.6,
      zoomExpr: "1.03+0.08*(on/168)",
      xExpr: "iw/2-(iw/zoom/2)+on*0.25",
      yExpr: "ih/2-(ih/zoom/2)"
    },
    {
      file: resolve(scenesDir, 'scene-3.png'),
      dur: 4.6,
      zoomExpr: "1.11-0.09*(on/138)",
      xExpr: "iw/2-(iw/zoom/2)",
      yExpr: "ih/2-(ih/zoom/2)"
    },
    {
      file: resolve(scenesDir, 'scene-4.png'),
      dur: 5.6,
      zoomExpr: "1.02+0.09*(on/168)",
      xExpr: "iw/2-(iw/zoom/2)-on*0.2",
      yExpr: "ih/2-(ih/zoom/2)"
    },
    {
      file: resolve(scenesDir, 'scene-5.png'),
      dur: 5.1,
      zoomExpr: "1.10-0.08*(on/153)",
      xExpr: "iw/2-(iw/zoom/2)",
      yExpr: "ih/2-(ih/zoom/2)"
    },
    {
      file: resolve(scenesDir, 'scene-6.png'),
      dur: 4.0,
      zoomExpr: "1.0+0.07*(on/120)",
      xExpr: "iw/2-(iw/zoom/2)",
      yExpr: "ih/2-(ih/zoom/2)"
    }
  ];

  const args = ['-y'];
  for (const c of clips) {
    args.push('-i', c.file);
  }

  const filterParts = clips.map((c, idx) => {
    const frames = Math.round(c.dur * FPS);
    return `[${idx}:v]scale=2880:1620:force_original_aspect_ratio=increase,crop=2880:1620,zoompan=z='${c.zoomExpr}':x='${c.xExpr}':y='${c.yExpr}':d=${frames}:s=1920x1080:fps=${FPS},format=yuv420p[v${idx}]`;
  });

  // Chain 5 xfade transitions (0.6s each): offsets 4.5, 9.5, 13.5, 18.5, 23.0 -> exact 27.0s
  filterParts.push(
    `[v0][v1]xfade=transition=smoothleft:duration=0.6:offset=4.5[xf1]`,
    `[xf1][v2]xfade=transition=fade:duration=0.6:offset=9.5[xf2]`,
    `[xf2][v3]xfade=transition=dissolve:duration=0.6:offset=13.5[xf3]`,
    `[xf3][v4]xfade=transition=smoothright:duration=0.6:offset=18.5[xf4]`,
    `[xf4][v5]xfade=transition=fade:duration=0.6:offset=23.0[vout]`
  );

  args.push(
    '-filter_complex',
    filterParts.join(';'),
    '-map',
    '[vout]',
    '-c:v',
    'libx264',
    '-preset',
    'fast',
    '-crf',
    '15',
    '-pix_fmt',
    'yuv420p',
    bgVideoPath
  );

  await execFileAsync('/opt/homebrew/bin/ffmpeg', args);
}

/**
 * Transparent kinetic HUD overlay for each frame (1920x1080)
 */
function buildHudSvg(frameIdx) {
  const t = frameIdx / FPS;
  const layers = [];

  // Scene 1 (0.0 - 4.5s): Brand Reveal framed cleanly around center 3D glass emblem
  if (t <= 4.6) {
    const a = sceneAlpha(t, 0.0, 4.5, 0.35, 0.45);
    const titleY = lerp(30, 0, easeOutCubic(clamp01((t - 0.35) / 0.7)));
    const subA = easeOutCubic(clamp01((t - 0.85) / 0.6));
    const pillA = easeOutCubic(clamp01((t - 1.3) / 0.6));
    layers.push(`
    <g opacity="${a.toFixed(3)}">
      <rect x="0" y="0" width="1920" height="200" fill="url(#topVignette)"/>
      <rect x="0" y="690" width="1920" height="390" fill="url(#bottomVignette)"/>
      <text x="960" y="102" text-anchor="middle" fill="#00e5ff" font-family="Inter, Arial, sans-serif" font-size="22" font-weight="800" letter-spacing="5">INTRODUCING</text>
      <g transform="translate(0, ${titleY.toFixed(1)})">
        <text x="960" y="835" text-anchor="middle" fill="#f8fafc" font-family="Inter, Arial, sans-serif" font-size="96" font-weight="900" letter-spacing="-2">TubePulse</text>
      </g>
      <text x="960" y="895" text-anchor="middle" fill="#cbd5e1" font-family="Inter, Arial, sans-serif" font-size="30" font-weight="600" opacity="${subA.toFixed(3)}">
        Your YouTube Stats &amp; Live Telemetry, Reimagined
      </text>
      <g opacity="${pillA.toFixed(3)}">
        <rect x="615" y="936" width="210" height="48" rx="24" fill="#0d1018" fill-opacity="0.88" stroke="#00e5ff" stroke-opacity="0.45" stroke-width="1.5"/>
        <text x="720" y="966" text-anchor="middle" fill="#00e5ff" font-family="Inter, Arial, sans-serif" font-size="19" font-weight="700">100% Local</text>
        <rect x="845" y="936" width="230" height="48" rx="24" fill="#0d1018" fill-opacity="0.88" stroke="#ffffff" stroke-opacity="0.25" stroke-width="1.5"/>
        <text x="960" y="966" text-anchor="middle" fill="#f8fafc" font-family="Inter, Arial, sans-serif" font-size="19" font-weight="700">Zero API Keys</text>
        <rect x="1095" y="936" width="210" height="48" rx="24" fill="#0d1018" fill-opacity="0.88" stroke="#ff2e54" stroke-opacity="0.5" stroke-width="1.5"/>
        <text x="1200" y="966" text-anchor="middle" fill="#ff5a78" font-family="Inter, Arial, sans-serif" font-size="19" font-weight="700">Chrome MV3</text>
      </g>
    </g>`);
  }

  // Scene 2 (4.4 - 9.6s): Live Video Telemetry (Left-third clean HUD, right 3D display untouched)
  if (t >= 4.4 && t <= 9.6) {
    const lt = t - 4.4;
    const a = sceneAlpha(t, 4.4, 9.6, 0.4, 0.45);
    const slideX = lerp(-50, 0, easeOutCubic(clamp01(lt / 0.65)));
    const barW = Math.round(lerp(0, 396, easeOutExpo(clamp01((lt - 0.6) / 1.4))));
    layers.push(`
    <g opacity="${a.toFixed(3)}">
      <rect x="0" y="0" width="960" height="1080" fill="url(#leftVignette)"/>
      <g transform="translate(${slideX.toFixed(1)}, 0)">
        <text x="96" y="180" fill="#00e5ff" font-family="Inter, Arial, sans-serif" font-size="20" font-weight="800" letter-spacing="3">01 · LIVE VIDEO TELEMETRY</text>
        <text x="96" y="252" fill="#f8fafc" font-family="Inter, Arial, sans-serif" font-size="56" font-weight="900">Instant Video Health</text>
        <text x="96" y="316" fill="#f8fafc" font-family="Inter, Arial, sans-serif" font-size="56" font-weight="900">&amp; Dislike Ratio.</text>
        <text x="96" y="372" fill="#cbd5e1" font-family="Inter, Arial, sans-serif" font-size="23" font-weight="500">Isolated Shadow DOM card right beside the player.</text>

        <rect x="96" y="426" width="460" height="140" rx="22" fill="#0c0e16" fill-opacity="0.86" stroke="#2c334a" stroke-width="1.5"/>
        <text x="128" y="468" fill="#94a3b8" font-family="Inter, Arial, sans-serif" font-size="18" font-weight="700">HEALTH GRADE &amp; VELOCITY</text>
        <text x="128" y="528" fill="#34d399" font-family="Inter, Arial, sans-serif" font-size="48" font-weight="900">S+ · 94</text>
        <text x="328" y="528" fill="#00e5ff" font-family="Inter, Arial, sans-serif" font-size="32" font-weight="800">168K / day</text>

        <rect x="96" y="592" width="460" height="150" rx="22" fill="#0c0e16" fill-opacity="0.86" stroke="#2c334a" stroke-width="1.5"/>
        <text x="128" y="636" fill="#94a3b8" font-family="Inter, Arial, sans-serif" font-size="18" font-weight="700">RETURN YOUTUBE DISLIKE APPROVAL</text>
        <text x="128" y="692" fill="#f8fafc" font-family="Inter, Arial, sans-serif" font-size="42" font-weight="900">98.7% Positive</text>
        <rect x="128" y="712" width="396" height="10" rx="5" fill="#ef4444" fill-opacity="0.35"/>
        <rect x="128" y="712" width="${barW}" height="10" rx="5" fill="#22c55e"/>

        <rect x="96" y="768" width="460" height="72" rx="18" fill="#0c0e16" fill-opacity="0.86" stroke="#2c334a" stroke-width="1.5"/>
        <text x="128" y="812" fill="#cbd5e1" font-family="Inter, Arial, sans-serif" font-size="20" font-weight="600">
          This channel: <tspan fill="#ffffff" font-weight="800">6h 18m (14 videos)</tspan>
        </text>
      </g>
    </g>`);
  }

  // Scene 3 (9.4 - 13.6s): Playback Speed & Time Saved (Left-third HUD, right 3D crystal prism untouched)
  if (t >= 9.4 && t <= 13.6) {
    const lt = t - 9.4;
    const a = sceneAlpha(t, 9.4, 13.6, 0.4, 0.45);
    const slideX = lerp(-50, 0, easeOutCubic(clamp01(lt / 0.6)));
    const switched = lt >= 1.5;
    const savedSec = Math.round(lerp(0, 314, easeOutCubic(clamp01((lt - 0.8) / 2.0))));
    const savedStr = `+${Math.floor(savedSec / 60)}m ${String(savedSec % 60).padStart(2, '0')}s`;
    layers.push(`
    <g opacity="${a.toFixed(3)}">
      <rect x="0" y="0" width="960" height="1080" fill="url(#leftVignette)"/>
      <g transform="translate(${slideX.toFixed(1)}, 0)">
        <text x="96" y="190" fill="#ff5a78" font-family="Inter, Arial, sans-serif" font-size="20" font-weight="800" letter-spacing="3">02 · PLAYBACK INTELLIGENCE</text>
        <text x="96" y="264" fill="#f8fafc" font-family="Inter, Arial, sans-serif" font-size="58" font-weight="900">Watch Smarter.</text>
        <text x="96" y="330" fill="#00e5ff" font-family="Inter, Arial, sans-serif" font-size="58" font-weight="900">Save Real Hours.</text>

        <rect x="96" y="396" width="500" height="180" rx="24" fill="#0c0e16" fill-opacity="0.88" stroke="url(#accentGrad)" stroke-width="1.8"/>
        <text x="132" y="446" fill="#94a3b8" font-family="Inter, Arial, sans-serif" font-size="19" font-weight="700">LIVE CLOCK &amp; TIME SAVED</text>
        <text x="132" y="514" fill="#f8fafc" font-family="Inter, Arial, sans-serif" font-size="44" font-weight="900">
          Ends ${switched ? '23:55' : '00:12'}   <tspan fill="#00e5ff">${savedStr}</tspan>
        </text>

        <!-- Speed Pills -->
        <rect x="96" y="612" width="110" height="58" rx="14" fill="${switched ? '#121521' : '#ff2e54'}" fill-opacity="0.92" stroke="#2d344d"/>
        <text x="151" y="649" text-anchor="middle" fill="${switched ? '#94a3b8' : '#ffffff'}" font-family="Inter, Arial, sans-serif" font-size="23" font-weight="800">1.0x</text>

        <rect x="222" y="612" width="110" height="58" rx="14" fill="${switched ? '#ff2e54' : '#121521'}" fill-opacity="0.95" stroke="${switched ? '#ff2e54' : '#2d344d'}"/>
        <text x="277" y="649" text-anchor="middle" fill="${switched ? '#ffffff' : '#94a3b8'}" font-family="Inter, Arial, sans-serif" font-size="23" font-weight="800">1.5x</text>

        <rect x="348" y="612" width="110" height="58" rx="14" fill="#121521" fill-opacity="0.92" stroke="#2d344d"/>
        <text x="403" y="649" text-anchor="middle" fill="#94a3b8" font-family="Inter, Arial, sans-serif" font-size="23" font-weight="800">1.75x</text>

        <rect x="474" y="612" width="110" height="58" rx="14" fill="#121521" fill-opacity="0.92" stroke="#2d344d"/>
        <text x="529" y="649" text-anchor="middle" fill="#94a3b8" font-family="Inter, Arial, sans-serif" font-size="23" font-weight="800">2.0x</text>

        <text x="96" y="742" fill="#cbd5e1" font-family="Inter, Arial, sans-serif" font-size="22" font-weight="600">
          Only active playback is counted — never pauses or scrubbing.
        </text>
      </g>
    </g>`);
  }

  // Scene 4 (13.4 - 18.6s): Dashboard Analytics (Top-left clean HUD over 3D heatmap & bars sculpture)
  if (t >= 13.4 && t <= 18.6) {
    const lt = t - 13.4;
    const a = sceneAlpha(t, 13.4, 18.6, 0.4, 0.45);
    const kpiP = easeOutCubic(clamp01(lt / 1.3));
    const hrs = Math.round(lerp(0, 48, kpiP));
    const saved = Math.round(lerp(0, 19, kpiP));
    const vids = Math.round(lerp(0, 342, kpiP));
    const streak = Math.round(lerp(0, 19, kpiP));
    layers.push(`
    <g opacity="${a.toFixed(3)}">
      <rect x="0" y="0" width="1920" height="440" fill="url(#topVignette)"/>
      <text x="96" y="112" fill="#00e5ff" font-family="Inter, Arial, sans-serif" font-size="20" font-weight="800" letter-spacing="3">03 · FULL ANALYTICS DASHBOARD</text>
      <text x="96" y="176" fill="#f8fafc" font-family="Inter, Arial, sans-serif" font-size="54" font-weight="900">16-Week Heatmap, Chronotype &amp; Shorts Split</text>

      <!-- 4 Floating Glass KPI Pills across top -->
      <rect x="96" y="218" width="380" height="122" rx="20" fill="#0c0e16" fill-opacity="0.86" stroke="#2c334a" stroke-width="1.5"/>
      <text x="126" y="256" fill="#94a3b8" font-family="Inter, Arial, sans-serif" font-size="17" font-weight="700">TOTAL WATCH TIME</text>
      <text x="126" y="310" fill="#f8fafc" font-family="Inter, Arial, sans-serif" font-size="42" font-weight="900">${hrs}h 22m</text>

      <rect x="502" y="218" width="380" height="122" rx="20" fill="#0c0e16" fill-opacity="0.86" stroke="#2c334a" stroke-width="1.5"/>
      <text x="532" y="256" fill="#94a3b8" font-family="Inter, Arial, sans-serif" font-size="17" font-weight="700">TIME SAVED AT 1.40x</text>
      <text x="532" y="310" fill="#00e5ff" font-family="Inter, Arial, sans-serif" font-size="42" font-weight="900">+${saved}h 23m</text>

      <rect x="908" y="218" width="380" height="122" rx="20" fill="#0c0e16" fill-opacity="0.86" stroke="#2c334a" stroke-width="1.5"/>
      <text x="938" y="256" fill="#94a3b8" font-family="Inter, Arial, sans-serif" font-size="17" font-weight="700">VIDEOS &amp; SHORTS</text>
      <text x="938" y="310" fill="#f8fafc" font-family="Inter, Arial, sans-serif" font-size="42" font-weight="900">${vids} <tspan font-size="22" fill="#94a3b8">(82% / 18%)</tspan></text>

      <rect x="1314" y="218" width="340" height="122" rx="20" fill="#0c0e16" fill-opacity="0.86" stroke="#ff2e54" stroke-opacity="0.45" stroke-width="1.5"/>
      <text x="1344" y="256" fill="#94a3b8" font-family="Inter, Arial, sans-serif" font-size="17" font-weight="700">ACTIVE STREAK</text>
      <text x="1344" y="310" fill="#ff5a78" font-family="Inter, Arial, sans-serif" font-size="42" font-weight="900">${streak} days</text>
    </g>`);
  }

  // Scene 5 (18.4 - 23.1s): Wrapped PNG + Side Panel (Left-third HUD over holographic card on right)
  if (t >= 18.4 && t <= 23.1) {
    const lt = t - 18.4;
    const a = sceneAlpha(t, 18.4, 23.1, 0.4, 0.45);
    const slideX = lerp(-45, 0, easeOutCubic(clamp01(lt / 0.65)));
    layers.push(`
    <g opacity="${a.toFixed(3)}">
      <rect x="0" y="0" width="960" height="1080" fill="url(#leftVignette)"/>
      <g transform="translate(${slideX.toFixed(1)}, 0)">
        <text x="96" y="190" fill="#00e5ff" font-family="Inter, Arial, sans-serif" font-size="20" font-weight="800" letter-spacing="3">04 · WRAPPED STUDIO &amp; SIDE PANEL</text>
        <text x="96" y="264" fill="#f8fafc" font-family="Inter, Arial, sans-serif" font-size="56" font-weight="900">Shareable Wrapped</text>
        <text x="96" y="330" fill="#f8fafc" font-family="Inter, Arial, sans-serif" font-size="56" font-weight="900">&amp; Chrome Side Panel.</text>

        <rect x="96" y="396" width="540" height="132" rx="22" fill="#0c0e16" fill-opacity="0.86" stroke="#2c334a" stroke-width="1.5"/>
        <text x="130" y="444" fill="#ff5a78" font-family="Inter, Arial, sans-serif" font-size="19" font-weight="800">WRAPPED PNG GENERATOR</text>
        <text x="130" y="492" fill="#f8fafc" font-family="Inter, Arial, sans-serif" font-size="26" font-weight="700">Export 1080×1350 recap cards in 1 click</text>

        <rect x="96" y="556" width="540" height="132" rx="22" fill="#0c0e16" fill-opacity="0.86" stroke="#2c334a" stroke-width="1.5"/>
        <text x="130" y="604" fill="#00e5ff" font-family="Inter, Arial, sans-serif" font-size="19" font-weight="800">DOCKED SIDE PANEL</text>
        <text x="130" y="652" fill="#f8fafc" font-family="Inter, Arial, sans-serif" font-size="26" font-weight="700">Live telemetry &amp; Continue Watching</text>

        <rect x="96" y="716" width="540" height="132" rx="22" fill="#0c0e16" fill-opacity="0.86" stroke="#ff2e54" stroke-opacity="0.4" stroke-width="1.5"/>
        <text x="130" y="764" fill="#ff5a78" font-family="Inter, Arial, sans-serif" font-size="19" font-weight="800">COMING SOON · TUBEPULSE LOUNGE</text>
        <text x="130" y="812" fill="#f8fafc" font-family="Inter, Arial, sans-serif" font-size="26" font-weight="700">Private extension-only chat per video</text>
      </g>
    </g>`);
  }

  // Scene 6 (22.9 - 27.0s): Outro Finale in clean negative space above glowing horizon
  if (t >= 22.9) {
    const lt = t - 22.9;
    const a = sceneAlpha(t, 22.9, 27.0, 0.45, 0.55);
    const scale = lerp(0.94, 1.0, easeOutCubic(clamp01(lt / 0.65)));
    layers.push(`
    <g opacity="${a.toFixed(3)}" transform="translate(960, 420) scale(${scale.toFixed(4)}) translate(-960, -420)">
      <rect x="886" y="136" width="148" height="148" rx="36" fill="#0e121d" fill-opacity="0.9" stroke="url(#accentGrad)" stroke-width="4"/>
      <path d="M910 212 H934 L946 176 L962 246 L978 166 L994 222 L1006 198 H1022"
        stroke="url(#accentGrad)" stroke-width="7.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>

      <text x="960" y="382" text-anchor="middle" fill="#f8fafc" font-family="Inter, Arial, sans-serif" font-size="72" font-weight="900">
        Upgrade How You Watch YouTube.
      </text>
      <text x="960" y="444" text-anchor="middle" fill="#cbd5e1" font-family="Inter, Arial, sans-serif" font-size="29" font-weight="600">
        100% Private  ·  Zero API Keys  ·  Manifest V3
      </text>

      <rect x="650" y="504" width="620" height="88" rx="44" fill="url(#accentGrad)"/>
      <text x="960" y="559" text-anchor="middle" fill="#ffffff" font-family="Inter, Arial, sans-serif" font-size="31" font-weight="900">
        Add TubePulse to Chrome — Free
      </text>

      <text x="960" y="654" text-anchor="middle" fill="#94a3b8" font-family="Inter, Arial, sans-serif" font-size="25" font-weight="700">
        dzienko.dev/tubepulse.html
      </text>
    </g>`);
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${HEIGHT}" viewBox="0 0 ${WIDTH} ${HEIGHT}">
  <defs>
    <linearGradient id="accentGrad" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#ff2e54"/>
      <stop offset="100%" stop-color="#00e5ff"/>
    </linearGradient>
    <linearGradient id="leftVignette" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="#06070c" stop-opacity="0.88"/>
      <stop offset="68%" stop-color="#06070c" stop-opacity="0.52"/>
      <stop offset="100%" stop-color="#06070c" stop-opacity="0"/>
    </linearGradient>
    <linearGradient id="topVignette" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#06070c" stop-opacity="0.88"/>
      <stop offset="75%" stop-color="#06070c" stop-opacity="0.45"/>
      <stop offset="100%" stop-color="#06070c" stop-opacity="0"/>
    </linearGradient>
    <linearGradient id="bottomVignette" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#06070c" stop-opacity="0"/>
      <stop offset="40%" stop-color="#06070c" stop-opacity="0.65"/>
      <stop offset="100%" stop-color="#06070c" stop-opacity="0.92"/>
    </linearGradient>
  </defs>
  ${layers.join('\n')}
</svg>`;
}

async function runPool(items, concurrency, worker) {
  let next = 0;
  const runners = Array.from({ length: concurrency }, async () => {
    while (next < items.length) {
      const idx = next++;
      await worker(items[idx]);
    }
  });
  await Promise.all(runners);
}

async function main() {
  rmSync(hudDir, { recursive: true, force: true });
  mkdirSync(hudDir, { recursive: true });
  rmSync(bgVideoPath, { force: true });
  rmSync(wavPath, { force: true });

  console.log('1/4 Generating multi-layer electronic trailer soundtrack...');
  generateCinemaSoundtrack(wavPath);

  console.log('2/4 Rendering 6 Nano Banana 3D dolly-zoom clips + xfade cinema track...');
  await buildCinemaBackground();

  console.log(`3/4 Rendering ${TOTAL_FRAMES} transparent HUD overlay frames...`);
  const indices = Array.from({ length: TOTAL_FRAMES }, (_, i) => i);
  await runPool(indices, 10, async (i) => {
    const pad = String(i).padStart(4, '0');
    const svgFile = `${hudDir}/hud_${pad}.svg`;
    const pngFile = `${hudDir}/hud_${pad}.png`;
    writeFileSync(svgFile, buildHudSvg(i), 'utf8');
    await execFileAsync('/opt/homebrew/bin/rsvg-convert', [
      '-w',
      String(WIDTH),
      '-h',
      String(HEIGHT),
      svgFile,
      '-o',
      pngFile
    ]);
    rmSync(svgFile, { force: true });
  });

  console.log('4/4 Compositing Nano Banana cinema track + kinetic HUD + soundtrack...');
  await execFileAsync('/opt/homebrew/bin/ffmpeg', [
    '-y',
    '-i',
    bgVideoPath,
    '-framerate',
    String(FPS),
    '-i',
    `${hudDir}/hud_%04d.png`,
    '-i',
    wavPath,
    '-filter_complex',
    '[0:v][1:v]overlay=0:0:format=auto:shortest=1[outv]',
    '-map',
    '[outv]',
    '-map',
    '2:a',
    '-c:v',
    'libx264',
    '-preset',
    'medium',
    '-crf',
    '17',
    '-pix_fmt',
    'yuv420p',
    '-c:a',
    'aac',
    '-b:a',
    '192k',
    '-movflags',
    '+faststart',
    '-shortest',
    outPath
  ]);

  rmSync(hudDir, { recursive: true, force: true });
  rmSync(bgVideoPath, { force: true });
  rmSync(wavPath, { force: true });

  const sizeMb = (statSync(outPath).size / (1024 * 1024)).toFixed(2);
  console.log(`Upgraded Nano Banana promo video ready: ${outPath} (${sizeMb} MB)`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
