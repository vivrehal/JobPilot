import { useState, type FormEvent } from 'react';
import { ResumeSelect } from '@/components/ResumeSelect';
import { Button, Field, Input, Modal, Notice, Select, Textarea } from '@/components/ui';
import { useResumes } from '@/hooks/useData';
import { useAction } from '@/hooks/useAction';
import { useAiKeyStatus } from '@/hooks/useAiKeyStatus';
import { useForm } from '@/hooks/useForm';
import { extractJobWithAi } from '@/lib/ai/tasks';
import { fillMissing, type JobDraft } from '@/lib/capture';
import { today } from '@/lib/dates';
import { jobsRepo, type JobInput } from '@/lib/repos/jobs';
import { isAppliedStatus, JOB_STATUS_META } from '@/lib/status';
import { JOB_STATUSES, type Job, type JobStatus } from '@/lib/types';
import { withoutMeta } from '@/lib/utils';

const emptyJob = (): JobInput => ({
  company: '',
  title: '',
  externalJobId: '',
  url: '',
  location: '',
  experience: '',
  description: '',
  notes: '',
  status: 'saved',
  discoveredOn: today(),
});

/** Present when the form was opened by "Capture from tab". */
export interface CaptureContext {
  draft: JobDraft;
  source: string;
  missing: string[];
  pageText: string;
  pageUrl: string;
}

interface Props {
  job?: Job;
  captured?: CaptureContext;
  onClose: () => void;
}

export function JobForm({ job, captured, onClose }: Props) {
  const { values, set, setValues } = useForm<JobInput>(() =>
    job ? withoutMeta(job) : fillMissing(emptyJob(), captured?.draft ?? {}),
  );
  const [saving, setSaving] = useState(false);
  const defaultResume = useResumes().find((r) => r.isDefault);
  const aiStatus = useAiKeyStatus();
  const ai = useAction();

  function fillWithAi() {
    if (!captured) return;
    void ai.run(async () => {
      const extracted = await extractJobWithAi(captured.pageText, captured.pageUrl);
      setValues((current) => fillMissing(current, extracted));
    });
  }

  function changeStatus(status: JobStatus) {
    set('status', status);
    // Moving to "applied" is when you pick a resume, so suggest the default one.
    if (isAppliedStatus(status) && !values.resumeVersionId && defaultResume) {
      set('resumeVersionId', defaultResume.id);
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const input: JobInput = {
      ...values,
      company: values.company.trim(),
      title: values.title.trim(),
      externalJobId: values.externalJobId.trim(),
      url: values.url.trim(),
    };
    if (isAppliedStatus(input.status) && !input.appliedOn) input.appliedOn = today();

    const duplicate = await jobsRepo.findDuplicate(input.company, input.externalJobId, job?.id);
    if (
      duplicate &&
      !confirm(`You're already tracking "${duplicate.title}" at ${duplicate.company} with job ID ${duplicate.externalJobId}. Save anyway?`)
    ) {
      return;
    }

    setSaving(true);
    if (job) await jobsRepo.update(job.id, input);
    else await jobsRepo.create(input);
    onClose();
  }

  return (
    <Modal
      title={job ? 'Edit job' : 'Add job'}
      onClose={onClose}
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button type="submit" form="job-form" variant="primary" disabled={saving}>
            Save job
          </Button>
        </>
      }
    >
      <form id="job-form" onSubmit={handleSubmit} className="space-y-3">
        {captured && (
          <Notice>
            <p>
              Captured from <strong>{captured.source}</strong>. Check the details before saving.
              {captured.missing.length > 0 && ` Not found: ${captured.missing.join(', ')}.`}
            </p>
            {aiStatus === 'active' && (
              <Button size="sm" className="mt-2" onClick={fillWithAi} disabled={ai.busy}>
                {ai.busy ? 'Reading page…' : 'Fill missing fields with AI'}
              </Button>
            )}
          </Notice>
        )}
        <Notice tone="error">{ai.error}</Notice>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Company" required>
            <Input required value={values.company} onChange={(e) => set('company', e.target.value)} />
          </Field>
          <Field label="Job ID">
            <Input value={values.externalJobId} onChange={(e) => set('externalJobId', e.target.value)} placeholder="123456" />
          </Field>
        </div>
        <Field label="Job title" required>
          <Input required value={values.title} onChange={(e) => set('title', e.target.value)} />
        </Field>
        <Field label="Posting URL">
          <Input type="url" value={values.url} onChange={(e) => set('url', e.target.value)} placeholder="https://" />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Location">
            <Input value={values.location} onChange={(e) => set('location', e.target.value)} />
          </Field>
          <Field label="Experience">
            <Input value={values.experience} onChange={(e) => set('experience', e.target.value)} placeholder="3–5 years" />
          </Field>
        </div>
        <Field label="Status">
          <Select value={values.status} onChange={(e) => changeStatus(e.target.value as JobStatus)}>
            {JOB_STATUSES.map((s) => (
              <option key={s} value={s}>
                {JOB_STATUS_META[s].label}
              </option>
            ))}
          </Select>
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Discovered on">
            <Input type="date" value={values.discoveredOn} onChange={(e) => set('discoveredOn', e.target.value)} />
          </Field>
          <Field label="Applied on">
            <Input type="date" value={values.appliedOn ?? ''} onChange={(e) => set('appliedOn', e.target.value || undefined)} />
          </Field>
        </div>
        <Field label="Resume used" hint="Which resume version you sent with this application.">
          <ResumeSelect value={values.resumeVersionId} onChange={(id) => set('resumeVersionId', id)} />
        </Field>
        <Field label="Job description" hint="Paste the posting so you still have it if it's taken down.">
          <Textarea rows={5} value={values.description} onChange={(e) => set('description', e.target.value)} />
        </Field>
        <Field label="Notes">
          <Textarea rows={2} value={values.notes} onChange={(e) => set('notes', e.target.value)} />
        </Field>
      </form>
    </Modal>
  );
}
