import { Check, Copy, Download, Sparkles } from 'lucide-react';
import React, { useState } from 'react';
import {
  computeStreak,
  computeViewerPersona,
  formatCompactDuration,
  summarizePeriod
} from '../../shared/analytics';
import { t } from '../../shared/i18n';
import { saveSettings } from '../../shared/storage';
import type { AccentTheme, StorageSchema } from '../../shared/types';

interface WrappedViewProps {
  data: StorageSchema;
}

const THEME_PALETTES: Record<AccentTheme, { c1: string; c2: string; label: string }> = {
  slate: { c1: '#5b8def', c2: '#38bdf8', label: 'Calm Slate' },
  crimson: { c1: '#ff2e54', c2: '#00e5ff', label: 'Crimson Pulse' },
  cyber: { c1: '#00e5ff', c2: '#a855f7', label: 'Cyber Neon' },
  emerald: { c1: '#10b981', c2: '#38bdf8', label: 'Emerald Telemetry' }
};

export const WrappedView: React.FC<WrappedViewProps> = ({ data }) => {
  const lang = data.settings.language;
  const [period, setPeriod] = useState<'7d' | '30d' | 'all'>('30d');
  const [cardTheme, setCardTheme] = useState<AccentTheme>(data.settings.accentTheme);
  const [copied, setCopied] = useState(false);

  const daysBack = period === '7d' ? 7 : period === '30d' ? 30 : null;
  const summary = summarizePeriod(data, daysBack);
  const streak = computeStreak(data.daily);
  const persona = computeViewerPersona(data, lang);
  const palette = THEME_PALETTES[cardTheme];

  const periodLabel =
    period === '7d' ? t(lang, 'period7d') : period === '30d' ? t(lang, 'period30d') : t(lang, 'periodAll');

  const downloadPng = () => {
    const width = 1080;
    const height = 1350;
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Deep obsidian background
    ctx.fillStyle = '#090a0f';
    ctx.fillRect(0, 0, width, height);

    // Glow orbs (pure vector gradients - never taints canvas)
    const g1 = ctx.createRadialGradient(180, 180, 20, 180, 180, 520);
    g1.addColorStop(0, `${palette.c1}44`);
    g1.addColorStop(1, 'transparent');
    ctx.fillStyle = g1;
    ctx.fillRect(0, 0, width, height);

    const g2 = ctx.createRadialGradient(900, 1100, 20, 900, 1100, 560);
    g2.addColorStop(0, `${palette.c2}3a`);
    g2.addColorStop(1, 'transparent');
    ctx.fillStyle = g2;
    ctx.fillRect(0, 0, width, height);

    // Outer frame
    ctx.strokeStyle = 'rgba(255,255,255,0.12)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(42, 42, width - 84, height - 84, 40);
    ctx.stroke();

    const uiFont = 'Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';

    // Header brand & period
    ctx.fillStyle = '#f3f5fc';
    ctx.font = `800 42px ${uiFont}`;
    ctx.fillText('TubePulse WRAPPED', 96, 130);

    ctx.fillStyle = palette.c2;
    ctx.font = `700 26px ${uiFont}`;
    ctx.fillText(periodLabel.toUpperCase(), 96, 174);

    // Persona badge
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    ctx.beginPath();
    ctx.roundRect(96, 224, width - 192, 138, 24);
    ctx.fill();

    ctx.fillStyle = palette.c1;
    ctx.font = `700 24px ${uiFont}`;
    ctx.fillText(persona.badge, 132, 276);

    ctx.fillStyle = '#f3f5fc';
    ctx.font = `800 40px ${uiFont}`;
    ctx.fillText(persona.title, 132, 330);

    // 4 Stat Tiles
    const tiles = [
      { label: t(lang, 'totalWatchTime'), value: formatCompactDuration(summary.realWatchSec) },
      { label: t(lang, 'timeSaved'), value: `+${formatCompactDuration(summary.timeSavedSec)}` },
      { label: t(lang, 'videosCompleted'), value: `${summary.videosWatched + summary.shortsWatched}` },
      { label: t(lang, 'avgSpeed'), value: `${summary.avgSpeed.toFixed(2)}x` }
    ];

    tiles.forEach((tile, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const x = 96 + col * 456;
      const y = 402 + row * 190;
      ctx.fillStyle = '#121521';
      ctx.strokeStyle = 'rgba(255,255,255,0.09)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(x, y, 432, 166, 22);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#8e96b3';
      ctx.font = `600 24px ${uiFont}`;
      ctx.fillText(tile.label, x + 30, y + 54);

      ctx.fillStyle = idx === 1 ? palette.c2 : '#f3f5fc';
      ctx.font = `800 52px ${uiFont}`;
      ctx.fillText(tile.value, x + 30, y + 126);
    });

    // Top Channels
    ctx.fillStyle = '#8e96b3';
    ctx.font = `700 26px ${uiFont}`;
    ctx.fillText(t(lang, 'topChannels').toUpperCase(), 96, 845);

    const maxCh = Math.max(1, summary.topChannels[0]?.sec ?? 1);
    summary.topChannels.slice(0, 4).forEach((ch, idx) => {
      const y = 890 + idx * 78;
      ctx.fillStyle = '#121521';
      ctx.beginPath();
      ctx.roundRect(96, y, width - 192, 60, 14);
      ctx.fill();

      const fillW = Math.max(40, ((width - 192) * ch.sec) / maxCh);
      const barGrad = ctx.createLinearGradient(96, y, 96 + fillW, y);
      barGrad.addColorStop(0, `${palette.c1}40`);
      barGrad.addColorStop(1, `${palette.c2}30`);
      ctx.fillStyle = barGrad;
      ctx.beginPath();
      ctx.roundRect(96, y, fillW, 60, 14);
      ctx.fill();

      ctx.fillStyle = palette.c2;
      ctx.font = `800 26px ${uiFont}`;
      ctx.fillText(`#${idx + 1}`, 122, y + 40);

      ctx.fillStyle = '#f3f5fc';
      ctx.font = `700 26px ${uiFont}`;
      ctx.fillText(ch.name.slice(0, 30), 188, y + 40);

      ctx.fillStyle = '#c4cbde';
      ctx.font = `700 24px ${uiFont}`;
      const durText = formatCompactDuration(ch.sec);
      const tw = ctx.measureText(durText).width;
      ctx.fillText(durText, width - 126 - tw, y + 40);
    });

    // Footer
    ctx.fillStyle = '#646c88';
    ctx.font = `600 21px ${uiFont}`;
    ctx.fillText(
      `${t(lang, 'peakHour')}: ${String(summary.peakHour).padStart(2, '0')}:00  ·  ${t(lang, 'bestStreak')}: ${streak.best} ${t(lang, 'days')}  ·  dzienko.dev/tubepulse`,
      96,
      1265
    );

    const link = document.createElement('a');
    link.download = `tubepulse-wrapped-${period}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
    void saveSettings({ hasExportedWrapped: true });
  };

  const copySummary = () => {
    const lines = [
      `TubePulse Wrapped (${periodLabel})`,
      `Persona: ${persona.badge} — ${persona.title}`,
      `${t(lang, 'totalWatchTime')}: ${formatCompactDuration(summary.realWatchSec)}`,
      `${t(lang, 'timeSaved')}: +${formatCompactDuration(summary.timeSavedSec)} (${summary.avgSpeed.toFixed(2)}x)`,
      `${t(lang, 'videosCompleted')}: ${summary.videosWatched + summary.shortsWatched}`,
      `${t(lang, 'topChannels')}: ${summary.topChannels.map((c, i) => `#${i + 1} ${c.name} (${formatCompactDuration(c.sec)})`).join(', ')}`,
      'Generated locally with TubePulse — https://dzienko.dev/tubepulse.html'
    ];
    navigator.clipboard?.writeText(lines.join('\n')).catch(() => undefined);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h2 style={{ margin: 0, fontSize: 22, fontWeight: 800 }}>{t(lang, 'wrappedTitle')}</h2>
          <p style={{ margin: '4px 0 0', color: 'var(--text-muted)', fontSize: 13.5 }}>
            {t(lang, 'wrappedSubtitle')}
          </p>
        </div>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {(['7d', '30d', 'all'] as const).map((p) => (
            <button
              key={p}
              className={`tp-btn ${period === p ? 'tp-btn-primary' : ''}`}
              onClick={() => setPeriod(p)}
            >
              {p === '7d' ? t(lang, 'period7d') : p === '30d' ? t(lang, 'period30d') : t(lang, 'periodAll')}
            </button>
          ))}
          <select
            className="tp-select"
            value={cardTheme}
            onChange={(e) => setCardTheme(e.target.value as AccentTheme)}
          >
            {Object.entries(THEME_PALETTES).map(([k, v]) => (
              <option key={k} value={k}>
                {v.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(300px, 500px) 1fr', gap: 20, alignItems: 'start' }}>
        {/* Live Preview Card */}
        <div
          style={{
            borderRadius: 22,
            padding: 24,
            background: `radial-gradient(circle at 12% 10%, ${palette.c1}2b, transparent 52%), radial-gradient(circle at 90% 90%, ${palette.c2}26, transparent 52%), #090a0f`,
            border: '1px solid rgba(255,255,255,0.14)',
            boxShadow: '0 24px 50px rgba(0,0,0,0.45)',
            display: 'flex',
            flexDirection: 'column',
            gap: 16
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <div style={{ fontSize: 18, fontWeight: 900, letterSpacing: '-0.01em' }}>
                TubePulse WRAPPED
              </div>
              <div style={{ fontSize: 11.5, fontWeight: 700, color: palette.c2 }}>
                {periodLabel.toUpperCase()}
              </div>
            </div>
            <Sparkles size={20} color={palette.c1} />
          </div>

          <div
            style={{
              padding: 14,
              borderRadius: 14,
              background: 'rgba(255,255,255,0.05)',
              border: '1px solid rgba(255,255,255,0.08)'
            }}
          >
            <div style={{ fontSize: 11.5, fontWeight: 700, color: palette.c1 }}>{persona.badge}</div>
            <div style={{ fontSize: 20, fontWeight: 800, marginTop: 2 }}>{persona.title}</div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
            <div style={{ background: '#121521', padding: 14, borderRadius: 14, border: '1px solid rgba(255,255,255,0.07)' }}>
              <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{t(lang, 'totalWatchTime')}</div>
              <div className="tabular" style={{ fontSize: 22, fontWeight: 800, marginTop: 4 }}>
                {formatCompactDuration(summary.realWatchSec)}
              </div>
            </div>
            <div style={{ background: '#121521', padding: 14, borderRadius: 14, border: '1px solid rgba(255,255,255,0.07)' }}>
              <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{t(lang, 'timeSaved')}</div>
              <div className="tabular" style={{ fontSize: 22, fontWeight: 800, marginTop: 4, color: palette.c2 }}>
                +{formatCompactDuration(summary.timeSavedSec)}
              </div>
            </div>
            <div style={{ background: '#121521', padding: 14, borderRadius: 14, border: '1px solid rgba(255,255,255,0.07)' }}>
              <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{t(lang, 'videosCompleted')}</div>
              <div className="tabular" style={{ fontSize: 22, fontWeight: 800, marginTop: 4 }}>
                {summary.videosWatched + summary.shortsWatched}
              </div>
            </div>
            <div style={{ background: '#121521', padding: 14, borderRadius: 14, border: '1px solid rgba(255,255,255,0.07)' }}>
              <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{t(lang, 'avgSpeed')}</div>
              <div className="tabular" style={{ fontSize: 22, fontWeight: 800, marginTop: 4 }}>
                {summary.avgSpeed.toFixed(2)}x
              </div>
            </div>
          </div>

          <div>
            <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', marginBottom: 8 }}>
              {t(lang, 'topChannels').toUpperCase()}
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {summary.topChannels.slice(0, 4).map((ch, i) => (
                <div
                  key={ch.name}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    padding: '8px 12px',
                    borderRadius: 10,
                    background: 'rgba(255,255,255,0.05)',
                    fontSize: 13
                  }}
                >
                  <span>
                    <strong style={{ color: palette.c2, marginRight: 8 }}>#{i + 1}</strong>
                    {ch.name}
                  </span>
                  <span className="tabular" style={{ fontWeight: 700 }}>
                    {formatCompactDuration(ch.sec)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Export Actions */}
        <div className="tp-card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ fontSize: 15, fontWeight: 700 }}>Export</div>
          <button className="tp-btn tp-btn-primary" onClick={downloadPng}>
            <Download size={16} /> {t(lang, 'downloadPng')} (1080×1350)
          </button>
          <button className="tp-btn" onClick={copySummary}>
            {copied ? <Check size={16} color="var(--good)" /> : <Copy size={16} />}
            {copied ? t(lang, 'copied') : t(lang, 'copySummary')}
          </button>
          <div style={{ fontSize: 12, color: 'var(--text-muted)', lineHeight: 1.5, marginTop: 4 }}>
            {t(lang, 'peakHour')}: <strong>{String(summary.peakHour).padStart(2, '0')}:00</strong> · {t(lang, 'activeDays')}:{' '}
            <strong>{summary.activeDays}</strong> · {t(lang, 'bestStreak')}: <strong>{streak.best}</strong>
          </div>
        </div>
      </div>
    </div>
  );
};
