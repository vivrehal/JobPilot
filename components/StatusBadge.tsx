import { JOB_STATUS_META, REFERRAL_STATUS_META } from '@/lib/status';
import type { JobStatus, ReferralStatus } from '@/lib/types';
import { Badge } from './ui';

export function JobStatusBadge({ status }: { status: JobStatus }) {
  const { label, tone } = JOB_STATUS_META[status];
  return <Badge tone={tone}>{label}</Badge>;
}

export function ReferralStatusBadge({ status }: { status: ReferralStatus }) {
  const { label, tone } = REFERRAL_STATUS_META[status];
  return <Badge tone={tone}>{label}</Badge>;
}
