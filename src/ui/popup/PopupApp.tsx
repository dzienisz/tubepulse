import { Activity, Flame, LayoutDashboard, PanelRightOpen, Play, Zap } from 'lucide-react';
import React from 'react';
import {
  computeStreak,
  formatCompactDuration,
  formatDuration,
  formatFinishTime,
  getLocalDateKey
} from '../../shared/analytics';
import { t } from '../../shared/i18n';
import { saveSettings } from '../../shared/storage';
import { GoalRing, MiniBarChart } from '../components/Charts';
import { useTubePulseStorage } from '../hooks/useTubePulseStorage';

export const PopupApp: React.FC = () => {
  const { data } = useTubePulseStorage();
  const lang = data.settings.language;
  const todayKey = getLocalDateKey();
  const todayStats = data.daily[todayKey];
  const todaySec = todayStats?.realWatchSec ?? 0;
  const todaySaved = todayStats?.timeSavedSec ?? 0;
  const todayShortsPct =
    todaySec > 0 ? Math.round(((todayStats?.shortsWatchSec ?? 0) / todaySec) * 100) : 0;

  const streak = computeStreak(data.daily, todayKey);
  const active =
    data.activeSession && Date.now() - data.activeSession.updatedAt < 30_000
      ? data.activeSession
      : null;

  const last7Days = Array.from({ length: 7 }, (_, i) => {
    const dt = new Date(Date.now() - (6 - i) * 86_400_000);
    const key = getLocalDateKey(dt.getTime());
    const label = dt.toLocaleDateString(lang === 'pl' ? 'pl-PL' : 'en-US', {
      weekday: 'short'
    });
    return {
      label: label.slice(0, 3),
      sec: data.daily[key]?.realWatchSec ?? 0
    };
  });

  const topChannels = Object.values(data.channels)
    .sort((a, b) => b.realWatchSec - a.realWatchSec)
    .slice(0, 3);

  const openDashboard = () => {
    chrome.runtime.sendMessage({ type: 'OPEN_DASHBOARD' });
  };

  const openSidePanel = async () => {
    try {
      const win = await chrome.windows.getLastFocused();
      if (chrome.sidePanel?.open && win.id !== undefined) {
        await chrome.sidePanel.open({ windowId: win.id });
        window.close();
        return;
      }
    } catch {
      // Fallback to background
    }
    chrome.runtime.sendMessage({ type: 'OPEN_SIDEPANEL' });
  };

  return (
    <div style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 12 }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
          <div
            style={{
              width: 30,
              height: 30,
              borderRadius: 9,
              background: 'linear-gradient(135deg, var(--accent), var(--accent-2))',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
          >
            <Activity size={17} color="#fff" />
          </div>
          <div>
            <div style={{ fontSize: 15, fontWeight: 800, letterSpacing: '-0.01em' }}>TubePulse</div>
            <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{t(lang, 'brandTagline')}</div>
          </div>
        </div>
        <span className="tp-badge tabular">
          <Flame size={12} /> {streak.current} {t(lang, 'days')}
        </span>
      </div>

      {/* Live Now Watching */}
      <div
        className="tp-card"
        style={{
          padding: 12,
          background: active
            ? 'linear-gradient(135deg, rgba(255,46,84,0.12), rgba(0,229,255,0.08))'
            : 'var(--bg-panel)'
        }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: 6
          }}
        >
          <span
            style={{
              fontSize: 10.5,
              fontWeight: 700,
              textTransform: 'uppercase',
              letterSpacing: '0.06em',
              color: active ? 'var(--accent-2)' : 'var(--text-dim)'
            }}
          >
            {t(lang, 'nowWatching')}
          </span>
          {active && (
            <span className="tp-badge tp-badge-cyan tabular">
              <Play size={10} /> {active.playbackRate}x ·{' '}
              {active.paused ? t(lang, 'paused') : formatFinishTime(Math.max(0, active.durationSec - active.currentTimeSec), active.playbackRate)}
            </span>
          )}
        </div>
        {active ? (
          <div>
            <div
              style={{
                fontSize: 13,
                fontWeight: 700,
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis'
              }}
            >
              {active.title}
            </div>
            <div
              className="tabular"
              style={{
                fontSize: 11.5,
                color: 'var(--text-muted)',
                marginTop: 3,
                display: 'flex',
                justifyContent: 'space-between'
              }}
            >
              <span>{active.channelName}</span>
              <span>
                {formatDuration(active.currentTimeSec)} / {formatDuration(active.durationSec)}
              </span>
            </div>
          </div>
        ) : (
          <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
            {t(lang, 'nothingPlaying')} — {t(lang, 'openYoutubeHint')}
          </div>
        )}
      </div>

      {/* Today Goal + Key KPIs */}
      <div className="tp-card" style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
        <GoalRing currentSec={todaySec} goalMin={data.settings.dailyGoalMin} size={82} />
        <div style={{ flex: 1, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
          <div style={{ background: 'var(--bg-card)', padding: '8px 10px', borderRadius: 10 }}>
            <div style={{ fontSize: 10.5, color: 'var(--text-muted)' }}>{t(lang, 'today')}</div>
            <div className="tabular" style={{ fontSize: 14, fontWeight: 800, marginTop: 2 }}>
              {formatCompactDuration(todaySec)}
            </div>
          </div>
          <div style={{ background: 'var(--bg-card)', padding: '8px 10px', borderRadius: 10 }}>
            <div style={{ fontSize: 10.5, color: 'var(--text-muted)' }}>{t(lang, 'timeSaved')}</div>
            <div
              className="tabular"
              style={{ fontSize: 14, fontWeight: 800, marginTop: 2, color: 'var(--accent-2)' }}
            >
              +{formatCompactDuration(todaySaved)}
            </div>
          </div>
          <div style={{ background: 'var(--bg-card)', padding: '8px 10px', borderRadius: 10 }}>
            <div style={{ fontSize: 10.5, color: 'var(--text-muted)' }}>{t(lang, 'dailyGoal')}</div>
            <div className="tabular" style={{ fontSize: 13, fontWeight: 700, marginTop: 2 }}>
              {data.settings.dailyGoalMin}m
            </div>
          </div>
          <div style={{ background: 'var(--bg-card)', padding: '8px 10px', borderRadius: 10 }}>
            <div style={{ fontSize: 10.5, color: 'var(--text-muted)' }}>{t(lang, 'shortsRatio')}</div>
            <div className="tabular" style={{ fontSize: 13, fontWeight: 700, marginTop: 2 }}>
              {todayShortsPct}%
            </div>
          </div>
        </div>
      </div>

      {/* 7-Day Sparkline */}
      <div className="tp-card" style={{ padding: '12px 14px' }}>
        <div style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--text-muted)' }}>
          {t(lang, 'last7Days')}
        </div>
        <MiniBarChart days={last7Days} />
      </div>

      {/* Top 3 Channels */}
      <div className="tp-card" style={{ padding: '12px 14px' }}>
        <div
          style={{
            fontSize: 11.5,
            fontWeight: 700,
            color: 'var(--text-muted)',
            marginBottom: 8
          }}
        >
          {t(lang, 'topChannels')}
        </div>
        {topChannels.length === 0 ? (
          <div style={{ fontSize: 12, color: 'var(--text-dim)' }}>{t(lang, 'noDataYet')}</div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
            {topChannels.map((ch, idx) => (
              <div
                key={ch.name}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  fontSize: 12.5
                }}
              >
                <span style={{ display: 'flex', alignItems: 'center', gap: 7, minWidth: 0 }}>
                  <span className="tabular" style={{ color: 'var(--accent-2)', fontWeight: 800 }}>
                    #{idx + 1}
                  </span>
                  <span
                    style={{
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis'
                    }}
                  >
                    {ch.name}
                  </span>
                </span>
                <span className="tabular" style={{ fontWeight: 700, color: 'var(--text-muted)' }}>
                  {formatCompactDuration(ch.realWatchSec)}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Quick Overlay Toggle & Actions */}
      <div
        className="tp-card"
        style={{
          padding: '10px 14px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between'
        }}
      >
        <span style={{ display: 'flex', alignItems: 'center', gap: 7, fontSize: 12.5, fontWeight: 600 }}>
          <Zap size={14} color="var(--accent)" /> {t(lang, 'overlayOnPage')}
        </span>
        <label className="tp-switch">
          <input
            type="checkbox"
            checked={data.settings.showOverlay}
            onChange={(e) => saveSettings({ showOverlay: e.target.checked })}
          />
          <span className="tp-slider" />
        </label>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
        <button className="tp-btn tp-btn-primary" onClick={openDashboard}>
          <LayoutDashboard size={15} /> {t(lang, 'openDashboard')}
        </button>
        <button className="tp-btn" onClick={openSidePanel}>
          <PanelRightOpen size={15} /> {t(lang, 'openSidePanel')}
        </button>
      </div>
    </div>
  );
};
