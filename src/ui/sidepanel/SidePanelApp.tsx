import { Activity, Clock, LayoutDashboard, Pause, Play, Radio } from 'lucide-react';
import React, { useState } from 'react';
import {
  computeContinueWatching,
  computeStreak,
  computeVideoHealth,
  formatCompactDuration,
  formatCompactNumber,
  formatDetailedDuration,
  formatDuration,
  formatFinishTime,
  getLocalDateKey
} from '../../shared/analytics';
import { t } from '../../shared/i18n';
import { saveSettings } from '../../shared/storage';
import { GoalRing } from '../components/Charts';
import { useTubePulseStorage } from '../hooks/useTubePulseStorage';

type PanelTab = 'live' | 'today';

export const SidePanelApp: React.FC = () => {
  const { data } = useTubePulseStorage();
  const [tab, setTab] = useState<PanelTab>('live');
  const lang = data.settings.language;

  const active =
    !data.settings.trackingPaused &&
    data.settings.saveVideoHistory !== false &&
    data.activeSession &&
    Date.now() - data.activeSession.updatedAt < 45_000
      ? data.activeSession
      : null;

  const todayKey = getLocalDateKey();
  const todayStats = data.daily[todayKey];
  const todaySec = todayStats?.realWatchSec ?? 0;
  const streak = computeStreak(data.daily, todayKey);
  const continueList = computeContinueWatching(data.videos, 5);
  const recentVideos = Object.values(data.videos)
    .sort((a, b) => b.lastWatchedAt - a.lastWatchedAt)
    .slice(0, 6);

  const openDashboard = () => {
    chrome.runtime.sendMessage({ type: 'OPEN_DASHBOARD' });
  };

  return (
    <div style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 12, minHeight: '100vh' }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <Activity size={18} color="var(--accent)" />
          <span style={{ fontSize: 15, fontWeight: 800 }}>TubePulse</span>
        </div>
        <button className="tp-btn" style={{ padding: '6px 10px', fontSize: 12 }} onClick={openDashboard}>
          <LayoutDashboard size={14} /> Dashboard
        </button>
      </div>

      {/* Tab Switcher */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(2, 1fr)',
          gap: 6,
          padding: 4,
          background: 'var(--bg-panel)',
          borderRadius: 12,
          border: '1px solid var(--border-subtle)'
        }}
      >
        {(
          [
            { id: 'live', label: t(lang, 'liveTab'), icon: Radio },
            { id: 'today', label: t(lang, 'todayTab'), icon: Clock }
          ] as const
        ).map((item) => {
          const Icon = item.icon;
          const isActive = tab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setTab(item.id)}
              style={{
                border: 'none',
                borderRadius: 9,
                padding: '7px 8px',
                fontSize: 12,
                fontWeight: 700,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 5,
                background: isActive ? 'var(--bg-card-hover)' : 'transparent',
                color: isActive ? 'var(--text-main)' : 'var(--text-muted)'
              }}
            >
              <Icon size={13} color={isActive ? 'var(--accent-2)' : 'currentColor'} />
              {item.label}
            </button>
          );
        })}
      </div>

      {/* LIVE TAB */}
      {tab === 'live' && (
        <>
          {data.settings.trackingPaused ? (
            <div className="tp-card" style={{ textAlign: 'center', padding: 24 }}>
              <Pause size={26} color="var(--text-dim)" style={{ marginBottom: 8 }} />
              <div style={{ fontWeight: 700, marginBottom: 10 }}>{t(lang, 'trackingPaused')}</div>
              <button
                className="tp-btn tp-btn-primary"
                style={{ fontSize: 12.5 }}
                onClick={() => void saveSettings({ trackingPaused: false })}
              >
                <Play size={13} /> {t(lang, 'resumeTracking')}
              </button>
            </div>
          ) : !active ? (
            <div className="tp-card" style={{ textAlign: 'center', padding: 24 }}>
              <Radio size={28} color="var(--text-dim)" style={{ marginBottom: 8 }} />
              <div style={{ fontWeight: 700, marginBottom: 4 }}>{t(lang, 'nothingPlaying')}</div>
              <div style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>
                {t(lang, 'openYoutubeHint')}
              </div>
            </div>
          ) : (
            (() => {
              const health = computeVideoHealth(
                active.views,
                active.likes,
                active.dislikes,
                active.comments,
                active.publishDate
              );
              const chanStats = data.channels[active.channelName];
              const remaining = Math.max(0, active.durationSec - active.currentTimeSec);
              return (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  <div className="tp-card">
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                      <span className="tp-badge tp-badge-cyan">
                        {active.isMusic ? 'YT Music · ' : ''}
                        {active.category}
                      </span>
                      <span className="tp-badge tabular">
                        {health.grade} · {health.score}/100
                      </span>
                    </div>
                    <div style={{ fontSize: 14, fontWeight: 700, lineHeight: 1.35 }}>
                      {active.title}
                    </div>
                    <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 4 }}>
                      {active.channelName}
                    </div>
                    <div
                      className="tabular"
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        marginTop: 10,
                        paddingTop: 10,
                        borderTop: '1px solid var(--border-subtle)',
                        fontSize: 12
                      }}
                    >
                      <span>
                        {t(lang, 'finishAt')}:{' '}
                        <strong>{formatFinishTime(remaining, active.playbackRate)}</strong>
                      </span>
                      <span>
                        {active.playbackRate}x · {formatDuration(active.currentTimeSec)} /{' '}
                        {formatDuration(active.durationSec)}
                      </span>
                    </div>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                    <div className="tp-card" style={{ padding: 12 }}>
                      <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                        {t(lang, 'views')}
                      </div>
                      <div className="tabular" style={{ fontSize: 18, fontWeight: 800, marginTop: 3 }}>
                        {formatCompactNumber(active.views, lang)}
                      </div>
                    </div>
                    <div className="tp-card" style={{ padding: 12 }}>
                      <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                        {t(lang, 'engagement')}
                      </div>
                      <div className="tabular" style={{ fontSize: 18, fontWeight: 800, marginTop: 3 }}>
                        {health.engagementRate.toFixed(2)}%
                      </div>
                    </div>
                    <div className="tp-card" style={{ padding: 12 }}>
                      <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                        {t(lang, 'velocity')}
                      </div>
                      <div className="tabular" style={{ fontSize: 16, fontWeight: 800, marginTop: 3 }}>
                        {health.viewsPerDay !== null
                          ? `${formatCompactNumber(health.viewsPerDay, lang)}/d`
                          : formatCompactNumber(active.views, lang)}
                      </div>
                    </div>
                    <div className="tp-card" style={{ padding: 12 }}>
                      <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                        {t(lang, 'thisChannel')}
                      </div>
                      <div className="tabular" style={{ fontSize: 16, fontWeight: 800, marginTop: 3 }}>
                        {chanStats ? formatCompactDuration(chanStats.realWatchSec) : '0m'}
                      </div>
                    </div>
                  </div>

                  {active.tags.length > 0 && (
                    <div className="tp-card" style={{ padding: 12 }}>
                      <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 7 }}>
                        {t(lang, 'tags')}
                      </div>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
                        {active.tags.slice(0, 10).map((tag) => (
                          <span
                            key={tag}
                            style={{
                              fontSize: 11,
                              padding: '3px 7px',
                              borderRadius: 6,
                              background: 'var(--bg-card)',
                              border: '1px solid var(--border-subtle)',
                              color: 'var(--text-muted)'
                            }}
                          >
                            #{tag}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              );
            })()
          )}
        </>
      )}

      {/* TODAY TAB */}
      {tab === 'today' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div className="tp-card" style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            {data.settings.enableDailyLimit && (
              <GoalRing currentSec={todaySec} goalMin={data.settings.dailyGoalMin} size={78} />
            )}
            <div>
              <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{t(lang, 'today')}</div>
              <div className="tabular" style={{ fontSize: 22, fontWeight: 800 }}>
                {formatDetailedDuration(todaySec)}
              </div>
              <div className="tabular" style={{ fontSize: 11.5, color: 'var(--text-muted)', marginTop: 2 }}>
                {t(lang, 'streak')}: {streak.current} {t(lang, 'days')}
              </div>
            </div>
          </div>

          {data.settings.saveVideoHistory === false ? (
            <div className="tp-card" style={{ fontSize: 12, color: 'var(--text-muted)', lineHeight: 1.5 }}>
              {t(lang, 'historyDisabledBanner')}
            </div>
          ) : (
            <>
              {continueList.length > 0 && (
                <div className="tp-card">
                  <div style={{ fontSize: 12, fontWeight: 700, marginBottom: 8 }}>
                    {t(lang, 'continueWatching')}
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    {continueList.map((v) => {
                      const pct =
                        v.durationSec > 0 ? Math.min(100, Math.round((v.lastPositionSec / v.durationSec) * 100)) : 0;
                      return (
                        <a
                          key={v.id}
                          href={
                            v.isMusic
                              ? `https://music.youtube.com/watch?v=${encodeURIComponent(v.id)}&t=${Math.floor(v.lastPositionSec)}s`
                              : `https://www.youtube.com/watch?v=${encodeURIComponent(v.id)}&t=${Math.floor(v.lastPositionSec)}s`
                          }
                          target="_blank"
                          rel="noreferrer"
                          style={{
                            textDecoration: 'none',
                            color: 'inherit',
                            background: 'var(--bg-card)',
                            padding: 9,
                            borderRadius: 10,
                            border: '1px solid var(--border-subtle)'
                          }}
                        >
                          <div
                            style={{
                              fontSize: 12,
                              fontWeight: 600,
                              whiteSpace: 'nowrap',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis'
                            }}
                          >
                            {v.title}
                          </div>
                          <div
                            className="tabular"
                            style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}
                          >
                            {v.channelName} · {t(lang, 'resumeAt')} {formatDuration(v.lastPositionSec)} ({pct}%)
                          </div>
                        </a>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="tp-card">
                <div style={{ fontSize: 12, fontWeight: 700, marginBottom: 8 }}>
                  {t(lang, 'navHistory')}
                </div>
                {recentVideos.length === 0 ? (
                  <div style={{ fontSize: 12, color: 'var(--text-dim)' }}>{t(lang, 'noDataYet')}</div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
                    {recentVideos.map((v) => (
                      <div
                        key={v.id}
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          gap: 8,
                          fontSize: 12
                        }}
                      >
                        <span
                          style={{
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis'
                          }}
                        >
                          {v.title}
                        </span>
                        <span className="tabular" style={{ color: 'var(--text-muted)', flexShrink: 0 }}>
                          {formatCompactDuration(v.realWatchSec)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
};
