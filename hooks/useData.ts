import { useLiveQuery } from 'dexie-react-hooks';
import { contactsRepo } from '@/lib/repos/contacts';
import { jobsRepo } from '@/lib/repos/jobs';
import { referralsRepo } from '@/lib/repos/referrals';
import { resumesRepo } from '@/lib/repos/resumes';
import { DEFAULT_SETTINGS, settingsRepo } from '@/lib/repos/settings';
import type { Contact, Job, Referral, ResumeVersion, Settings } from '@/lib/types';

/**
 * Live data hooks. Components re-render automatically whenever the
 * underlying IndexedDB tables change, so no manual refreshes are needed.
 */

export const useJobs = () => useLiveQuery(() => jobsRepo.list(), [], [] as Job[]);
export const useContacts = () => useLiveQuery(() => contactsRepo.list(), [], [] as Contact[]);
export const useReferrals = () => useLiveQuery(() => referralsRepo.list(), [], [] as Referral[]);
export const useResumes = () => useLiveQuery(() => resumesRepo.list(), [], [] as ResumeVersion[]);
export const useSettings = () => useLiveQuery(() => settingsRepo.get(), [], DEFAULT_SETTINGS as Settings);
