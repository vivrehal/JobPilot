import { useState } from 'react';
import { Button, EmptyState, Input, Select } from '@/components/ui';
import { useContacts, useJobs, useReferrals, useSettings } from '@/hooks/useData';
import { isFollowUpDue } from '@/lib/followups';
import { REFERRAL_STATUS_META } from '@/lib/status';
import { REFERRAL_STATUSES, type Referral, type ReferralStatus } from '@/lib/types';
import { indexById, matchesQuery } from '@/lib/utils';
import { ReferralForm } from './ReferralForm';
import { ReferralRow } from './ReferralRow';

type Filter = ReferralStatus | 'all' | 'due';
type ModalState = { referral?: Referral } | null;

export function ReferralsPage() {
  const referrals = useReferrals();
  const jobs = useJobs();
  const contactsById = indexById(useContacts());
  const jobsById = indexById(jobs);
  const { followUpDays } = useSettings();
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const [modal, setModal] = useState<ModalState>(null);

  const visible = referrals.filter((r) => {
    const job = jobsById.get(r.jobId);
    const contact = contactsById.get(r.contactId);
    const statusOk =
      filter === 'all' || (filter === 'due' ? isFollowUpDue(r, followUpDays) : r.status === filter);
    return statusOk && matchesQuery(query, contact?.name, job?.company, job?.title, job?.externalJobId);
  });

  if (jobs.length === 0) {
    return (
      <EmptyState
        title="Add a job first"
        description="Every referral request is linked to a job, so you can see all contacts for one opening in one place."
      />
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex gap-2">
        <Input placeholder="Search contact, company, job" value={query} onChange={(e) => setQuery(e.target.value)} />
        <Button variant="primary" onClick={() => setModal({})} className="shrink-0">
          + Referral
        </Button>
      </div>
      <Select value={filter} onChange={(e) => setFilter(e.target.value as Filter)}>
        <option value="all">All statuses</option>
        <option value="due">Follow-up due</option>
        {REFERRAL_STATUSES.map((s) => (
          <option key={s} value={s}>
            {REFERRAL_STATUS_META[s].label}
          </option>
        ))}
      </Select>

      {referrals.length === 0 ? (
        <EmptyState title="No referral requests yet" description="Draft a message, send it yourself, then track the reply here." />
      ) : visible.length === 0 ? (
        <p className="py-6 text-center text-sm text-gray-500">No referrals match your filters.</p>
      ) : (
        <div className="space-y-2">
          {visible.map((r) => (
            <ReferralRow
              key={r.id}
              referral={r}
              contact={contactsById.get(r.contactId)}
              job={jobsById.get(r.jobId)}
              followUpDue={isFollowUpDue(r, followUpDays)}
              onClick={() => setModal({ referral: r })}
            />
          ))}
        </div>
      )}

      {modal && <ReferralForm referral={modal.referral} onClose={() => setModal(null)} />}
    </div>
  );
}
