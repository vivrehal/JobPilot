import { clean, metaContent, textOf } from './dom';
import type { ContactDraft } from './types';

export const isLinkedInProfile = (url: URL) =>
  url.hostname.endsWith('linkedin.com') && /^\/in\/[^/]+/.test(url.pathname);

/** "Senior SWE at Google" / "SDE @ Amazon | ex-Flipkart" → "Google" / "Amazon" */
function companyFromHeadline(headline: string | undefined): string | undefined {
  const match = headline?.match(/\s(?:at|@)\s+([^|,·•]+)/i);
  return match ? clean(match[1]) : undefined;
}

/** Reads the name, headline and current company from an open LinkedIn profile page. */
export function parseLinkedInProfile(doc: Document, url: URL): ContactDraft {
  const slug = url.pathname.split('/')[2];
  const name =
    textOf(doc, 'main h1', 'h1') ?? metaContent(doc, 'og:title')?.replace(/\s*\|\s*LinkedIn.*$/i, '');
  const headline = textOf(doc, 'main .text-body-medium.break-words', '.pv-text-details__left-panel .text-body-medium');
  const currentCompany = doc
    .querySelector('[aria-label^="Current company"]')
    ?.getAttribute('aria-label')
    ?.replace(/^Current company:\s*/i, '')
    .replace(/\.\s*Click.*$/i, '');

  return {
    name,
    headline,
    company: clean(currentCompany) || companyFromHeadline(headline),
    profileUrl: `https://www.linkedin.com/in/${slug}/`,
  };
}

/** Lower-cased URL without query or trailing slash, for matching existing contacts. */
export function normalizeProfileUrl(profileUrl: string): string {
  try {
    const u = new URL(profileUrl);
    return `${u.hostname.replace(/^www\./, '')}${u.pathname}`.replace(/\/+$/, '').toLowerCase();
  } catch {
    return profileUrl.trim().replace(/\/+$/, '').toLowerCase();
  }
}
