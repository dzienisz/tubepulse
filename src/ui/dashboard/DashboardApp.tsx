import {
  Activity,
  Award,
  BarChart3,
  Clock,
  Database,
  Download,
  ExternalLink,
  Flame,
  History,
  Lock,
  Pause,
  Play,
  RotateCcw,
  Search,
  Settings,
  ShieldCheck,
  Sparkles,
  Star,
  Trash2,
  Tv,
  Upload,
  X,
  Zap
} from 'lucide-react';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  computeCategoryBreakdown,
  computeContinueWatching,
  computeHeatmap,
  computeHourlyProfile,
  computeStreak,
  computeViewerPersona,
  formatCompactDuration,
  formatDuration,
  summarizePeriod
} from '../../shared/analytics';
import { getIntlLocale, SUPPORTED_LANGUAGES, t } from '../../shared/i18n';
import {
  clearTodayStats,
  clearVideoHistoryOnly,
  deleteVideoFromHistory,
  exportBackupJson,
  importBackupJson,
  loadDemoData,
  resetAllStats,
  saveSettings
} from '../../shared/storage';
import type { AccentTheme, Language } from '../../shared/types';
import { HeatmapGrid, HourlyChart, SplitBar } from '../components/Charts';
import { useTubePulseStorage } from '../hooks/useTubePulseStorage';
import { WrappedView } from './WrappedView';

type NavTab = 'overview' | 'channels' | 'history' | 'wrapped' | 'settings';

export const DashboardApp: React.FC = () => {
  const { data } = useTubePulseStorage();
  const lang = data.settings.language;
  const isPro = data.settings.uiMode === 'pro';

  const initialTab = (() => {
    const hash = window.location.hash.replace('#', '');
    if (['overview', 'channels', 'history', 'wrapped', 'settings'].includes(hash)) {
      return hash as NavTab;
    }
    return 'overview';
  })();

  const [tab, setTab] = useState<NavTab>(initialTab);
  const [channelQuery, setChannelQuery] = useState('');
  const [channelSort, setChannelSort] = useState<'watchTime' | 'videosCount' | 'lastWatched'>('watchTime');
  const [historyQuery, setHistoryQuery] = useState('');
  const [historyFilter, setHistoryFilter] = useState<'all' | 'regular' | 'shorts'>('all');
  const [notice, setNotice] = useState<string | null>(null);
  const [welcomeDismissed, setWelcomeDismissed] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!isPro && tab === 'history') {
      setTab('overview');
    }
  }, [isPro, tab]);

  const isWelcomeParam =
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('welcome') === '1';

  const manifestVersion =
    typeof chrome !== 'undefined' && chrome.runtime?.getManifest
      ? chrome.runtime.getManifest().version
      : '1.2.0';

  const isFirefox =
    typeof navigator !== 'undefined' && /firefox/i.test(navigator.userAgent);
  const reviewUrl = isFirefox
    ? 'https://addons.mozilla.org/firefox/addon/tubepulse/'
    : 'https://chromewebstore.google.com/detail/tubepulse/hmafjlkbcklombchdmciohhcfkpmbeon/reviews';

  const showNotice = (msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice(null), 3000);
  };

  const allSummary = useMemo(() => summarizePeriod(data, null), [data]);
  const streak = useMemo(() => computeStreak(data.daily), [data.daily]);
  const persona = useMemo(() => computeViewerPersona(data, lang), [data, lang]);
  const heatmap = useMemo(() => computeHeatmap(data.daily, 16), [data.daily]);
  const hourly = useMemo(() => computeHourlyProfile(data.daily), [data.daily]);
  const categories = useMemo(() => computeCategoryBreakdown(data.videos), [data.videos]);
  const continueList = useMemo(() => computeContinueWatching(data.videos, 8), [data.videos]);

  const hasAnyData = Object.keys(data.daily).length > 0;

  const sortedChannels = useMemo(() => {
    const q = channelQuery.trim().toLowerCase();
    return Object.values(data.channels)
      .filter((ch) => !q || ch.name.toLowerCase().includes(q))
      .sort((a, b) => {
        if (channelSort === 'videosCount') {
          return b.videosCount + b.shortsCount - (a.videosCount + a.shortsCount);
        }
        if (channelSort === 'lastWatched') {
          return b.lastWatchedAt - a.lastWatchedAt;
        }
        return b.realWatchSec - a.realWatchSec;
      });
  }, [data.channels, channelQuery, channelSort]);

  const filteredVideos = useMemo(() => {
    const q = historyQuery.trim().toLowerCase();
    return Object.values(data.videos)
      .filter((v) => {
        if (historyFilter === 'regular' && v.isShort) return false;
        if (historyFilter === 'shorts' && !v.isShort) return false;
        if (!q) return true;
        return v.title.toLowerCase().includes(q) || v.channelName.toLowerCase().includes(q);
      })
      .sort((a, b) => b.lastWatchedAt - a.lastWatchedAt)
      .slice(0, 100);
  }, [data.videos, historyQuery, historyFilter]);

  const handleLoadDemo = async () => {
    await loadDemoData();
    showNotice(t(lang, 'demoLoaded'));
  };

  const handleExport = async () => {
    const json = await exportBackupJson();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `tubepulse-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      await importBackupJson(text);
      showNotice(t(lang, 'importSuccess'));
    } catch {
      showNotice(t(lang, 'importError'));
    } finally {
      e.target.value = '';
    }
  };

  const handleReset = async () => {
    if (window.confirm(t(lang, 'resetConfirm'))) {
      await resetAllStats();
    }
  };

  const handleClearToday = async () => {
    if (window.confirm(t(lang, 'clearTodayConfirm'))) {
      await clearTodayStats();
      showNotice(t(lang, 'clearTodayDone'));
    }
  };

  const handleClearVideosOnly = async () => {
    if (window.confirm(t(lang, 'clearVideosOnlyConfirm'))) {
      await clearVideoHistoryOnly();
      showNotice(t(lang, 'clearVideosOnlyDone'));
    }
  };

  const handleDeleteVideo = async (videoId: string) => {
    await deleteVideoFromHistory(videoId);
    showNotice(t(lang, 'videoDeleted'));
  };

  const regularSec = Math.max(0, allSummary.realWatchSec - allSummary.shortsWatchSec);

  const navItems: ReadonlyArray<{ id: NavTab; label: string; icon: React.ComponentType<{ size?: number; color?: string }> }> = [
    { id: 'overview', label: t(lang, 'navOverview'), icon: BarChart3 },
    { id: 'channels', label: t(lang, 'navChannels'), icon: Tv },
    ...(isPro ? [{ id: 'history' as const, label: t(lang, 'navHistory'), icon: History }] : []),
    { id: 'wrapped', label: t(lang, 'navWrapped'), icon: Sparkles },
    { id: 'settings', label: t(lang, 'navSettings'), icon: Settings }
  ];

  return (
    <div style={{ display: 'flex', minHeight: '100vh' }}>
      {/* Sidebar */}
      <aside
        style={{
          width: 244,
          flexShrink: 0,
          background: 'var(--bg-panel)',
          borderRight: '1px solid var(--border-subtle)',
          padding: 18,
          display: 'flex',
          flexDirection: 'column',
          gap: 16,
          position: 'sticky',
          top: 0,
          height: '100vh'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div
            style={{
              width: 34,
              height: 34,
              borderRadius: 10,
              background: isPro
                ? 'linear-gradient(135deg, var(--accent), var(--accent-2))'
                : 'var(--bg-card)',
              border: '1px solid var(--border-subtle)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
          >
            <Activity size={19} color={isPro ? '#fff' : 'var(--accent)'} />
          </div>
          <div>
            <div style={{ fontSize: 16, fontWeight: 900, letterSpacing: '-0.01em' }}>TubePulse</div>
            <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>v{manifestVersion} · Local First</div>
          </div>
        </div>

        {/* Simple / Pro Mode Switcher */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
          <div className="tp-segmented" style={{ width: '100%', display: 'grid', gridTemplateColumns: '1fr 1fr' }}>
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
            style={{ padding: '7px 8px', flexShrink: 0 }}
            title={data.settings.trackingPaused ? t(lang, 'resumeTracking') : t(lang, 'pauseTracking')}
            onClick={() => void saveSettings({ trackingPaused: !data.settings.trackingPaused })}
          >
            {data.settings.trackingPaused ? (
              <Play size={14} color="var(--good)" />
            ) : (
              <Pause size={14} color="var(--text-muted)" />
            )}
          </button>
        </div>

        <nav style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setTab(item.id)}
                style={{
                  border: '1px solid',
                  borderColor: active ? 'var(--border-strong)' : 'transparent',
                  background: active ? 'var(--bg-card)' : 'transparent',
                  color: active ? 'var(--text-main)' : 'var(--text-muted)',
                  borderRadius: 11,
                  padding: '10px 12px',
                  fontSize: 13.5,
                  fontWeight: 600,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                  textAlign: 'left'
                }}
              >
                <Icon size={16} color={active ? 'var(--accent)' : 'currentColor'} />
                {item.label}
              </button>
            );
          })}
        </nav>

        <div style={{ marginTop: 'auto', fontSize: 11.5, color: 'var(--text-dim)', lineHeight: 1.5 }}>
          <div>100% Chrome Local Storage</div>
          <div>Zero API keys · Zero tracking servers</div>
        </div>
      </aside>

      {/* Main Content */}
      <main style={{ flex: 1, padding: '26px 32px', maxWidth: 1180, margin: '0 auto' }}>
        {notice && (
          <div
            style={{
              marginBottom: 16,
              padding: '10px 14px',
              borderRadius: 12,
              background: 'var(--accent-2-soft)',
              border: '1px solid var(--accent-2)',
              color: 'var(--text-main)',
              fontSize: 13,
              fontWeight: 600
            }}
          >
            {notice}
          </div>
        )}

        {data.settings.trackingPaused && (
          <div
            className="tp-card"
            style={{
              marginBottom: 18,
              padding: '11px 16px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 12
            }}
          >
            <span style={{ fontSize: 13, color: 'var(--text-muted)', fontWeight: 600 }}>
              {t(lang, 'trackingPaused')}
            </span>
            <button
              className="tp-btn"
              style={{ padding: '6px 12px', fontSize: 12.5 }}
              onClick={() => void saveSettings({ trackingPaused: false })}
            >
              <Play size={13} /> {t(lang, 'resumeTracking')}
            </button>
          </div>
        )}

        {((isWelcomeParam && !welcomeDismissed) || (!hasAnyData && tab !== 'settings')) && (
          <div
            className="tp-card"
            style={{
              marginBottom: 22,
              background: 'linear-gradient(135deg, var(--accent-soft), var(--accent-2-soft))',
              borderColor: 'var(--border-strong)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 18,
              flexWrap: 'wrap'
            }}
          >
            <div style={{ maxWidth: 640 }}>
              <div style={{ fontSize: 17, fontWeight: 800, marginBottom: 4 }}>
                {t(lang, 'welcomeTitle')}
              </div>
              <div style={{ fontSize: 13.5, color: 'var(--text-muted)', lineHeight: 1.5 }}>
                {t(lang, 'welcomeDesc')}
              </div>
              <div style={{ fontSize: 12.5, color: 'var(--text-main)', marginTop: 10, display: 'flex', flexDirection: 'column', gap: 4 }}>
                <span>1. {t(lang, 'onboardingStep1')}</span>
                <span>2. {t(lang, 'onboardingStep2')}</span>
              </div>
            </div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
              <div className="tp-segmented">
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
              <a
                className="tp-btn"
                href="https://www.youtube.com/"
                target="_blank"
                rel="noreferrer"
                style={{ textDecoration: 'none' }}
              >
                <ExternalLink size={15} /> {t(lang, 'openYoutubeBtn')}
              </a>
              <button className="tp-btn tp-btn-primary" onClick={handleLoadDemo}>
                <Sparkles size={16} /> {t(lang, 'loadDemoBtn')}
              </button>
              {isWelcomeParam && hasAnyData && (
                <button
                  className="tp-btn"
                  aria-label={t(lang, 'dismissBtn')}
                  onClick={() => setWelcomeDismissed(true)}
                >
                  <X size={15} />
                </button>
              )}
            </div>
          </div>
        )}

        {!data.settings.reviewPromptDismissed &&
          (streak.activeDays >= 5 || Boolean(data.settings.hasExportedWrapped)) &&
          tab !== 'settings' && (
            <div
              className="tp-card"
              style={{
                marginBottom: 18,
                padding: '12px 16px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 14,
                flexWrap: 'wrap',
                borderColor: 'rgba(255, 196, 61, 0.35)',
                background: 'linear-gradient(90deg, rgba(255, 196, 61, 0.08), rgba(0, 229, 255, 0.04))'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <Star size={18} color="#ffc43d" />
                <div>
                  <div style={{ fontSize: 13.5, fontWeight: 700 }}>{t(lang, 'reviewBannerTitle')}</div>
                  <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{t(lang, 'reviewBannerDesc')}</div>
                </div>
              </div>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                <a
                  className="tp-btn tp-btn-primary"
                  href={reviewUrl}
                  target="_blank"
                  rel="noreferrer"
                  style={{ textDecoration: 'none', padding: '7px 12px', fontSize: 12.5 }}
                  onClick={() => void saveSettings({ reviewPromptDismissed: true })}
                >
                  <Star size={14} /> {t(lang, 'rateStoreBtn')}
                </a>
                <button
                  className="tp-btn"
                  style={{ padding: '7px 10px', fontSize: 12 }}
                  onClick={() => void saveSettings({ reviewPromptDismissed: true })}
                >
                  {t(lang, 'dismissBtn')}
                </button>
              </div>
            </div>
          )}

        {/* OVERVIEW */}
        {tab === 'overview' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            {/* Top KPI row */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: 14 }}>
              <div className="tp-card">
                <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-muted)', fontSize: 12 }}>
                  <span>{t(lang, 'totalWatchTime')}</span>
                  <Clock size={15} color="var(--accent)" />
                </div>
                <div className="tabular" style={{ fontSize: 26, fontWeight: 900, marginTop: 8 }}>
                  {formatCompactDuration(allSummary.realWatchSec)}
                </div>
                <div className="tabular" style={{ fontSize: 11.5, color: 'var(--text-muted)', marginTop: 4 }}>
                  {t(lang, 'contentConsumed')}: {formatCompactDuration(allSummary.contentWatchSec)}
                </div>
              </div>

              <div className="tp-card">
                <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-muted)', fontSize: 12 }}>
                  <span>{t(lang, 'timeSaved')}</span>
                  <Zap size={15} color="var(--accent-2)" />
                </div>
                <div className="tabular" style={{ fontSize: 26, fontWeight: 900, marginTop: 8, color: 'var(--accent-2)' }}>
                  +{formatCompactDuration(allSummary.timeSavedSec)}
                </div>
                <div className="tabular" style={{ fontSize: 11.5, color: 'var(--text-muted)', marginTop: 4 }}>
                  {t(lang, 'avgSpeed')}: {allSummary.avgSpeed.toFixed(2)}x
                </div>
              </div>

              <div className="tp-card">
                <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-muted)', fontSize: 12 }}>
                  <span>{t(lang, 'videosCompleted')}</span>
                  <Tv size={15} color="var(--accent)" />
                </div>
                <div className="tabular" style={{ fontSize: 26, fontWeight: 900, marginTop: 8 }}>
                  {allSummary.videosWatched + allSummary.shortsWatched}
                </div>
                <div className="tabular" style={{ fontSize: 11.5, color: 'var(--text-muted)', marginTop: 4 }}>
                  {allSummary.videosWatched} {t(lang, 'regularVideos')} · {allSummary.shortsWatched} Shorts
                </div>
              </div>

              <div className="tp-card">
                <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-muted)', fontSize: 12 }}>
                  <span>{t(lang, 'streak')}</span>
                  <Flame size={15} color="#f97316" />
                </div>
                <div className="tabular" style={{ fontSize: 26, fontWeight: 900, marginTop: 8 }}>
                  {streak.current} {t(lang, 'days')}
                </div>
                <div className="tabular" style={{ fontSize: 11.5, color: 'var(--text-muted)', marginTop: 4 }}>
                  {t(lang, 'bestStreak')}: {streak.best} · {t(lang, 'activeDays')}: {streak.activeDays}
                </div>
              </div>
            </div>

            {/* Persona + Heatmap */}
            <div style={{ display: 'grid', gridTemplateColumns: '320px 1fr', gap: 16 }}>
              <div
                className="tp-card"
                style={{
                  background: 'linear-gradient(155deg, var(--accent-soft), var(--bg-panel) 65%)',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between'
                }}
              >
                <div>
                  <span className="tp-badge">{persona.badge}</span>
                  <h3 style={{ margin: '12px 0 6px', fontSize: 21, fontWeight: 800 }}>
                    {persona.title}
                  </h3>
                  <p style={{ margin: 0, fontSize: 13, color: 'var(--text-muted)', lineHeight: 1.55 }}>
                    {persona.subtitle}
                  </p>
                </div>
                <button
                  className="tp-btn"
                  style={{ marginTop: 16 }}
                  onClick={() => setTab('wrapped')}
                >
                  <Award size={15} /> {t(lang, 'navWrapped')}
                </button>
              </div>

              <div className="tp-card">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
                  <div style={{ fontSize: 14, fontWeight: 700 }}>{t(lang, 'heatmapTitle')}</div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11, color: 'var(--text-dim)' }}>
                    <span>{t(lang, 'less')}</span>
                    {[0.05, 0.3, 0.55, 0.8, 1].map((op, i) => (
                      <span
                        key={i}
                        style={{
                          width: 11,
                          height: 11,
                          borderRadius: 3,
                          background:
                            i === 0
                              ? 'rgba(255,255,255,0.06)'
                              : `color-mix(in srgb, var(--accent) ${Math.round(op * 100)}%, #141824)`
                        }}
                      />
                    ))}
                    <span>{t(lang, 'more')}</span>
                  </div>
                </div>
                <HeatmapGrid grid={heatmap} />
              </div>
            </div>

            {/* Hourly Chronotype + Split & Categories */}
            <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: 16 }}>
              <div className="tp-card">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                  <span style={{ fontSize: 14, fontWeight: 700 }}>{t(lang, 'hourlyTitle')}</span>
                  <span className="tp-badge tp-badge-cyan tabular">
                    {t(lang, 'peakHour')}: {String(hourly.peakHour).padStart(2, '0')}:00
                  </span>
                </div>
                <HourlyChart hourlySec={hourly.hourlySec} peakHour={hourly.peakHour} />
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                <div className="tp-card">
                  <div style={{ fontSize: 14, fontWeight: 700, marginBottom: 12 }}>
                    {t(lang, 'splitTitle')}
                  </div>
                  <SplitBar
                    regularSec={regularSec}
                    shortsSec={allSummary.shortsWatchSec}
                    regularLabel={t(lang, 'regularVideos')}
                    shortsLabel={t(lang, 'shortsRatio')}
                  />
                </div>

                <div className="tp-card">
                  <div style={{ fontSize: 14, fontWeight: 700, marginBottom: 10 }}>
                    {t(lang, 'categoriesTitle')}
                  </div>
                  {categories.length === 0 ? (
                    <div style={{ fontSize: 12.5, color: 'var(--text-dim)' }}>{t(lang, 'noDataYet')}</div>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                      {categories.slice(0, 4).map((cat) => (
                        <div key={cat.category} style={{ fontSize: 12.5 }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 3 }}>
                            <span>{cat.category}</span>
                            <span className="tabular" style={{ color: 'var(--text-muted)' }}>
                              {formatCompactDuration(cat.realWatchSec)} ({Math.round(cat.share * 100)}%)
                            </span>
                          </div>
                          <div style={{ height: 5, borderRadius: 999, background: 'rgba(255,255,255,0.06)' }}>
                            <div
                              style={{
                                height: '100%',
                                width: `${Math.round(cat.share * 100)}%`,
                                borderRadius: 999,
                                background: 'linear-gradient(90deg, var(--accent), var(--accent-2))'
                              }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* CHANNELS */}
        {tab === 'channels' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div style={{ display: 'flex', gap: 10, justifyContent: 'space-between', flexWrap: 'wrap' }}>
              <div style={{ position: 'relative', flex: '1 1 260px', maxWidth: 400 }}>
                <Search
                  size={15}
                  color="var(--text-dim)"
                  style={{ position: 'absolute', left: 12, top: 11 }}
                />
                <input
                  className="tp-input"
                  style={{ width: '100%', paddingLeft: 36 }}
                  placeholder={t(lang, 'channelsSearch')}
                  value={channelQuery}
                  onChange={(e) => setChannelQuery(e.target.value)}
                />
              </div>
              <select
                className="tp-select"
                value={channelSort}
                onChange={(e) =>
                  setChannelSort(e.target.value as 'watchTime' | 'videosCount' | 'lastWatched')
                }
              >
                <option value="watchTime">{t(lang, 'sortWatchTime')}</option>
                <option value="videosCount">{t(lang, 'sortVideosCount')}</option>
                <option value="lastWatched">{t(lang, 'sortLastWatched')}</option>
              </select>
            </div>

            {sortedChannels.length === 0 ? (
              <div className="tp-card" style={{ color: 'var(--text-muted)' }}>
                {t(lang, 'noChannelsMatch')}
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {sortedChannels.map((ch, idx) => {
                  const maxSec = Math.max(1, sortedChannels[0]?.realWatchSec ?? 1);
                  const pct = Math.round((ch.realWatchSec / maxSec) * 100);
                  return (
                    <div key={ch.name} className="tp-card" style={{ padding: 14 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                          <span className="tp-badge tp-badge-cyan tabular">#{idx + 1}</span>
                          <span style={{ fontSize: 15, fontWeight: 700 }}>{ch.name}</span>
                          {ch.url && (
                            <a href={ch.url} target="_blank" rel="noreferrer" style={{ color: 'var(--text-muted)' }}>
                              <ExternalLink size={14} />
                            </a>
                          )}
                        </div>
                        <div className="tabular" style={{ fontSize: 13.5, fontWeight: 700 }}>
                          {formatCompactDuration(ch.realWatchSec)} · {ch.videosCount + ch.shortsCount}{' '}
                          {t(lang, 'videosShort')}
                        </div>
                      </div>
                      <div style={{ height: 6, borderRadius: 999, background: 'rgba(255,255,255,0.06)' }}>
                        <div
                          style={{
                            height: '100%',
                            width: `${pct}%`,
                            borderRadius: 999,
                            background: 'linear-gradient(90deg, var(--accent), var(--accent-2))'
                          }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* HISTORY & CONTINUE WATCHING (Pro Mode) */}
        {tab === 'history' && isPro && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            {data.settings.saveVideoHistory === false && (
              <div
                className="tp-card"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 14,
                  flexWrap: 'wrap'
                }}
              >
                <div style={{ fontSize: 13.5, color: 'var(--text-muted)', lineHeight: 1.5, maxWidth: 620 }}>
                  {t(lang, 'historyDisabledBanner')}
                </div>
                <button
                  className="tp-btn tp-btn-primary"
                  onClick={() => void saveSettings({ saveVideoHistory: true })}
                >
                  {t(lang, 'enableHistoryBtn')}
                </button>
              </div>
            )}

            {continueList.length > 0 && (
              <div className="tp-card">
                <div style={{ fontSize: 15, fontWeight: 800, marginBottom: 12 }}>
                  {t(lang, 'continueWatching')}
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 10 }}>
                  {continueList.map((v) => {
                    const pct = v.durationSec > 0 ? Math.min(100, Math.round((v.lastPositionSec / v.durationSec) * 100)) : 0;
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
                          borderRadius: 12,
                          padding: 12,
                          border: '1px solid var(--border-subtle)'
                        }}
                      >
                        <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 4 }}>{v.title}</div>
                        <div style={{ fontSize: 11.5, color: 'var(--text-muted)', marginBottom: 8 }}>
                          {v.channelName}
                        </div>
                        <div style={{ height: 5, borderRadius: 999, background: 'rgba(255,255,255,0.08)', marginBottom: 5 }}>
                          <div style={{ height: '100%', width: `${pct}%`, borderRadius: 999, background: 'var(--accent)' }} />
                        </div>
                        <div className="tabular" style={{ fontSize: 11, color: 'var(--accent-2)', fontWeight: 600 }}>
                          {t(lang, 'resumeAt')} {formatDuration(v.lastPositionSec)} / {formatDuration(v.durationSec)}
                        </div>
                      </a>
                    );
                  })}
                </div>
              </div>
            )}

            <div style={{ display: 'flex', gap: 10, justifyContent: 'space-between', flexWrap: 'wrap' }}>
              <div style={{ position: 'relative', flex: '1 1 260px', maxWidth: 420 }}>
                <Search size={15} color="var(--text-dim)" style={{ position: 'absolute', left: 12, top: 11 }} />
                <input
                  className="tp-input"
                  style={{ width: '100%', paddingLeft: 36 }}
                  placeholder={t(lang, 'historySearch')}
                  value={historyQuery}
                  onChange={(e) => setHistoryQuery(e.target.value)}
                />
              </div>
              <div style={{ display: 'flex', gap: 6 }}>
                {(['all', 'regular', 'shorts'] as const).map((f) => (
                  <button
                    key={f}
                    className={`tp-btn ${historyFilter === f ? 'tp-btn-primary' : ''}`}
                    onClick={() => setHistoryFilter(f)}
                  >
                    {f === 'all' ? t(lang, 'filterAll') : f === 'regular' ? t(lang, 'filterRegular') : t(lang, 'filterShorts')}
                  </button>
                ))}
              </div>
            </div>

            {filteredVideos.length === 0 ? (
              <div className="tp-card" style={{ color: 'var(--text-muted)' }}>
                {t(lang, 'noHistoryMatch')}
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {filteredVideos.map((v) => (
                  <div
                    key={v.id}
                    className="tp-card"
                    style={{
                      padding: 13,
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: 14
                    }}
                  >
                    <div style={{ minWidth: 0 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        {v.isShort && <span className="tp-badge">Shorts</span>}
                        {v.isMusic && <span className="tp-badge tp-badge-cyan">YT Music</span>}
                        <a
                          href={
                            v.isShort
                              ? `https://www.youtube.com/shorts/${encodeURIComponent(v.id)}`
                              : v.isMusic
                                ? `https://music.youtube.com/watch?v=${encodeURIComponent(v.id)}`
                                : `https://www.youtube.com/watch?v=${encodeURIComponent(v.id)}`
                          }
                          target="_blank"
                          rel="noreferrer"
                          style={{
                            color: 'var(--text-main)',
                            fontWeight: 700,
                            fontSize: 13.5,
                            textDecoration: 'none'
                          }}
                        >
                          {v.title}
                        </a>
                      </div>
                      <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 3 }}>
                        {v.channelName} · {v.category} · {new Date(v.lastWatchedAt).toLocaleDateString(getIntlLocale(lang))}
                      </div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexShrink: 0 }}>
                      <div className="tabular" style={{ textAlign: 'right' }}>
                        <div style={{ fontWeight: 700, fontSize: 13.5 }}>
                          {formatCompactDuration(v.realWatchSec)}
                        </div>
                        {v.timeSavedSec >= 5 && (
                          <div style={{ fontSize: 11, color: 'var(--accent-2)' }}>
                            +{formatCompactDuration(v.timeSavedSec)} saved
                          </div>
                        )}
                      </div>
                      <button
                        className="tp-btn"
                        style={{ padding: '6px 8px' }}
                        title={t(lang, 'dismissBtn')}
                        onClick={() => void handleDeleteVideo(v.id)}
                      >
                        <Trash2 size={14} color="var(--text-muted)" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* WRAPPED */}
        {tab === 'wrapped' && <WrappedView data={data} />}

        {/* SETTINGS */}
        {tab === 'settings' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16, maxWidth: 760 }}>
            {/* Mode & Appearance */}
            <div className="tp-card" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
                <div>
                  <div style={{ fontSize: 14, fontWeight: 700 }}>{t(lang, 'settingsMode')}</div>
                  <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>
                    {t(lang, 'settingsModeHint')}
                  </div>
                </div>
                <div className="tp-segmented">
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
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: 14, fontWeight: 600 }}>{t(lang, 'settingsLanguage')}</span>
                <select
                  className="tp-select"
                  value={data.settings.language}
                  onChange={(e) => saveSettings({ language: e.target.value as Language })}
                >
                  {SUPPORTED_LANGUAGES.map((opt) => (
                    <option key={opt.code} value={opt.code}>
                      {opt.nativeLabel}
                    </option>
                  ))}
                </select>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: 14, fontWeight: 600 }}>{t(lang, 'settingsTheme')}</span>
                <select
                  className="tp-select"
                  value={data.settings.accentTheme}
                  onChange={(e) => saveSettings({ accentTheme: e.target.value as AccentTheme })}
                >
                  <option value="slate">{t(lang, 'themeSlate')}</option>
                  <option value="crimson">Crimson Pulse</option>
                  <option value="cyber">Cyber Neon</option>
                  <option value="emerald">Emerald Telemetry</option>
                </select>
              </div>
            </div>

            {/* Privacy & Tracking Controls */}
            <div className="tp-card" style={{ display: 'flex', flexDirection: 'column', gap: 15 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 15, fontWeight: 800 }}>
                <Lock size={16} color="var(--accent-2)" /> {t(lang, 'settingsPrivacyTitle')}
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 14 }}>
                <span style={{ fontSize: 14 }}>{t(lang, 'settingsPauseTracking')}</span>
                <label className="tp-switch">
                  <input
                    type="checkbox"
                    checked={data.settings.trackingPaused}
                    onChange={(e) => saveSettings({ trackingPaused: e.target.checked })}
                  />
                  <span className="tp-slider" />
                </label>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 14 }}>
                <div>
                  <div style={{ fontSize: 14 }}>{t(lang, 'settingsSaveHistory')}</div>
                  <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>
                    {t(lang, 'settingsSaveHistoryHint')}
                  </div>
                </div>
                <label className="tp-switch">
                  <input
                    type="checkbox"
                    checked={data.settings.saveVideoHistory}
                    onChange={(e) => saveSettings({ saveVideoHistory: e.target.checked })}
                  />
                  <span className="tp-slider" />
                </label>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 14 }}>
                <div>
                  <div style={{ fontSize: 14 }}>{t(lang, 'settingsEnableLimit')}</div>
                  <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>
                    {t(lang, 'settingsEnableLimitHint')}
                  </div>
                </div>
                <label className="tp-switch">
                  <input
                    type="checkbox"
                    checked={data.settings.enableDailyLimit}
                    onChange={(e) => saveSettings({ enableDailyLimit: e.target.checked })}
                  />
                  <span className="tp-slider" />
                </label>
              </div>

              {data.settings.enableDailyLimit && (
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 16 }}>
                  <span style={{ fontSize: 14, fontWeight: 600 }}>
                    {t(lang, 'settingsGoal')}:{' '}
                    <strong className="tabular">{data.settings.dailyGoalMin}m</strong>
                  </span>
                  <input
                    type="range"
                    min={15}
                    max={360}
                    step={15}
                    value={data.settings.dailyGoalMin}
                    onChange={(e) => saveSettings({ dailyGoalMin: Number(e.target.value) })}
                  />
                </div>
              )}

              {(
                [
                  ['showOverlay', t(lang, 'settingsOverlay')],
                  ['overlayDefaultCollapsed', t(lang, 'settingsCollapsed')],
                  ['trackShorts', t(lang, 'settingsShorts')]
                ] as const
              ).map(([key, label]) => (
                <div key={key} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 14 }}>
                  <span style={{ fontSize: 14 }}>{label}</span>
                  <label className="tp-switch">
                    <input
                      type="checkbox"
                      checked={data.settings[key]}
                      onChange={(e) => saveSettings({ [key]: e.target.checked })}
                    />
                    <span className="tp-slider" />
                  </label>
                </div>
              ))}
            </div>

            {/* Network Transparency & Open Source */}
            <div className="tp-card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 15, fontWeight: 800 }}>
                <ShieldCheck size={16} color="var(--good)" /> {t(lang, 'networkTransparencyTitle')}
              </div>
              <div style={{ fontSize: 13, color: 'var(--text-muted)', lineHeight: 1.55 }}>
                {t(lang, 'networkLocalOnlyDesc')}
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 14 }}>
                <div>
                  <div style={{ fontSize: 14 }}>{t(lang, 'settingsRyd')}</div>
                  <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>
                    {t(lang, 'settingsRydHint')}
                  </div>
                </div>
                <label className="tp-switch">
                  <input
                    type="checkbox"
                    checked={data.settings.enableDislikeApi}
                    onChange={(e) => saveSettings({ enableDislikeApi: e.target.checked })}
                  />
                  <span className="tp-slider" />
                </label>
              </div>
              <div>
                <a
                  className="tp-btn"
                  href="https://github.com/dzienisz/tubepulse"
                  target="_blank"
                  rel="noreferrer"
                  style={{ textDecoration: 'none' }}
                >
                  <ExternalLink size={15} /> {t(lang, 'openSourceBtn')}
                </a>
              </div>
            </div>

            <div className="tp-card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 15, fontWeight: 800 }}>
                <Database size={16} color="var(--accent-2)" /> {t(lang, 'dataManagement')}
              </div>
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                <button className="tp-btn tp-btn-primary" onClick={handleLoadDemo}>
                  <Sparkles size={15} /> {t(lang, 'loadDemoBtn')}
                </button>
                <button className="tp-btn" onClick={handleExport}>
                  <Download size={15} /> {t(lang, 'exportJson')}
                </button>
                <button className="tp-btn" onClick={() => fileInputRef.current?.click()}>
                  <Upload size={15} /> {t(lang, 'importJson')}
                </button>
                <button className="tp-btn" onClick={handleClearToday}>
                  <Trash2 size={15} /> {t(lang, 'clearTodayBtn')}
                </button>
                <button className="tp-btn" onClick={handleClearVideosOnly}>
                  <Trash2 size={15} /> {t(lang, 'clearVideosOnlyBtn')}
                </button>
                <button className="tp-btn tp-btn-danger" onClick={handleReset}>
                  <RotateCcw size={15} /> {t(lang, 'resetData')}
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="application/json"
                  style={{ display: 'none' }}
                  onChange={handleImportFile}
                />
              </div>
            </div>

            <div className="tp-card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 15, fontWeight: 800 }}>
                <Star size={16} color="#ffc43d" /> {t(lang, 'feedbackCardTitle')}
              </div>
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                <a
                  className="tp-btn tp-btn-primary"
                  href={reviewUrl}
                  target="_blank"
                  rel="noreferrer"
                  style={{ textDecoration: 'none' }}
                >
                  <Star size={15} /> {t(lang, 'rateStoreBtn')}
                </a>
                <a
                  className="tp-btn"
                  href="https://github.com/dzienisz/tubepulse/issues"
                  target="_blank"
                  rel="noreferrer"
                  style={{ textDecoration: 'none' }}
                >
                  <ExternalLink size={15} /> {t(lang, 'reportBugBtn')}
                </a>
                <a
                  className="tp-btn"
                  href="https://dzienko.dev/tubepulse.html"
                  target="_blank"
                  rel="noreferrer"
                  style={{ textDecoration: 'none' }}
                >
                  <ExternalLink size={15} /> {t(lang, 'visitWebsiteBtn')}
                </a>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};
