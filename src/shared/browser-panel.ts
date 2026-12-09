export interface FirefoxBrowserGlobal {
  sidebarAction?: {
    open?: () => Promise<void> | void;
  };
}

export function getFirefoxBrowser(): FirefoxBrowserGlobal | undefined {
  return (globalThis as unknown as { browser?: FirefoxBrowserGlobal }).browser;
}

export async function openCompanionPanelFromPopup(): Promise<void> {
  const ffBrowser = getFirefoxBrowser();
  if (ffBrowser?.sidebarAction?.open) {
    try {
      await ffBrowser.sidebarAction.open();
      window.close();
      return;
    } catch {
      // Fallback below if direct sidebarAction open fails
    }
  }

  try {
    const win = await chrome.windows.getLastFocused();
    if (chrome.sidePanel?.open && win.id !== undefined) {
      await chrome.sidePanel.open({ windowId: win.id });
      window.close();
      return;
    }
  } catch {
    // Fallback to background message
  }

  chrome.runtime.sendMessage({ type: 'OPEN_SIDEPANEL' });
}
