/**
 * Domain model. Everything JobPilot persists is described here.
 * To add a field: add it to the interface, give it a default in the matching form,
 * and (only if you need to query by it) add an index in db.ts.
 */

export type ID = string;

/** A calendar date picked by the user, formatted YYYY-MM-DD. */
export type DateString = string;

interface Timestamps {
  createdAt: number;
  updatedAt: number;
}

/** Shape used for create/update: everything except system-managed fields. */
export type Input<T> = Omit<T, 'id' | 'createdAt' | 'updatedAt'>;

// ---------------------------------------------------------------- Jobs

export const JOB_STATUSES = [
  'saved',
  'referral_requested',
  'ready_to_apply',
  'applied',
  'interview',
  'offer',
  'rejected',
] as const;
export type JobStatus = (typeof JOB_STATUSES)[number];

export interface Job extends Timestamps {
  id: ID;
  company: string;
  title: string;
  /** The employer's own job/requisition ID, e.g. "123456". */
  externalJobId: string;
  url: string;
  location: string;
  experience: string;
  /** Snapshot of the posting, kept in case it disappears. */
  description: string;
  notes: string;
  status: JobStatus;
  discoveredOn: DateString;
  appliedOn?: DateString;
  /** Resume version sent with this application. */
  resumeVersionId?: ID;
}

// ---------------------------------------------------------------- Contacts

export interface Contact extends Timestamps {
  id: ID;
  name: string;
  headline: string;
  company: string;
  profileUrl: string;
}

// ---------------------------------------------------------------- Referrals

export const REFERRAL_STATUSES = [
  'draft',
  'asked',
  'follow_up',
  'referred',
  'no_response',
  'rejected',
] as const;
export type ReferralStatus = (typeof REFERRAL_STATUSES)[number];

export interface Referral extends Timestamps {
  id: ID;
  jobId: ID;
  contactId: ID;
  status: ReferralStatus;
  message: string;
  notes: string;
  askedOn?: DateString;
  lastFollowUpOn?: DateString;
  /** Resume version shared with the contact, if any. */
  resumeVersionId?: ID;
}

// ---------------------------------------------------------------- Resumes

export interface ResumeVersion extends Timestamps {
  id: ID;
  /** Human label, e.g. "Backend – Java v3". */
  name: string;
  fileName: string;
  mimeType: string;
  size: number;
  targetRole: string;
  tags: string[];
  notes: string;
  isDefault: boolean;
  archived: boolean;
  /** The version this one was derived from. */
  parentId?: ID;
}

/** File contents live in their own table so listing versions never loads blobs. */
export interface ResumeFile {
  id: ID; // same as ResumeVersion.id
  blob: Blob;
}

// ---------------------------------------------------------------- Settings

export const AI_PROVIDER_IDS = ['anthropic', 'openai'] as const;
export type AiProviderId = (typeof AI_PROVIDER_IDS)[number];

export interface Settings {
  followUpDays: number;
  referralTemplate: string;
  aiProvider: AiProviderId;
  /** Empty means the provider's default model. */
  aiModel: string;
  /** A few lines about the user, used only to personalise AI-drafted messages. */
  profileSummary: string;
}

export interface SettingsRow extends Settings {
  id: 'app';
}
