import { addDays, today } from './dates';
import type { DateString, Referral } from './types';

/** Date a follow-up becomes due, or undefined if the referral isn't awaiting a reply. */
export function followUpDueOn(referral: Referral, followUpDays: number): DateString | undefined {
  if (referral.status === 'follow_up') return referral.lastFollowUpOn ?? referral.askedOn ?? today();
  if (referral.status !== 'asked') return undefined;
  const lastContact = referral.lastFollowUpOn ?? referral.askedOn;
  return lastContact ? addDays(lastContact, followUpDays) : undefined;
}

export function isFollowUpDue(referral: Referral, followUpDays: number): boolean {
  const due = followUpDueOn(referral, followUpDays);
  return due !== undefined && due <= today();
}
