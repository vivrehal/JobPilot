import { csvBlob, toCsv } from './csv';
import { today } from './dates';
import { downloadBlob } from './files';
import { contactsRepo } from './repos/contacts';
import { jobsRepo } from './repos/jobs';
import { referralsRepo } from './repos/referrals';
import { resumesRepo } from './repos/resumes';
import { JOB_STATUS_META, REFERRAL_STATUS_META } from './status';
import { indexById } from './utils';

export async function exportJobsCsv(): Promise<void> {
  const [jobs, resumes] = await Promise.all([jobsRepo.list(), resumesRepo.list()]);
  const resumesById = indexById(resumes);

  const csv = toCsv(
    ['Company', 'Title', 'Job ID', 'Status', 'Location', 'Experience', 'URL', 'Discovered', 'Applied', 'Resume version', 'Notes'],
    jobs.map((j) => [
      j.company,
      j.title,
      j.externalJobId,
      JOB_STATUS_META[j.status].label,
      j.location,
      j.experience,
      j.url,
      j.discoveredOn,
      j.appliedOn,
      j.resumeVersionId ? resumesById.get(j.resumeVersionId)?.name : '',
      j.notes,
    ]),
  );
  downloadBlob(csvBlob(csv), `jobpilot-jobs-${today()}.csv`);
}

export async function exportReferralsCsv(): Promise<void> {
  const [referrals, jobs, contacts] = await Promise.all([referralsRepo.list(), jobsRepo.list(), contactsRepo.list()]);
  const jobsById = indexById(jobs);
  const contactsById = indexById(contacts);

  const csv = toCsv(
    ['Contact', 'Contact headline', 'Profile URL', 'Company', 'Job title', 'Job ID', 'Status', 'Asked on', 'Last follow-up', 'Notes'],
    referrals.map((r) => {
      const job = jobsById.get(r.jobId);
      const contact = contactsById.get(r.contactId);
      return [
        contact?.name,
        contact?.headline,
        contact?.profileUrl,
        job?.company,
        job?.title,
        job?.externalJobId,
        REFERRAL_STATUS_META[r.status].label,
        r.askedOn,
        r.lastFollowUpOn,
        r.notes,
      ];
    }),
  );
  downloadBlob(csvBlob(csv), `jobpilot-referrals-${today()}.csv`);
}
