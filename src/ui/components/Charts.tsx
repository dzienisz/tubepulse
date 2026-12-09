import React from 'react';
import { formatCompactDuration } from '../../shared/analytics';
import type { HeatmapCell } from '../../shared/types';

interface GoalRingProps {
  currentSec: number;
  goalMin: number;
  size?: number;
}

export const GoalRing: React.FC<GoalRingProps> = ({ currentSec, goalMin, size = 86 }) => {
  const goalSec = Math.max(60, goalMin * 60);
  const ratio = Math.min(1, currentSec / goalSec);
  const pct = Math.round((currentSec / goalSec) * 100);
  const stroke = 7;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - ratio);

  return (
    <div style={{ position: 'relative', width: size, height: size, flexShrink: 0 }}>
      <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
        <defs>
          <linearGradient id="tpGoalGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="var(--accent)" />
            <stop offset="100%" stopColor="var(--accent-2)" />
          </linearGradient>
        </defs>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="rgba(255,255,255,0.08)"
          strokeWidth={stroke}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="url(#tpGoalGrad)"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          style={{ transition: 'stroke-dashoffset 0.45s ease' }}
        />
      </svg>
      <div
        className="tabular"
        style={{
          position: 'absolute',
          inset: 0,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          lineHeight: 1.1
        }}
      >
        <span style={{ fontSize: 15, fontWeight: 800 }}>{pct}%</span>
        <span style={{ fontSize: 10, color: 'var(--text-muted)' }}>
          {formatCompactDuration(currentSec)}
        </span>
      </div>
    </div>
  );
};

interface MiniBarChartProps {
  days: Array<{ label: string; sec: number }>;
}

export const MiniBarChart: React.FC<MiniBarChartProps> = ({ days }) => {
  const max = Math.max(60, ...days.map((d) => d.sec));
  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: `repeat(${days.length}, minmax(0, 1fr))`,
        gap: 6,
        alignItems: 'end',
        height: 76,
        paddingTop: 8
      }}
    >
      {days.map((d) => {
        const h = d.sec > 0 ? Math.max(10, Math.round((d.sec / max) * 52)) : 4;
        return (
          <div
            key={d.label}
            title={`${d.label}: ${formatCompactDuration(d.sec)}`}
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 4
            }}
          >
            <div
              style={{
                width: '100%',
                height: h,
                borderRadius: 5,
                background:
                  d.sec > 0
                    ? 'linear-gradient(180deg, var(--accent-2), var(--accent))'
                    : 'rgba(255,255,255,0.07)',
                transition: 'height 0.3s ease'
              }}
            />
            <span style={{ fontSize: 10, color: 'var(--text-dim)' }}>{d.label}</span>
          </div>
        );
      })}
    </div>
  );
};

interface HeatmapGridProps {
  grid: HeatmapCell[][];
}

const HEATMAP_COLORS: Record<0 | 1 | 2 | 3 | 4, string> = {
  0: 'rgba(255, 255, 255, 0.05)',
  1: 'color-mix(in srgb, var(--accent) 28%, #141824)',
  2: 'color-mix(in srgb, var(--accent) 52%, #141824)',
  3: 'color-mix(in srgb, var(--accent) 78%, #141824)',
  4: 'var(--accent)'
};

export const HeatmapGrid: React.FC<HeatmapGridProps> = ({ grid }) => {
  return (
    <div style={{ display: 'flex', gap: 5, overflowX: 'auto', paddingBottom: 4 }}>
      {grid.map((week, wIdx) => (
        <div key={wIdx} style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
          {week.map((cell) => (
            <div
              key={cell.date}
              title={`${cell.date} · ${formatCompactDuration(cell.sec)}`}
              style={{
                width: 14,
                height: 14,
                borderRadius: 3.5,
                background: HEATMAP_COLORS[cell.level],
                border: '1px solid rgba(255,255,255,0.04)'
              }}
            />
          ))}
        </div>
      ))}
    </div>
  );
};

interface HourlyChartProps {
  hourlySec: number[];
  peakHour: number;
}

export const HourlyChart: React.FC<HourlyChartProps> = ({ hourlySec, peakHour }) => {
  const max = Math.max(60, ...hourlySec);
  return (
    <div>
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(24, minmax(0, 1fr))',
          gap: 4,
          alignItems: 'end',
          height: 112
        }}
      >
        {hourlySec.map((sec, hour) => {
          const height = sec > 0 ? Math.max(8, Math.round((sec / max) * 96)) : 4;
          const isPeak = hour === peakHour && sec > 0;
          return (
            <div
              key={hour}
              title={`${String(hour).padStart(2, '0')}:00 · ${formatCompactDuration(sec)}`}
              style={{
                height,
                borderRadius: 4,
                background: isPeak
                  ? 'linear-gradient(180deg, var(--accent-2), var(--accent))'
                  : sec > 0
                    ? 'color-mix(in srgb, var(--accent-2) 55%, #1d2234)'
                    : 'rgba(255,255,255,0.06)',
                boxShadow: isPeak ? '0 0 12px var(--accent-soft)' : 'none',
                transition: 'height 0.25s ease'
              }}
            />
          );
        })}
      </div>
      <div
        className="tabular"
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          marginTop: 6,
          fontSize: 10.5,
          color: 'var(--text-dim)'
        }}
      >
        <span>00:00</span>
        <span>06:00</span>
        <span>12:00</span>
        <span>18:00</span>
        <span>23:00</span>
      </div>
    </div>
  );
};

interface SplitBarProps {
  regularSec: number;
  shortsSec: number;
  regularLabel: string;
  shortsLabel: string;
}

export const SplitBar: React.FC<SplitBarProps> = ({
  regularSec,
  shortsSec,
  regularLabel,
  shortsLabel
}) => {
  const total = regularSec + shortsSec;
  const regPct = total > 0 ? Math.round((regularSec / total) * 100) : 100;
  const shortPct = total > 0 ? 100 - regPct : 0;

  return (
    <div>
      <div
        style={{
          height: 12,
          borderRadius: 999,
          overflow: 'hidden',
          display: 'flex',
          background: 'rgba(255,255,255,0.06)'
        }}
      >
        <div
          style={{
            width: `${regPct}%`,
            background: 'linear-gradient(90deg, var(--accent-2), #3b82f6)',
            transition: 'width 0.3s ease'
          }}
        />
        <div
          style={{
            width: `${shortPct}%`,
            background: 'linear-gradient(90deg, var(--accent), #f97316)',
            transition: 'width 0.3s ease'
          }}
        />
      </div>
      <div
        className="tabular"
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          marginTop: 8,
          fontSize: 12,
          color: 'var(--text-muted)'
        }}
      >
        <span>
          <strong style={{ color: 'var(--accent-2)' }}>{regPct}%</strong> {regularLabel} (
          {formatCompactDuration(regularSec)})
        </span>
        <span>
          <strong style={{ color: 'var(--accent)' }}>{shortPct}%</strong> {shortsLabel} (
          {formatCompactDuration(shortsSec)})
        </span>
      </div>
    </div>
  );
};
