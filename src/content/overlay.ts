import {
  computeVideoHealth,
  formatCompactDuration,
  formatCompactNumber,
  formatFinishTime,
  inferCategory
} from '../shared/analytics';
import { getIntlLocale, t } from '../shared/i18n';
import type { Language, RydData, StorageSchema, UserSettings } from '../shared/types';
import type { VideoMetadata } from './metadata';
import overlayCss from './overlay.css?inline';
import type { TrackerStateSnapshot } from './tracker';

const ROOT_ID = 'tubepulse-overlay-root';
const SPEED_PRESETS = [1, 1.25, 1.5, 1.75, 2];

export class YouTubeOverlay {
  private hostEl: HTMLDivElement | null = null;
  private shadow: ShadowRoot | null = null;
  private cardCollapsed = false;
  private drawerOpen = true;
  private settings: UserSettings | null = null;
  private storageData: StorageSchema | null = null;
  private currentVideoId: string | null = null;
  private rydData: RydData | null = null;
  private metadata: VideoMetadata | null = null;
  private getSnapshot: () => TrackerStateSnapshot;
  private getVideoEl: () => HTMLVideoElement | null;
  private uiRefreshTimer: number | null = null;

  constructor(
    getSnapshot: () => TrackerStateSnapshot,
    getVideoEl: () => HTMLVideoElement | null
  ) {
    this.getSnapshot = getSnapshot;
    this.getVideoEl = getVideoEl;
  }

  private getMusicDockMode(): 'docked' | 'floating' | null {
    if (!this.metadata?.isMusic) return null;
    const openPanel = document.querySelector('ytmusic-player-page[player-page-open] #side-panel');
    if (openPanel) {
      const rect = openPanel.getBoundingClientRect();
      if (rect.width > 120 && rect.height > 80) return 'docked';
    }
    const sidePanel = document.querySelector('ytmusic-player-page #side-panel');
    if (sidePanel) {
      const rect = sidePanel.getBoundingClientRect();
      if (rect.width > 200 && rect.height > 120) return 'docked';
    }
    return 'floating';
  }

  private applyHostAttributes(host: HTMLDivElement): void {
    host.setAttribute('data-accent', this.settings?.accentTheme || 'slate');
    host.setAttribute('data-mode', this.settings?.uiMode || 'simple');
    const mode = this.getMusicDockMode();
    if (mode === 'docked') {
      host.setAttribute('data-music-docked', 'true');
      host.removeAttribute('data-music-floating');
    } else if (mode === 'floating') {
      host.setAttribute('data-music-floating', 'true');
      host.removeAttribute('data-music-docked');
    } else {
      host.removeAttribute('data-music-docked');
      host.removeAttribute('data-music-floating');
    }
  }

  public syncSettings(storage: StorageSchema): void {
    const firstLoad = this.settings === null;
    const prevMode = this.settings?.uiMode;
    this.storageData = storage;
    this.settings = storage.settings;
    const isSimple = storage.settings.uiMode !== 'pro';
    if (firstLoad || prevMode !== storage.settings.uiMode) {
      if (isSimple) {
        this.cardCollapsed = storage.settings.overlayDefaultCollapsed;
        this.drawerOpen = false;
      } else {
        this.cardCollapsed = this.metadata?.isMusic ? this.getMusicDockMode() === 'floating' : false;
        this.drawerOpen = !storage.settings.overlayDefaultCollapsed;
      }
    }
    if (this.hostEl) {
      this.applyHostAttributes(this.hostEl);
      if (!storage.settings.showOverlay) {
        this.unmount();
        return;
      }
      this.render();
    }
  }

  public setVideo(
    videoId: string | null,
    metadata: VideoMetadata | null,
    ryd: RydData | null
  ): void {
    const videoChanged = videoId !== this.currentVideoId;
    this.currentVideoId = videoId;
    this.metadata = metadata;
    this.rydData = ryd;

    if (!videoId || !metadata || metadata.isShort || !this.settings?.showOverlay) {
      this.unmount();
      return;
    }

    if (videoChanged && this.settings) {
      const isSimple = this.settings.uiMode !== 'pro';
      if (isSimple) {
        this.cardCollapsed = this.settings.overlayDefaultCollapsed;
        this.drawerOpen = false;
      } else {
        this.drawerOpen = !this.settings.overlayDefaultCollapsed;
        if (metadata.isMusic) {
          this.cardCollapsed = this.getMusicDockMode() === 'floating';
        }
      }
    }

    this.ensureMounted();
    this.render();
  }

  public updateRyd(videoId: string, ryd: RydData | null): void {
    if (videoId !== this.currentVideoId) return;
    this.rydData = ryd;
    this.render();
  }

  public updateMetadata(metadata: VideoMetadata): void {
    if (metadata.videoId !== this.currentVideoId) return;
    this.metadata = metadata;
    this.render();
  }

  public ensureMounted(): void {
    if (!this.settings?.showOverlay || !this.currentVideoId || this.metadata?.isShort) {
      return;
    }

    const anchor = this.findMountTarget();
    if (!anchor) return;

    const existing = document.getElementById(ROOT_ID) as HTMLDivElement | null;
    if (existing && existing.isConnected) {
      if (existing.parentElement === anchor.parent) {
        this.hostEl = existing;
        if (!this.shadow && existing.shadowRoot) {
          this.shadow = existing.shadowRoot;
        }
        this.applyHostAttributes(existing);
        return;
      }
      existing.remove();
      this.hostEl = null;
      this.shadow = null;
    }

    const host = document.createElement('div');
    host.id = ROOT_ID;
    this.applyHostAttributes(host);

    const shadow = host.attachShadow({ mode: 'open' });
    const style = document.createElement('style');
    style.textContent = overlayCss;
    shadow.appendChild(style);

    const container = document.createElement('div');
    container.id = 'tp-container';
    shadow.appendChild(container);

    anchor.parent.insertBefore(host, anchor.before);
    this.hostEl = host;
    this.shadow = shadow;

    if (this.uiRefreshTimer === null) {
      this.uiRefreshTimer = window.setInterval(() => {
        if (this.hostEl?.isConnected && !this.cardCollapsed) {
          this.render();
        }
      }, 2000);
    }
  }

  public unmount(): void {
    if (this.uiRefreshTimer !== null) {
      clearInterval(this.uiRefreshTimer);
      this.uiRefreshTimer = null;
    }
    const existing = document.getElementById(ROOT_ID);
    existing?.remove();
    this.hostEl = null;
    this.shadow = null;
  }

  private findMountTarget(): { parent: Element; before: Element | null } | null {
    if (this.metadata?.isMusic) {
      const mode = this.getMusicDockMode();
      if (mode === 'docked') {
        const musicSidePanel = document.querySelector('ytmusic-player-page #side-panel');
        if (musicSidePanel) {
          return { parent: musicSidePanel, before: musicSidePanel.firstElementChild };
        }
      }
      if (document.body) {
        return { parent: document.body, before: null };
      }
      return null;
    }
    const secondaryInner = document.querySelector('#secondary #secondary-inner');
    if (secondaryInner) {
      return { parent: secondaryInner, before: secondaryInner.firstElementChild };
    }
    const comments = document.querySelector('#below #comments');
    if (comments?.parentElement) {
      return { parent: comments.parentElement, before: comments };
    }
    return null;
  }

  private render(): void {
    if (!this.shadow || !this.metadata || !this.settings) return;
    const container = this.shadow.getElementById('tp-container');
    if (!container) return;

    const lang = this.settings.language;
    const meta = this.metadata;
    const snap = this.getSnapshot();
    const dislikes = this.settings.enableDislikeApi ? this.rydData?.dislikes ?? null : null;
    const likes = meta.likes || this.rydData?.likes || 0;

    const health = computeVideoHealth(
      meta.views,
      likes,
      dislikes,
      meta.comments,
      meta.publishDate
    );

    const gradeClass =
      health.grade === 'S+'
        ? 'tp-grade-sp'
        : health.grade === 'S'
          ? 'tp-grade-s'
          : health.grade === 'A'
            ? 'tp-grade-a'
            : health.grade === 'B'
              ? 'tp-grade-b'
              : 'tp-grade-c';

    const remainingSec = Math.max(0, snap.durationSec - snap.currentTimeSec);
    const finishTime = formatFinishTime(remainingSec, snap.playbackRate);
    const category = inferCategory(meta.category, meta.title, meta.tags);

    const chanStats = this.storageData?.channels[meta.channelName];
    const vidStats = this.storageData?.videos[meta.videoId];
    const channelTimeText = chanStats
      ? `${formatCompactDuration(chanStats.realWatchSec)} (${chanStats.videosCount} ${t(lang, 'videosShort')})`
      : '0m';
    const watchNthText =
      vidStats && vidStats.watchCount > 1
        ? t(lang, 'watchNthTime', { n: vidStats.watchCount })
        : t(lang, 'firstTime');

    const locale = getIntlLocale(lang);
    const approvalWidth = health.approvalRatio !== null ? Math.round(health.approvalRatio) : 0;
    const isPro = this.settings.uiMode === 'pro';
    const showPersonalStrip = isPro && this.settings.saveVideoHistory !== false;
    const dotClass = this.settings.trackingPaused ? 'tp-pulse-dot paused' : 'tp-pulse-dot';

    container.innerHTML = `
      <div class="tp-card">
        ${
          this.cardCollapsed
            ? `
          <div class="tp-compact-row">
            <div class="tp-compact-left">
              <span class="${dotClass}"></span>
              <span class="tp-title">TubePulse</span>
              ${meta.isMusic ? '<span class="tp-music-badge">YT Music</span>' : ''}
              <span class="tp-grade ${gradeClass}" title="${t(lang, 'healthScore')}: ${health.score}/100">${health.grade} · ${health.score}</span>
              <span class="tp-compact-meta">${finishTime}</span>
            </div>
            <div class="tp-compact-right">
              ${SPEED_PRESETS.filter((r) => r !== 1.75)
                .map(
                  (rate) =>
                    `<button class="tp-pill ${Math.abs(snap.playbackRate - rate) < 0.05 ? 'active' : ''}" data-speed="${rate}">${rate}x</button>`
                )
                .join('')}
              <button class="tp-icon-btn" data-action="collapse" title="${t(lang, 'moreDetails')}">▼</button>
            </div>
          </div>
        `
            : `
          <div class="tp-header">
            <div class="tp-brand">
              <span class="${dotClass}"></span>
              <span class="tp-title">TubePulse</span>
              ${meta.isMusic ? '<span class="tp-music-badge">YT Music</span>' : ''}
              ${this.settings.trackingPaused ? `<span class="tp-paused-pill">${t(lang, 'paused')}</span>` : ''}
              <span class="tp-grade ${gradeClass}" title="${t(lang, 'healthScore')}: ${health.score}/100">${health.grade} · ${health.score}</span>
            </div>
            <div class="tp-actions">
              ${isPro ? `<button class="tp-icon-btn" data-action="sidepanel" title="${t(lang, 'openSidePanel')}">Panel</button>` : ''}
              <button class="tp-icon-btn" data-action="dashboard" title="${t(lang, 'openDashboard')}">Dashboard</button>
              <button class="tp-icon-btn" data-action="collapse">${this.cardCollapsed ? '▼' : '▲'}</button>
            </div>
          </div>

          <div class="tp-speed-bar">
            <div class="tp-finish-meta">
              <div class="tp-finish-item"><span>${t(lang, 'finishAt')}:</span><strong>${finishTime}</strong></div>
              <div class="tp-finish-item"><span>${t(lang, 'savedHere')}:</span><strong>${formatCompactDuration(snap.sessionSavedSec)}</strong></div>
            </div>
            <div class="tp-speed-pills">
              ${SPEED_PRESETS.map(
                (rate) =>
                  `<button class="tp-pill ${Math.abs(snap.playbackRate - rate) < 0.05 ? 'active' : ''}" data-speed="${rate}">${rate}x</button>`
              ).join('')}
            </div>
          </div>

          <div class="tp-grid">
            <div class="tp-tile">
              <div class="tp-tile-label"><span>${t(lang, 'engagement')}</span><span>L/V ${health.likeViewRatio.toFixed(1)}%</span></div>
              <div class="tp-tile-value">${health.engagementRate.toFixed(2)}%</div>
              <div class="tp-tile-sub">${formatCompactNumber(likes, lang)} 👍 · ${formatCompactNumber(meta.comments, lang)} 💬</div>
            </div>

            <div class="tp-tile">
              <div class="tp-tile-label"><span>${t(lang, 'approval')}</span><span>${dislikes !== null ? formatCompactNumber(dislikes, lang) + ' 👎' : ''}</span></div>
              <div class="tp-tile-value">${
                !this.settings.enableDislikeApi
                  ? t(lang, 'dislikeDisabled')
                  : health.approvalRatio !== null
                    ? `${health.approvalRatio.toFixed(1)}%`
                    : t(lang, 'dislikeUnavailable')
              }</div>
              <div class="tp-ratio-track"><div class="tp-ratio-fill" style="width:${approvalWidth}%"></div></div>
            </div>

            <div class="tp-tile">
              <div class="tp-tile-label"><span>${t(lang, 'velocity')}</span><span>${meta.publishDate ? meta.publishDate.slice(0, 10) : ''}</span></div>
              <div class="tp-tile-value">${
                health.viewsPerDay !== null ? `${formatCompactNumber(health.viewsPerDay, lang)} / d` : formatCompactNumber(meta.views, lang)
              }</div>
              <div class="tp-tile-sub">${t(lang, 'views')}: ${formatCompactNumber(meta.views, lang)}</div>
            </div>

            <div class="tp-tile">
              <div class="tp-tile-label"><span>${t(lang, 'streamHealth')}</span><span>${snap.playbackRate}x</span></div>
              <div class="tp-tile-value">${meta.qualityLabel || 'Auto'}</div>
              <div class="tp-tile-sub">${snap.droppedFrames} ${t(lang, 'dropped')} / ${snap.totalFrames}</div>
            </div>
          </div>

          ${
            showPersonalStrip
              ? `<div class="tp-personal">
            <span>${t(lang, 'thisChannel')}: <strong>${this.escapeHtml(channelTimeText)}</strong></span>
            <span>${t(lang, 'thisVideo')}: <strong>${watchNthText}</strong></span>
          </div>`
              : ''
          }

          <button class="tp-drawer-toggle" data-action="drawer">
            ${this.drawerOpen ? t(lang, 'lessDetails') + ' ▲' : t(lang, 'moreDetails') + ' ▼'}
          </button>

          <div class="tp-drawer ${this.drawerOpen ? '' : 'hidden'}">
            <div class="tp-exact-row">
              <div class="tp-exact-cell"><span class="k">${t(lang, 'views')}</span><span class="v">${meta.views.toLocaleString(locale)}</span></div>
              <div class="tp-exact-cell"><span class="k">${t(lang, 'likes')}</span><span class="v">${likes.toLocaleString(locale)}</span></div>
              <div class="tp-exact-cell"><span class="k">${t(lang, 'dislikes')}</span><span class="v">${dislikes !== null ? dislikes.toLocaleString(locale) : '—'}</span></div>
              <div class="tp-exact-cell"><span class="k">${t(lang, 'comments')}</span><span class="v">${meta.comments.toLocaleString(locale)}</span></div>
            </div>

            ${
              meta.tags.length > 0
                ? `<div class="tp-tags">
                    ${meta.tags
                      .slice(0, 12)
                      .map((tag) => `<button class="tp-tag" data-tag="${this.escapeAttr(tag)}">#${this.escapeHtml(tag)}</button>`)
                      .join('')}
                  </div>`
                : ''
            }

            <div class="tp-drawer-footer">
              <span>${t(lang, 'category')}: <strong>${this.escapeHtml(category)}</strong></span>
              <a class="tp-thumb-link" href="https://i.ytimg.com/vi/${encodeURIComponent(meta.videoId)}/maxresdefault.jpg" target="_blank" rel="noreferrer">${t(lang, 'hdThumbnail')} ↗</a>
            </div>
          </div>
        `
        }
      </div>
    `;

    this.bindEvents(container, lang);
  }

  private bindEvents(container: HTMLElement, lang: Language): void {
    container.querySelectorAll<HTMLButtonElement>('[data-action]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const action = btn.dataset.action;
        if (action === 'collapse') {
          this.cardCollapsed = !this.cardCollapsed;
          this.render();
        } else if (action === 'drawer') {
          this.drawerOpen = !this.drawerOpen;
          this.render();
        } else if (action === 'dashboard') {
          chrome.runtime.sendMessage({ type: 'OPEN_DASHBOARD' }, () => void chrome.runtime.lastError);
        } else if (action === 'sidepanel') {
          chrome.runtime.sendMessage({ type: 'OPEN_SIDEPANEL' }, () => void chrome.runtime.lastError);
        }
      });
    });

    container.querySelectorAll<HTMLButtonElement>('[data-speed]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const rate = Number(btn.dataset.speed);
        const video = this.getVideoEl();
        if (video && Number.isFinite(rate) && rate > 0) {
          video.playbackRate = rate;
          this.render();
        }
      });
    });

    container.querySelectorAll<HTMLButtonElement>('[data-tag]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const tag = btn.dataset.tag || '';
        if (!tag) return;
        navigator.clipboard?.writeText(tag).catch(() => undefined);
        const orig = btn.textContent;
        btn.textContent = t(lang, 'copied');
        setTimeout(() => {
          btn.textContent = orig;
        }, 1000);
      });
    });
  }

  private escapeHtml(str: string): string {
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  private escapeAttr(str: string): string {
    return this.escapeHtml(str).replace(/'/g, '&#39;');
  }
}
