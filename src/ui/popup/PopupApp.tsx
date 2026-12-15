import { Activity, LayoutDashboard, Lock, PanelRightOpen, Pause, Play, Zap } from 'lucide-react';
import React from 'react';
import {
  computeStreak,
  formatCompactDuration,
  formatDuration,
  formatFinishTime,
  getLocalDateKey
} from '../../shared/analytics';
import { openCompanionPanelFromPopup } from '../../shared/browser-panel';
import { getIntlLocale, t } from '../../shared/i18n';
import { saveSettings } from '../../shared/storage';
import { GoalRing, MiniBarChart } from '../components/Charts';
import { useTubePulseStorage } from '../hooks/useTubePulseStorage';

export const PopupApp: React.FC = () => {
  const { data } = useTubePulseStorage();
  const lang = data.settings.language;
  const isPro = data.settings.uiMode === 'pro';
  const todayKey = getLocalDateKey();
  const todayStats = data.daily[todayKey];
  const todaySec = todayStats?.realWatchSec ?? 0;
  const todaySaved = todayStats?.timeSavedSec ?? 0;
  const todayShortsPct =
    todaySec > 0 ? Math.round(((todayStats?.shortsWatchSec ?? 0) / todaySec) * 100) : 0;

  const streak = computeStreak(data.daily, todayKey);
  const active =
    isPro &&
    !data.settings.trackingPaused &&
    data.settings.saveVideoHistory !== false &&
    data.activeSession &&
    Date.now() - data.activeSession.updatedAt < 30_000
      ? data.activeSession
      : null;

  const last7Days = Array.from({ length: 7 }, (_, i) => {
    const dt = new Date(Date.now() - (6 - i) * 86_400_000);
    const key = getLocalDateKey(dt.getTime());
    const label = dt.toLocaleDateString(getIntlLocale(lang), {
      weekday: 'short'
    });
    return {
      label: label.length > 3 ? label.slice(0, 3) : label,
      sec: data.daily[key]?.realWatchSec ?? 0
    };
  });

  const topChannels = Object.values(data.channels)
    .sort((a, b) => b.realWatchSec - a.realWatchSec)
    .slice(0, 3);

  const openDashboard = (tab?: string) => {
    chrome.runtime.sendMessage({ type: 'OPEN_DASHBOARD', tab });
  };

  const openSidePanel = () => {
    void openCompanionPanelFromPopup();
  };

  return (
    <div style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 11 }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
          <div
            style={{
              width: 28,
              height: 28,
              borderRadius: 8,
              background: isPro
                ? 'linear-gradient(135deg, var(--accent), var(--accent-2))'
                : 'var(--bg-card)',
              border: '1px solid var(--border-subtle)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
          >
            <Activity size={16} color={isPro ? '#fff' : 'var(--accent)'} />
          </div>
          <div>
            <div style={{ fontSize: 14.5, fontWeight: 800, letterSpacing: '-0.01em' }}>TubePulse</div>
            <div style={{ fontSize: 10.5, color: 'var(--text-muted)' }}>{t(lang, 'brandTagline')}</div>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <div className="tp-segmented" role="group" aria-label={t(lang, 'settingsMode')}>
            <button
              className={`tp-seg-btn ${!isPro ? 'active' : ''}`}
              onClick={() => void saveSettings({ uiMode: 'simple' })}
            >
              {t(lang, 'modeSimple')}
            </button>
            <button
              className={`tp-seg-btn ${isPro ? 'active' : ''}`}
              onClick={() => void saveSettings({ uiMode: 'pro' })}
            >
              {t(lang, 'modePro')}
            </button>
          </div>

          <button
            className="tp-btn"
            style={{ padding: '6px 8px' }}
            title={data.settings.trackingPaused ? t(lang, 'resumeTracking') : t(lang, 'pauseTracking')}
            aria-label={data.settings.trackingPaused ? t(lang, 'resumeTracking') : t(lang, 'pauseTracking')}
            onClick={() => void saveSettings({ trackingPaused: !data.settings.trackingPaused })}
          >
            {data.settings.trackingPaused ? (
              <Play size={13} color="var(--good)" />
            ) : (
              <Pause size={13} color="var(--text-muted)" />
            )}
          </button>
        </div>
      </div>

      {/* Paused Banner */}
      {data.settings.trackingPaused && (
        <div
          className="tp-card"
          style={{
            padding: '9px 12px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 10,
            background: 'var(--bg-card)'
          }}
        >
          <span style={{ fontSize: 12, color: 'var(--text-muted)', fontWeight: 600 }}>
            {t(lang, 'trackingPaused')}
          </span>
          <button
            className="tp-btn"
            style={{ padding: '4px 10px', fontSize: 11.5 }}
            onClick={() => void saveSettings({ trackingPaused: false })}
          >
            <Play size={11} /> {t(lang, 'resumeTracking')}
          </button>
        </div>
      )}

      {/* Live Now Watching (Pro mode only, when active & history enabled) */}
      {isPro && !data.settings.trackingPaused && data.settings.saveVideoHistory !== false && (
        <div
          className="tp-card"
          style={{
            padding: 12,
            background: active
              ? 'linear-gradient(135deg, var(--accent-soft), var(--accent-2-soft))'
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
              {active?.isMusic ? ' · YT Music' : ''}
            </span>
            {active && (
              <span className="tp-badge tp-badge-cyan tabular">
                <Play size={10} /> {active.playbackRate}x ·{' '}
                {active.paused
                  ? t(lang, 'paused')
                  : formatFinishTime(Math.max(0, active.durationSec - active.currentTimeSec), active.playbackRate)}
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
      )}

      {/* Today Summary + Optional Daily Limit */}
      {data.settings.enableDailyLimit ? (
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
              <div style={{ fontSize: 10.5, color: 'var(--text-muted)' }}>{t(lang, 'dailyLimit')}</div>
              <div className="tabular" style={{ fontSize: 13, fontWeight: 700, marginTop: 2 }}>
                {data.settings.dailyGoalMin}m
              </div>
            </div>
            <div style={{ background: 'var(--bg-card)', padding: '8px 10px', borderRadius: 10 }}>
              <div style={{ fontSize: 10.5, color: 'var(--text-muted)' }}>
                {isPro ? t(lang, 'shortsRatio') : t(lang, 'streak')}
              </div>
              <div className="tabular" style={{ fontSize: 13, fontWeight: 700, marginTop: 2 }}>
                {isPro ? `${todayShortsPct}%` : `${streak.current} ${t(lang, 'days')}`}
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div
          className="tp-card"
          style={{
            display: 'grid',
            gridTemplateColumns: isPro ? '1fr 1fr' : 'repeat(3, minmax(0, 1fr))',
            gap: 8,
            padding: 12
          }}
        >
          <div style={{ background: 'var(--bg-card)', padding: '8px 10px', borderRadius: 10 }}>
            <div style={{ fontSize: 10.5, color: 'var(--text-muted)' }}>{t(lang, 'today')}</div>
            <div className="tabular" style={{ fontSize: 14.5, fontWeight: 800, marginTop: 2 }}>
              {formatCompactDuration(todaySec)}
            </div>
          </div>
          <div style={{ background: 'var(--bg-card)', padding: '8px 10px', borderRadius: 10 }}>
            <div style={{ fontSize: 10.5, color: 'var(--text-muted)' }}>{t(lang, 'timeSaved')}</div>
            <div
              className="tabular"
              style={{ fontSize: 14.5, fontWeight: 800, marginTop: 2, color: 'var(--accent-2)' }}
            >
              +{formatCompactDuration(todaySaved)}
            </div>
          </div>
          <div style={{ background: 'var(--bg-card)', padding: '8px 10px', borderRadius: 10 }}>
            <div style={{ fontSize: 10.5, color: 'var(--text-muted)' }}>{t(lang, 'streak')}</div>
            <div className="tabular" style={{ fontSize: 13.5, fontWeight: 700, marginTop: 2 }}>
              {streak.current} {t(lang, 'days')}
            </div>
          </div>
          {isPro && (
            <div style={{ background: 'var(--bg-card)', padding: '8px 10px', borderRadius: 10 }}>
              <div style={{ fontSize: 10.5, color: 'var(--text-muted)' }}>{t(lang, 'shortsRatio')}</div>
              <div className="tabular" style={{ fontSize: 13.5, fontWeight: 700, marginTop: 2 }}>
                {todayShortsPct}%
              </div>
            </div>
          )}
        </div>
      )}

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

      <div style={{ display: 'grid', gridTemplateColumns: isPro ? '1fr 1fr' : '1fr', gap: 8 }}>
        <button className="tp-btn tp-btn-primary" onClick={() => openDashboard()}>
          <LayoutDashboard size={15} /> {t(lang, 'openDashboard')}
        </button>
        {isPro && (
          <button className="tp-btn" onClick={openSidePanel}>
            <PanelRightOpen size={15} /> {t(lang, 'openSidePanel')}
          </button>
        )}
      </div>

      {/* Quiet Privacy & Trust Footer */}
      <button
        type="button"
        onClick={() => openDashboard('settings')}
        style={{
          appearance: 'none',
          background: 'transparent',
          border: 'none',
          padding: '2px 4px',
          color: 'var(--text-dim)',
          fontSize: 11,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 5,
          cursor: 'pointer'
        }}
      >
        <Lock size={11} />
        <span>{t(lang, 'trustFooter')}</span>
      </button>
    </div>
  );
};
