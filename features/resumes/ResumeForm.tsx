import { useState, type FormEvent } from 'react';
import { Button, Field, Input, Modal, Select, Textarea } from '@/components/ui';
import { useResumes } from '@/hooks/useData';
import { useForm } from '@/hooks/useForm';
import { RESUME_ACCEPT, resumesRepo, type ResumeMeta } from '@/lib/repos/resumes';
import type { ResumeVersion } from '@/lib/types';
import { errorMessage, parseTags } from '@/lib/utils';

const emptyMeta: ResumeMeta = { name: '', targetRole: '', tags: [], notes: '', parentId: undefined };

const toMeta = ({ name, targetRole, tags, notes, parentId }: ResumeVersion): ResumeMeta => ({
  name,
  targetRole,
  tags,
  notes,
  parentId,
});

/** Uploads a new version, or edits the details of an existing one (files are immutable). */
export function ResumeForm({ resume, onClose }: { resume?: ResumeVersion; onClose: () => void }) {
  const resumes = useResumes();
  const { values, set } = useForm<ResumeMeta>(() => (resume ? toMeta(resume) : emptyMeta));
  const [tagsText, setTagsText] = useState(values.tags.join(', '));
  const [file, setFile] = useState<File | null>(null);
  const [makeDefault, setMakeDefault] = useState(false);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const parentOptions = resumes.filter((r) => r.id !== resume?.id);

  function pickFile(picked: File | null) {
    setFile(picked);
    setError('');
    if (picked && !values.name) set('name', picked.name.replace(/\.[^.]+$/, ''));
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const meta: ResumeMeta = { ...values, name: values.name.trim(), tags: parseTags(tagsText) };
    setSaving(true);
    try {
      if (resume) await resumesRepo.update(resume.id, meta);
      else if (file) await resumesRepo.create(file, meta, makeDefault);
      onClose();
    } catch (err) {
      setError(errorMessage(err));
      setSaving(false);
    }
  }

  return (
    <Modal
      title={resume ? 'Edit resume version' : 'Upload resume version'}
      onClose={onClose}
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button type="submit" form="resume-form" variant="primary" disabled={saving}>
            {resume ? 'Save' : 'Upload'}
          </Button>
        </>
      }
    >
      <form id="resume-form" onSubmit={handleSubmit} className="space-y-3">
        {!resume && (
          <Field label="File" required hint="PDF or DOCX, up to 10 MB. Stored only in this browser.">
            <Input type="file" required accept={RESUME_ACCEPT} onChange={(e) => pickFile(e.target.files?.[0] ?? null)} />
          </Field>
        )}
        <Field label="Version name" required>
          <Input required value={values.name} onChange={(e) => set('name', e.target.value)} placeholder="Backend – Java v3" />
        </Field>
        <Field label="Target role">
          <Input value={values.targetRole} onChange={(e) => set('targetRole', e.target.value)} placeholder="Backend Engineer" />
        </Field>
        <Field label="Tags" hint="Comma separated.">
          <Input value={tagsText} onChange={(e) => setTagsText(e.target.value)} placeholder="java, spring, fintech" />
        </Field>
        <Field label="Based on" hint="The version you edited to make this one.">
          <Select value={values.parentId ?? ''} onChange={(e) => set('parentId', e.target.value || undefined)}>
            <option value="">—</option>
            {parentOptions.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Notes" hint="What changed in this version?">
          <Textarea rows={3} value={values.notes} onChange={(e) => set('notes', e.target.value)} />
        </Field>
        {!resume && (
          <label className="flex items-center gap-2 text-sm text-gray-700">
            <input type="checkbox" checked={makeDefault} onChange={(e) => setMakeDefault(e.target.checked)} />
            Set as default resume
          </label>
        )}
        {error && <p className="text-sm text-red-600">{error}</p>}
      </form>
    </Modal>
  );
}
