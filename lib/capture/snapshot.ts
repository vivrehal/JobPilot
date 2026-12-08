import type { PageSnapshot } from './types';

/**
 * Reading pages is always user-triggered. Host access is an *optional* permission:
 * Chrome asks the user once, the first time they click Capture.
 * Call this first in a click handler: Chrome only shows the prompt during a user gesture.
 */
export async function requestPageAccess(): Promise<void> {
  const granted = await browser.permissions.request({ origins: ['https://*/*'] });
  if (!granted) throw new Error('JobPilot needs permission to read the page you capture from.');
}

/** Runs inside the page. Must be self-contained: Chrome serialises it into the tab. */
function readPage(): PageSnapshot {
  return {
    url: location.href,
    title: document.title,
    html: document.documentElement.outerHTML,
    text: document.body?.innerText ?? '',
  };
}

/** Takes a read-only snapshot of the active tab in the side panel's window. */
export async function snapshotActiveTab(): Promise<PageSnapshot> {
  const [tab] = await browser.tabs.query({ active: true, currentWindow: true });
  if (!tab?.id || !tab.url?.startsWith('https://')) {
    throw new Error('Open a job posting or LinkedIn profile in the current tab, then try again.');
  }
  try {
    const [result] = await browser.scripting.executeScript({ target: { tabId: tab.id }, func: readPage });
    return result.result as PageSnapshot;
  } catch {
    throw new Error("Chrome doesn't allow extensions to read this page.");
  }
}
