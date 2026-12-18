import { describe, expect, it } from 'vitest';
import {
  applyHeartbeat,
  computeCategoryBreakdown,
  computeContinueWatching,
  computeHeatmap,
  computeStreak,
  computeVideoHealth,
  computeViewerPersona,
  formatCompactDuration,
  formatCompactNumber,
  formatDetailedDuration,
  formatDuration,
  formatFinishTime,
  getLocalDateKey,
  inferCategory
} from '../analytics';
import { getRouteVideoInfo, parseCompactCount } from '../../content/metadata';
import { createEmptyStorage, generateDemoData } from '../storage';
import {
  SUPPORTED_LANGUAGES,
  getIntlLocale,
  getTranslations,
  normalizeLanguageTag,
  type TranslationKey
} from '../i18n';

describe('TubePulse analytics engine', () => {
  it('formats durations, numbers, and finish times accurately', () => {
    expect(formatDuration(65)).toBe('1:05');
    expect(formatDuration(3661)).toBe('1:01:01');
    expect(formatCompactDuration(45)).toBe('45s');
    expect(formatCompactDuration(3900)).toBe('1h 5m');
    expect(formatDetailedDuration(45)).toBe('45s');
    expect(formatDetailedDuration(125)).toBe('2m 5s');
    expect(formatDetailedDuration(3665)).toBe('1h 1m 5s');
    expect(formatCompactNumber(15400, 'en')).toBe('15.4K');
    expect(formatCompactNumber(2_350_000, 'pl')).toBe('2.4M');

    const base = new Date(2026, 5, 10, 14, 0, 0).getTime();
    // 1800s video at 2x speed = 900s (15 min) real time -> 14:15
    expect(formatFinishTime(1800, 2, base)).toBe('14:15');
  });

  it('tracks real watch time, speed time-saved, sessions, and Shorts separately', () => {
    let state = createEmptyStorage();
    const ts = new Date(2026, 11, 8, 21, 30, 0).getTime();
    const dayKey = getLocalDateKey(ts);

    // 10s real at 1.5x -> 15s content, 5s saved
    state = applyHeartbeat(state, {
      sessionId: 'sess_1',
      videoId: 'vid_abc',
      title: 'TypeScript Compiler Deep Dive',
      channelName: 'CodeLab',
      channelUrl: 'https://www.youtube.com/@CodeLab',
      isShort: false,
      category: '',
      durationSec: 600,
      deltaRealSec: 10,
      playbackRate: 1.5,
      currentTimeSec: 45,
      ended: false,
      tags: ['typescript', 'programming'],
      timestampMs: ts
    });

    // Same session second heartbeat should not double-count videosWatched
    state = applyHeartbeat(state, {
      sessionId: 'sess_1',
      videoId: 'vid_abc',
      title: 'TypeScript Compiler Deep Dive',
      channelName: 'CodeLab',
      channelUrl: 'https://www.youtube.com/@CodeLab',
      isShort: false,
      category: '',
      durationSec: 600,
      deltaRealSec: 10,
      playbackRate: 1.5,
      currentTimeSec: 60,
      ended: false,
      tags: ['typescript'],
      timestampMs: ts + 10_000
    });

    // Add a Short
    state = applyHeartbeat(state, {
      sessionId: 'sess_short_1',
      videoId: 'short_1',
      title: 'Quick Tip #shorts',
      channelName: 'CodeLab',
      channelUrl: 'https://www.youtube.com/@CodeLab',
      isShort: true,
      category: '',
      durationSec: 30,
      deltaRealSec: 12,
      playbackRate: 1,
      currentTimeSec: 28,
      ended: true,
      tags: [],
      timestampMs: ts + 20_000
    });

    const daily = state.daily[dayKey];
    expect(daily.realWatchSec).toBe(32);
    expect(daily.contentWatchSec).toBe(42);
    expect(daily.timeSavedSec).toBe(10);
    expect(daily.videosWatched).toBe(1);
    expect(daily.shortsWatched).toBe(1);
    expect(daily.shortsWatchSec).toBe(12);
    expect(daily.hourlySec[21]).toBe(32);

    expect(state.videos['vid_abc'].category).toBe('Tech & Code');
    expect(state.videos['vid_abc'].watchCount).toBe(1);
    expect(state.channels['CodeLab'].videosCount).toBe(1);
    expect(state.channels['CodeLab'].shortsCount).toBe(1);
  });

  it('respects trackShorts = false setting', () => {
    let state = createEmptyStorage();
    state = { ...state, settings: { ...state.settings, trackShorts: false } };
    const next = applyHeartbeat(state, {
      sessionId: 's1',
      videoId: 'sh1',
      title: 'Short',
      channelName: 'Chan',
      channelUrl: '',
      isShort: true,
      category: '',
      durationSec: 30,
      deltaRealSec: 10,
      playbackRate: 1,
      currentTimeSec: 10,
      ended: false,
      tags: []
    });
    expect(Object.keys(next.daily)).toHaveLength(0);
  });

  it('computes video health grades and RYD approval ratios', () => {
    const now = new Date('2026-12-08T12:00:00Z').getTime();
    const great = computeVideoHealth(100_000, 6500, 120, 900, '2026-12-03T12:00:00Z', now);
    expect(great.grade).toBe('S+');
    expect(great.approvalRatio).toBeGreaterThan(98);
    expect(great.viewsPerDay).toBeCloseTo(20_000, 0);

    const weak = computeVideoHealth(100_000, 500, 500, 20, '2026-12-03T12:00:00Z', now);
    expect(weak.grade).toBe('C');
    expect(weak.approvalRatio).toBeCloseTo(50, 1);

    // Mega-viral high-approval classic should not be penalized for lower L/V %
    const viral = computeVideoHealth(1_850_000_000, 19_500_000, 523_000, 2_400_000, '2009-10-24T00:00:00Z', now);
    expect(viral.score).toBeGreaterThanOrEqual(80);
    expect(['S+', 'S']).toContain(viral.grade);

    // Heavily disliked high-velocity clickbait must still stay C
    const clickbait = computeVideoHealth(1_000_000, 5_000, 15_000, 200, '2026-12-06T12:00:00Z', now);
    expect(clickbait.grade).toBe('C');
  });

  it('parses localized compact YouTube counts accurately', () => {
    expect(parseCompactCount('2,4 mln')).toBe(2_400_000);
    expect(parseCompactCount('2.4M')).toBe(2_400_000);
    expect(parseCompactCount('124 tys.')).toBe(124_000);
    expect(parseCompactCount('240万')).toBe(2_400_000);
    expect(parseCompactCount('1,846,892,664')).toBe(1_846_892_664);
    expect(parseCompactCount('45.2K')).toBe(45_200);
    expect(parseCompactCount('')).toBe(0);
  });

  it('supports YouTube Music routes, background playback bridge IDs, and Music defaults', () => {
    expect(getRouteVideoInfo('https://music.youtube.com/watch?v=dQw4w9WgXcQ')).toEqual({
      videoId: 'dQw4w9WgXcQ',
      isShort: false,
      isMusic: true
    });
    expect(getRouteVideoInfo('https://music.youtube.com/library', 'track_123')).toEqual({
      videoId: 'track_123',
      isShort: false,
      isMusic: true
    });
    expect(getRouteVideoInfo('https://music.youtube.com/library')).toBeNull();

    let state = createEmptyStorage();
    state = applyHeartbeat(state, {
      sessionId: 'ytm_1',
      videoId: 'track_123',
      title: 'Midnight City',
      channelName: 'M83',
      channelUrl: '',
      isShort: false,
      isMusic: true,
      category: '',
      durationSec: 243,
      deltaRealSec: 15,
      playbackRate: 1,
      currentTimeSec: 15,
      ended: false,
      tags: []
    });
    expect(state.videos['track_123'].isMusic).toBe(true);
    expect(state.videos['track_123'].category).toBe('Music');
  });

  it('computes streaks, heatmaps, categories, continue-watching, and personas', () => {
    const now = new Date(2026, 11, 8, 20, 0, 0).getTime();
    const demo = generateDemoData(now);

    const streak = computeStreak(demo.daily, getLocalDateKey(now));
    expect(streak.current).toBeGreaterThanOrEqual(10);
    expect(streak.best).toBeGreaterThanOrEqual(streak.current);
    expect(streak.activeDays).toBeGreaterThan(50);

    const grid = computeHeatmap(demo.daily, 16, new Date(now));
    expect(grid).toHaveLength(16);
    expect(grid[0]).toHaveLength(7);

    const categories = computeCategoryBreakdown(demo.videos);
    expect(categories.length).toBeGreaterThan(1);

    const cont = computeContinueWatching(demo.videos);
    expect(cont.some((v) => v.id === 'demo_pl_04')).toBe(true);

    const persona = computeViewerPersona(demo, 'pl');
    expect(persona.title.length).toBeGreaterThan(2);
    expect(inferCategory('', 'React Tutorial', [])).toBe('Tech & Code');

    const empty = createEmptyStorage();
    expect(empty.settings.uiMode).toBe('simple');
    expect(empty.settings.accentTheme).toBe('slate');
    expect(empty.settings.enableDailyLimit).toBe(false);
    expect(empty.settings.trackingPaused).toBe(false);
    expect(empty.settings.saveVideoHistory).toBe(true);
    expect(empty.settings.reviewPromptDismissed).toBe(false);
    expect(empty.settings.hasExportedWrapped).toBe(false);
  });

  it('respects trackingPaused = true and saveVideoHistory = false privacy controls', () => {
    const ts = new Date(2026, 11, 15, 18, 0, 0).getTime();
    const dayKey = getLocalDateKey(ts);

    // trackingPaused = true skips recording completely
    let pausedState = createEmptyStorage();
    pausedState = { ...pausedState, settings: { ...pausedState.settings, trackingPaused: true } };
    const afterPaused = applyHeartbeat(pausedState, {
      sessionId: 'sess_paused',
      videoId: 'vid_p',
      title: 'Private Video',
      channelName: 'Chan',
      channelUrl: '',
      isShort: false,
      category: '',
      durationSec: 120,
      deltaRealSec: 15,
      playbackRate: 1,
      currentTimeSec: 15,
      ended: false,
      tags: [],
      timestampMs: ts
    });
    expect(Object.keys(afterPaused.daily)).toHaveLength(0);
    expect(Object.keys(afterPaused.channels)).toHaveLength(0);
    expect(Object.keys(afterPaused.videos)).toHaveLength(0);

    // saveVideoHistory = false tracks daily & channel totals cleanly without saving videos or double-counting
    let noHistory = createEmptyStorage();
    noHistory = { ...noHistory, settings: { ...noHistory.settings, saveVideoHistory: false } };
    noHistory = applyHeartbeat(noHistory, {
      sessionId: 'sess_priv_1',
      videoId: 'vid_priv',
      title: 'Secret Title',
      channelName: 'TechChan',
      channelUrl: '',
      isShort: false,
      category: '',
      durationSec: 300,
      deltaRealSec: 12,
      playbackRate: 1,
      currentTimeSec: 12,
      ended: false,
      tags: [],
      timestampMs: ts
    });
    noHistory = applyHeartbeat(noHistory, {
      sessionId: 'sess_priv_1',
      videoId: 'vid_priv',
      title: 'Secret Title',
      channelName: 'TechChan',
      channelUrl: '',
      isShort: false,
      category: '',
      durationSec: 300,
      deltaRealSec: 8,
      playbackRate: 1,
      currentTimeSec: 20,
      ended: false,
      tags: [],
      timestampMs: ts + 8000
    });

    expect(Object.keys(noHistory.videos)).toHaveLength(0);
    expect(noHistory.daily[dayKey].realWatchSec).toBe(20);
    expect(noHistory.daily[dayKey].videosWatched).toBe(1);
    expect(noHistory.channels['TechChan'].realWatchSec).toBe(20);
    expect(noHistory.channels['TechChan'].videosCount).toBe(1);
    expect(noHistory.lastTrackedSessionId).toBe('sess_priv_1');
  });
});

describe('TubePulse i18n localization', () => {
  it('provides 100% key parity and preserves placeholders across all 12 languages', () => {
    expect(SUPPORTED_LANGUAGES).toHaveLength(12);
    const enDict = getTranslations('en');
    const enKeys = Object.keys(enDict) as TranslationKey[];

    for (const option of SUPPORTED_LANGUAGES) {
      const dict = getTranslations(option.code);
      for (const key of enKeys) {
        expect(dict[key], `Missing translation ${option.code}.${key}`).toBeTruthy();
        expect(dict[key].trim().length, `Empty translation ${option.code}.${key}`).toBeGreaterThan(0);

        const expectedVars = enDict[key].match(/\{[a-z]+\}/g) ?? [];
        for (const v of expectedVars) {
          expect(dict[key], `Missing placeholder ${v} in ${option.code}.${key}`).toContain(v);
        }
      }
      expect(getIntlLocale(option.code)).toBe(option.intlLocale);
    }
  });

  it('normalizes browser locale tags and defaults unsupported locales to English', () => {
    expect(normalizeLanguageTag('pl-PL')).toBe('pl');
    expect(normalizeLanguageTag('pt-BR')).toBe('pt');
    expect(normalizeLanguageTag('pt_PT')).toBe('pt');
    expect(normalizeLanguageTag('es-MX')).toBe('es');
    expect(normalizeLanguageTag('zh-CN')).toBe('zh');
    expect(normalizeLanguageTag('zh_TW')).toBe('zh');
    expect(normalizeLanguageTag('ja')).toBe('ja');
    expect(normalizeLanguageTag('ko-KR')).toBe('ko');
    expect(normalizeLanguageTag('hi-IN')).toBe('hi');
    expect(normalizeLanguageTag('id-ID')).toBe('id');
    expect(normalizeLanguageTag('sv-SE')).toBe('en');
    expect(normalizeLanguageTag(undefined)).toBe('en');
  });

  it('computes localized viewer personas across multiple languages', () => {
    const now = new Date(2026, 11, 8, 20, 0, 0).getTime();
    const demo = generateDemoData(now);

    for (const lang of ['en', 'pl', 'es', 'ja', 'hi', 'zh'] as const) {
      const persona = computeViewerPersona(demo, lang);
      expect(persona.badge.length).toBeGreaterThan(1);
      expect(persona.title.length).toBeGreaterThan(1);
      expect(persona.subtitle.length).toBeGreaterThan(5);
    }
  });
});
