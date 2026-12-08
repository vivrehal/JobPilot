import type { JobStatus, ReferralStatus } from './types';

/** Colour family used by <Badge>. */
export type Tone = 'gray' | 'blue' | 'indigo' | 'amber' | 'green' | 'red' | 'purple';

interface StatusMeta {
  label: string;
  tone: Tone;
}

/** Display info for each job status. Adding a status? Add it in types.ts, then here. */
export const JOB_STATUS_META: Record<JobStatus, StatusMeta> = {
  saved: { label: 'Saved', tone: 'gray' },
  referral_requested: { label: 'Referral requested', tone: 'indigo' },
  ready_to_apply: { label: 'Ready to apply', tone: 'blue' },
  applied: { label: 'Applied', tone: 'amber' },
  interview: { label: 'Interview', tone: 'purple' },
  offer: { label: 'Offer', tone: 'green' },
  rejected: { label: 'Rejected', tone: 'red' },
};

export const REFERRAL_STATUS_META: Record<ReferralStatus, StatusMeta> = {
  draft: { label: 'Draft', tone: 'gray' },
  asked: { label: 'Asked', tone: 'blue' },
  follow_up: { label: 'Follow-up required', tone: 'amber' },
  referred: { label: 'Referred', tone: 'green' },
  no_response: { label: 'No response', tone: 'gray' },
  rejected: { label: 'Declined', tone: 'red' },
};

const APPLIED: JobStatus[] = ['applied', 'interview', 'offer'];

/** True once an application has actually been submitted. */
export const isAppliedStatus = (status: JobStatus) => APPLIED.includes(status);
