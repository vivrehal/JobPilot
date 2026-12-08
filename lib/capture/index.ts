import { metaContent } from './dom';
import { parseJsonLd } from './jsonLd';
import { isLinkedInProfile, parseLinkedInProfile } from './linkedInProfile';
import { greenhouse, lever, linkedInJob, workday } from './sites';
import type { CapturedJobFields, ContactDraft, JobDraft, JobParser, PageSnapshot } from './types';

export { requestPageAccess, snapshotActiveTab } from './snapshot';
export { normalizeProfileUrl } from './linkedInProfile';
export type { CapturedJobFields, ContactDraft, JobDraft, PageSnapshot } from './types';

/** Register new careers-site parsers here. */
const JOB_PARSERS: JobParser[] = [greenhouse, lever, workday, linkedInJob];

export interface JobCapture {
  draft: JobDraft;
  /** Where the data came from, e.g. "Workday" or "Generic page". */
  source: string;
  missing: CapturedJobFields[];
}

const REQUIRED: CapturedJobFields[] = ['company', 'title', 'externalJobId', 'location', 'description'];

/** Copies only the fields `target` doesn't have yet. */
export function fillMissing<T extends object>(target: T, source: Partial<NoInfer<T>>): T {
  const result = { ...target };
  for (const [key, value] of Object.entries(source) as [keyof T, T[keyof T]][]) {
    if (value && !result[key]) result[key] = value;
  }
  return result;
}

export function captureJob(snapshot: PageSnapshot): JobCapture {
  const url = new URL(snapshot.url);
  if (isLinkedInProfile(url)) {
    throw new Error('This is a LinkedIn profile. Capture it from a referral request instead.');
  }
  const doc = new DOMParser().parseFromString(snapshot.html, 'text/html');
  const parser = JOB_PARSERS.find((p) => p.matches(url));

  let draft = parseJsonLd(doc);
  if (parser) draft = fillMissing(draft, safeParse(parser, doc, url));
  draft = fillMissing(draft, {
    title: metaContent(doc, 'og:title') ?? snapshot.title,
    company: metaContent(doc, 'og:site_name'),
    url: snapshot.url,
  });

  return {
    draft,
    source: parser?.label ?? 'Generic page',
    missing: REQUIRED.filter((field) => !draft[field]),
  };
}

export function captureContact(snapshot: PageSnapshot): ContactDraft {
  const url = new URL(snapshot.url);
  if (!isLinkedInProfile(url)) throw new Error('Open the person’s LinkedIn profile (linkedin.com/in/…) first.');
  return parseLinkedInProfile(new DOMParser().parseFromString(snapshot.html, 'text/html'), url);
}

function safeParse(parser: JobParser, doc: Document, url: URL): JobDraft {
  try {
    return parser.parse(doc, url);
  } catch (err) {
    console.warn(`[JobPilot] ${parser.label} parser failed`, err);
    return {};
  }
}
