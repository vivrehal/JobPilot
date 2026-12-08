import type { ContactInput } from '../repos/contacts';
import type { JobInput } from '../repos/jobs';

/** What we read from the user's current tab, only when they click Capture. */
export interface PageSnapshot {
  url: string;
  title: string;
  html: string;
  /** Rendered, visible text (used as AI input when parsers can't find everything). */
  text: string;
}

export type CapturedJobFields = 'company' | 'title' | 'externalJobId' | 'url' | 'location' | 'experience' | 'description';
export type JobDraft = Partial<Pick<JobInput, CapturedJobFields>>;
export type ContactDraft = Partial<ContactInput>;

/**
 * A site-specific parser. To support a new careers site, write one of these
 * and add it to JOB_PARSERS in capture/index.ts.
 */
export interface JobParser {
  /** Shown to the user, e.g. "Greenhouse". */
  label: string;
  matches(url: URL): boolean;
  parse(doc: Document, url: URL): JobDraft;
}
