import { useLiveQuery } from 'dexie-react-hooks';
import { useMemo, useState, type ReactNode } from 'react';
import { JobStatusBadge } from '@/components/StatusBadge';
import { Button, EmptyState, SectionTitle } from '@/components/ui';
import { useContacts, useResumes, useSettings } from '@/hooks/useData';
import { formatDate } from '@/lib/dates';
import { isFollowUpDue } from '@/lib/followups';
import { jobsRepo } from '@/lib/repos/jobs';
import { referralsRepo } from '@/lib/repos/referrals';
import type { ID, Referral } from '@/lib/types';
import { indexById } from '@/lib/utils';
import { ReferralForm } from '../referrals/ReferralForm';
import { ReferralRow } from '../referrals/ReferralRow';
import { openResume } from '../resumes/openResume';
import { JobForm } from './JobForm';

type ReferralModal = { referral?: Referral } | null;

/** One job and every referral request linked to it. */
export function JobDetail({ jobId, onBack }: { jobId: ID; onBack: () => void }) {
  const job = useLiveQuery(() => jobsRepo.get(jobId), [jobId]);
  const referrals = useLiveQuery(() => referralsRepo.listForJob(jobId), [jobId], [] as Referral[]);
  const contactsById = indexById(useContacts());
  const resumes = useResumes();
  const settings = useSettings();
  const [editing, setEditing] = useState(false);
  const [referralModal, setReferralModal] = useState<ReferralModal>(null);

  const resume = useMemo(() => resumes.find((r) => r.id === job?.resumeVersionId), [resumes, job]);

  if (!job) return null;

  async function handleDelete() {
    const linked = referrals.length ? ` and its ${referrals.length} linked referral request(s)` : '';
    if (!confirm(`Delete this job${linked}? This can't be undone.`)) return;
    await jobsRepo.remove(jobId);
    onBack();
  }

  return (
    <div className="space-y-4">
      <Button variant="ghost" size="sm" onClick={onBack}>
        ← All jobs
      </Button>

      <div>
        <div className="flex items-start justify-between gap-2">
          <h1 className="text-base font-semibold text-gray-900">{job.title}</h1>
          <JobStatusBadge status={job.status} />
        </div>
        <p className="text-sm text-gray-600">
          {job.company}
          {job.externalJobId && ` · Job ID ${job.externalJobId}`}
        </p>
      </div>

      <dl className="grid grid-cols-2 gap-x-3 gap-y-2 rounded-lg border border-gray-200 bg-white p-3 text-xs">
        <Detail label="Location">{job.location || '—'}</Detail>
        <Detail label="Experience">{job.experience || '—'}</Detail>
        <Detail label="Discovered">{formatDate(job.discoveredOn)}</Detail>
        <Detail label="Applied">{formatDate(job.appliedOn)}</Detail>
        <Detail label="Resume used">
          {resume ? (
            <button type="button" className="text-indigo-600 hover:underline" onClick={() => openResume(resume)}>
              {resume.name}
            </button>
          ) : (
            '—'
          )}
        </Detail>
        <Detail label="Posting">
          {job.url ? (
            <a href={job.url} target="_blank" rel="noreferrer" className="text-indigo-600 hover:underline">
              Open ↗
            </a>
          ) : (
            '—'
          )}
        </Detail>
      </dl>

      {job.description && (
        <details className="rounded-lg border border-gray-200 bg-white p-3 text-xs">
          <summary className="cursor-pointer font-medium text-gray-700">Job description</summary>
          <p className="mt-2 whitespace-pre-wrap text-gray-600">{job.description}</p>
        </details>
      )}
      {job.notes && <p className="whitespace-pre-wrap text-xs text-gray-600">{job.notes}</p>}

      <div className="flex gap-2">
        <Button onClick={() => setEditing(true)}>Edit</Button>
        <Button variant="danger" onClick={handleDelete}>
          Delete
        </Button>
      </div>

      <section>
        <SectionTitle
          action={
            <Button size="sm" variant="primary" onClick={() => setReferralModal({})}>
              + Referral
            </Button>
          }
        >
          Linked referrals ({referrals.length})
        </SectionTitle>
        {referrals.length === 0 ? (
          <EmptyState title="No referral requests yet" description="Ask someone at this company to refer you." />
        ) : (
          <div className="space-y-2">
            {referrals.map((r) => (
              <ReferralRow
                key={r.id}
                referral={r}
                contact={contactsById.get(r.contactId)}
                followUpDue={isFollowUpDue(r, settings.followUpDays)}
                onClick={() => setReferralModal({ referral: r })}
              />
            ))}
          </div>
        )}
      </section>

      {editing && <JobForm job={job} onClose={() => setEditing(false)} />}
      {referralModal && (
        <ReferralForm referral={referralModal.referral} jobId={job.id} onClose={() => setReferralModal(null)} />
      )}
    </div>
  );
}

function Detail({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <dt className="text-gray-500">{label}</dt>
      <dd className="font-medium text-gray-800">{children}</dd>
    </div>
  );
}
