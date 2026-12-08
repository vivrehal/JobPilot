import { ReferralStatusBadge } from '@/components/StatusBadge';
import { Badge, Card } from '@/components/ui';
import { formatDate } from '@/lib/dates';
import type { Contact, Job, Referral } from '@/lib/types';

interface Props {
  referral: Referral;
  contact?: Contact;
  /** Pass the job to show it (in the Referrals list); omit when already inside a job. */
  job?: Job;
  followUpDue?: boolean;
  onClick: () => void;
}

export function ReferralRow({ referral, contact, job, followUpDue, onClick }: Props) {
  return (
    <Card onClick={onClick}>
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="truncate text-sm font-medium text-gray-900">{contact?.name ?? 'Unknown contact'}</p>
          {job ? (
            <p className="truncate text-xs text-gray-500">
              {job.title} · {job.company}
              {job.externalJobId && ` · #${job.externalJobId}`}
            </p>
          ) : (
            contact?.headline && <p className="truncate text-xs text-gray-500">{contact.headline}</p>
          )}
        </div>
        <ReferralStatusBadge status={referral.status} />
      </div>
      <div className="mt-2 flex items-center gap-2 text-xs text-gray-500">
        <span>{referral.askedOn ? `Asked ${formatDate(referral.askedOn)}` : 'Not sent yet'}</span>
        {followUpDue && <Badge tone="amber">Follow-up due</Badge>}
      </div>
    </Card>
  );
}
