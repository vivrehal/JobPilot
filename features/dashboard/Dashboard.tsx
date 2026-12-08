import { useState } from 'react';
import { Badge, Button, Card, SectionTitle } from '@/components/ui';
import { useContacts, useJobs, useReferrals, useResumes, useSettings } from '@/hooks/useData';
import { formatDate } from '@/lib/dates';
import { isFollowUpDue } from '@/lib/followups';
import { referralsRepo } from '@/lib/repos/referrals';
import { JOB_STATUS_META } from '@/lib/status';
import { JOB_STATUSES, type Referral } from '@/lib/types';
import { indexById } from '@/lib/utils';
import type { PageProps } from '../navigation';
import { ReferralForm } from '../referrals/ReferralForm';

export function Dashboard({ navigate }: PageProps) {
  const jobs = useJobs();
  const referrals = useReferrals();
  const resumes = useResumes();
  const contactsById = indexById(useContacts());
  const jobsById = indexById(jobs);
  const { followUpDays } = useSettings();
  const [editing, setEditing] = useState<Referral | null>(null);

  const due = referrals.filter((r) => isFollowUpDue(r, followUpDays));

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-2">
        <Stat label="Jobs tracked" value={jobs.length} onClick={() => navigate('jobs')} />
        <Stat label="Referral requests" value={referrals.length} onClick={() => navigate('referrals')} />
        <Stat label="Follow-ups due" value={due.length} highlight={due.length > 0} onClick={() => navigate('referrals')} />
        <Stat
          label="Resume versions"
          value={resumes.filter((r) => !r.archived).length}
          onClick={() => navigate('resumes')}
        />
      </div>

      <section>
        <SectionTitle>Follow-ups due</SectionTitle>
        {due.length === 0 ? (
          <p className="text-xs text-gray-500">You're all caught up.</p>
        ) : (
          <div className="space-y-2">
            {due.map((r) => {
              const job = jobsById.get(r.jobId);
              return (
                <Card key={r.id}>
                  <button type="button" className="block w-full text-left" onClick={() => setEditing(r)}>
                    <p className="text-sm font-medium text-gray-900">{contactsById.get(r.contactId)?.name}</p>
                    <p className="text-xs text-gray-500">
                      {job?.title} · {job?.company} · last contact {formatDate(r.lastFollowUpOn ?? r.askedOn)}
                    </p>
                  </button>
                  <Button size="sm" className="mt-2" onClick={() => referralsRepo.markFollowedUp(r.id)}>
                    Mark followed up today
                  </Button>
                </Card>
              );
            })}
          </div>
        )}
      </section>

      <section>
        <SectionTitle>Pipeline</SectionTitle>
        <div className="space-y-1.5">
          {JOB_STATUSES.map((status) => {
            const count = jobs.filter((j) => j.status === status).length;
            return (
              <div key={status} className="flex items-center justify-between text-sm">
                <Badge tone={JOB_STATUS_META[status].tone}>{JOB_STATUS_META[status].label}</Badge>
                <span className="font-medium text-gray-700">{count}</span>
              </div>
            );
          })}
        </div>
      </section>

      {editing && <ReferralForm referral={editing} onClose={() => setEditing(null)} />}
    </div>
  );
}

function Stat({ label, value, highlight, onClick }: { label: string; value: number; highlight?: boolean; onClick: () => void }) {
  return (
    <Card onClick={onClick} className={highlight ? 'border-amber-300 bg-amber-50' : undefined}>
      <p className="text-2xl font-semibold text-gray-900">{value}</p>
      <p className="text-xs text-gray-500">{label}</p>
    </Card>
  );
}
