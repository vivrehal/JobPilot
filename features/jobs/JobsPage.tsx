import { useMemo, useState } from 'react';
import { JobStatusBadge } from '@/components/StatusBadge';
import { Button, Card, EmptyState, Input, Notice, Select } from '@/components/ui';
import { useAction } from '@/hooks/useAction';
import { useJobs, useReferrals } from '@/hooks/useData';
import { captureJob, requestPageAccess, snapshotActiveTab } from '@/lib/capture';
import { JOB_STATUS_META } from '@/lib/status';
import { JOB_STATUSES, type ID, type JobStatus } from '@/lib/types';
import { matchesQuery } from '@/lib/utils';
import { JobDetail } from './JobDetail';
import { JobForm, type CaptureContext } from './JobForm';

type FormState = { captured?: CaptureContext } | null;

export function JobsPage() {
  const jobs = useJobs();
  const referrals = useReferrals();
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState<JobStatus | 'all'>('all');
  const [selectedId, setSelectedId] = useState<ID | null>(null);
  const [form, setForm] = useState<FormState>(null);
  const capture = useAction();

  /** Reads the job posting open in the current tab and opens a pre-filled form. */
  function captureFromTab() {
    void capture.run(async () => {
      await requestPageAccess();
      const snapshot = await snapshotActiveTab();
      const result = captureJob(snapshot);
      setForm({ captured: { ...result, pageText: snapshot.text, pageUrl: snapshot.url } });
    });
  }

  const referralCounts = useMemo(() => {
    const counts = new Map<ID, number>();
    for (const r of referrals) counts.set(r.jobId, (counts.get(r.jobId) ?? 0) + 1);
    return counts;
  }, [referrals]);

  const visible = jobs.filter(
    (j) => (status === 'all' || j.status === status) && matchesQuery(query, j.company, j.title, j.externalJobId),
  );

  if (selectedId) return <JobDetail jobId={selectedId} onBack={() => setSelectedId(null)} />;

  return (
    <div className="space-y-3">
      <div className="flex gap-2">
        <Input placeholder="Search company, title, job ID" value={query} onChange={(e) => setQuery(e.target.value)} />
        <Button variant="primary" onClick={() => setForm({})} className="shrink-0">
          + Job
        </Button>
      </div>
      <Button className="w-full" onClick={captureFromTab} disabled={capture.busy}>
        {capture.busy ? 'Reading page…' : 'Capture job from current tab'}
      </Button>
      <Notice tone="error">{capture.error}</Notice>
      <Select value={status} onChange={(e) => setStatus(e.target.value as JobStatus | 'all')}>
        <option value="all">All statuses</option>
        {JOB_STATUSES.map((s) => (
          <option key={s} value={s}>
            {JOB_STATUS_META[s].label}
          </option>
        ))}
      </Select>

      {jobs.length === 0 ? (
        <EmptyState
          title="No jobs yet"
          description="Add a job you're interested in, then link referral requests to it."
          action={
            <Button variant="primary" onClick={() => setForm({})}>
              Add your first job
            </Button>
          }
        />
      ) : visible.length === 0 ? (
        <p className="py-6 text-center text-sm text-gray-500">No jobs match your filters.</p>
      ) : (
        <div className="space-y-2">
          {visible.map((job) => {
            const count = referralCounts.get(job.id) ?? 0;
            return (
              <Card key={job.id} onClick={() => setSelectedId(job.id)}>
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-gray-900">{job.title}</p>
                    <p className="truncate text-xs text-gray-500">
                      {job.company}
                      {job.externalJobId && ` · #${job.externalJobId}`}
                      {job.location && ` · ${job.location}`}
                    </p>
                  </div>
                  <JobStatusBadge status={job.status} />
                </div>
                {count > 0 && (
                  <p className="mt-1.5 text-xs text-gray-500">
                    {count} referral request{count > 1 ? 's' : ''}
                  </p>
                )}
              </Card>
            );
          })}
        </div>
      )}

      {form && <JobForm captured={form.captured} onClose={() => setForm(null)} />}
    </div>
  );
}
