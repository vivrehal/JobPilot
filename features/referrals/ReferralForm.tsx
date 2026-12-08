import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ResumeSelect } from '@/components/ResumeSelect';
import { Button, Field, Input, Modal, Notice, Select, Textarea } from '@/components/ui';
import { useAction } from '@/hooks/useAction';
import { useAiKeyStatus } from '@/hooks/useAiKeyStatus';
import { useContacts, useJobs, useSettings } from '@/hooks/useData';
import { useForm } from '@/hooks/useForm';
import { draftReferralWithAi } from '@/lib/ai/tasks';
import { captureContact, fillMissing, normalizeProfileUrl, requestPageAccess, snapshotActiveTab } from '@/lib/capture';
import { today } from '@/lib/dates';
import { contactsRepo, type ContactInput } from '@/lib/repos/contacts';
import { referralsRepo, type ReferralInput } from '@/lib/repos/referrals';
import { REFERRAL_STATUS_META } from '@/lib/status';
import { fillTemplate, referralTemplateValues } from '@/lib/templates';
import { REFERRAL_STATUSES, type ID, type Referral, type ReferralStatus } from '@/lib/types';
import { withoutMeta } from '@/lib/utils';

interface Props {
  referral?: Referral;
  /** Pre-selects the job when adding a referral from a job's page. */
  jobId?: ID;
  onClose: () => void;
}

const NEW_CONTACT = '';
const emptyContact: ContactInput = { name: '', headline: '', company: '', profileUrl: '' };

export function ReferralForm({ referral, jobId, onClose }: Props) {
  const jobs = useJobs();
  const contacts = useContacts();
  const settings = useSettings();
  const formRef = useRef<HTMLFormElement>(null);
  const [saving, setSaving] = useState(false);
  const [copied, setCopied] = useState(false);
  const action = useAction();
  const aiStatus = useAiKeyStatus();

  const { values, set } = useForm<ReferralInput>(() =>
    referral
      ? withoutMeta(referral)
      : { jobId: jobId ?? '', contactId: NEW_CONTACT, status: 'draft', message: '', notes: '' },
  );
  const [contact, setContact] = useState<ContactInput>(emptyContact);
  const job = jobs.find((j) => j.id === values.jobId);

  // When editing, load the linked contact's details once.
  useEffect(() => {
    if (!referral) return;
    contactsRepo.get(referral.contactId).then((c) => c && setContact(withoutMeta(c)));
  }, [referral]);

  function selectContact(id: ID) {
    set('contactId', id);
    const existing = contacts.find((c) => c.id === id);
    setContact(existing ? withoutMeta(existing) : emptyContact);
  }

  const setContactField = (key: keyof ContactInput, value: string) => setContact((c) => ({ ...c, [key]: value }));

  /** Reads the LinkedIn profile open in the current tab; reuses the contact if already saved. */
  function captureFromTab() {
    void action.run(async () => {
      await requestPageAccess();
      const draft = captureContact(await snapshotActiveTab());
      const key = draft.profileUrl ? normalizeProfileUrl(draft.profileUrl) : '';
      const existing = key ? contacts.find((c) => c.profileUrl && normalizeProfileUrl(c.profileUrl) === key) : undefined;
      set('contactId', existing?.id ?? NEW_CONTACT);
      setContact(fillMissing(existing ? withoutMeta(existing) : emptyContact, draft));
    });
  }

  const confirmReplace = () => !values.message.trim() || confirm('Replace the current message?');

  function generateMessage() {
    if (confirmReplace()) set('message', fillTemplate(settings.referralTemplate, referralTemplateValues(contact, job)));
  }

  function draftWithAi() {
    if (!job || !contact.name.trim() || !confirmReplace()) return;
    void action.run(async () => {
      set('message', await draftReferralWithAi({ ...contact, company: contact.company || job.company }, job));
    });
  }

  async function copyMessage() {
    await navigator.clipboard.writeText(values.message);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  async function save(overrides: Partial<ReferralInput> = {}) {
    if (!job) return;
    setSaving(true);

    const contactData: ContactInput = {
      ...contact,
      name: contact.name.trim(),
      company: contact.company.trim() || job.company,
      profileUrl: contact.profileUrl.trim(),
    };
    let contactId = values.contactId;
    if (contactId) await contactsRepo.update(contactId, contactData);
    else contactId = (await contactsRepo.create(contactData)).id;

    const input: ReferralInput = { ...values, ...overrides, contactId };
    if (input.status !== 'draft' && !input.askedOn) input.askedOn = today();

    if (referral) await referralsRepo.update(referral.id, input);
    else await referralsRepo.create(input);
    onClose();
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    void save();
  }

  /** Records that the user sent the message themselves (JobPilot never sends anything). */
  function markSent() {
    if (formRef.current?.reportValidity()) void save({ status: 'asked', askedOn: today() });
  }

  async function handleDelete() {
    if (referral && confirm('Delete this referral request?')) {
      await referralsRepo.remove(referral.id);
      onClose();
    }
  }

  return (
    <Modal
      title={referral ? 'Edit referral' : 'New referral request'}
      onClose={onClose}
      footer={
        <>
          {referral && (
            <Button variant="danger" onClick={handleDelete} className="mr-auto">
              Delete
            </Button>
          )}
          <Button onClick={onClose}>Cancel</Button>
          {values.status === 'draft' && (
            <Button onClick={markSent} disabled={saving}>
              I've sent this
            </Button>
          )}
          <Button type="submit" form="referral-form" variant="primary" disabled={saving}>
            Save
          </Button>
        </>
      }
    >
      <form id="referral-form" ref={formRef} onSubmit={handleSubmit} className="space-y-3">
        <Notice tone="error">{action.error}</Notice>
        <Field label="Job" required>
          <Select required value={values.jobId} onChange={(e) => set('jobId', e.target.value)}>
            <option value="" disabled>
              Choose a job…
            </option>
            {jobs.map((j) => (
              <option key={j.id} value={j.id}>
                {j.company} · {j.title}
                {j.externalJobId ? ` (#${j.externalJobId})` : ''}
              </option>
            ))}
          </Select>
        </Field>

        <fieldset className="space-y-3 rounded-lg border border-gray-200 p-3">
          <legend className="px-1 text-xs font-semibold text-gray-600">Contact</legend>
          <Button size="sm" onClick={captureFromTab} disabled={action.busy}>
            Capture from LinkedIn tab
          </Button>
          <Select value={values.contactId} onChange={(e) => selectContact(e.target.value)}>
            <option value={NEW_CONTACT}>+ New contact</option>
            {contacts.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
                {c.company ? ` · ${c.company}` : ''}
              </option>
            ))}
          </Select>
          <Field label="Name" required>
            <Input required value={contact.name} onChange={(e) => setContactField('name', e.target.value)} />
          </Field>
          <Field label="Headline">
            <Input
              value={contact.headline}
              onChange={(e) => setContactField('headline', e.target.value)}
              placeholder="Senior Software Engineer"
            />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Company">
              <Input
                value={contact.company}
                onChange={(e) => setContactField('company', e.target.value)}
                placeholder={job?.company}
              />
            </Field>
            <Field label="Profile URL">
              <Input type="url" value={contact.profileUrl} onChange={(e) => setContactField('profileUrl', e.target.value)} />
            </Field>
          </div>
        </fieldset>

        <Field label="Message">
          <Textarea rows={7} value={values.message} onChange={(e) => set('message', e.target.value)} />
        </Field>
        <div className="flex gap-2">
          <Button size="sm" onClick={generateMessage} disabled={!job}>
            Fill from template
          </Button>
          {aiStatus === 'active' && (
            <Button size="sm" onClick={draftWithAi} disabled={!job || !contact.name.trim() || action.busy}>
              {action.busy ? 'Working…' : 'Draft with AI'}
            </Button>
          )}
          <Button size="sm" onClick={copyMessage} disabled={!values.message}>
            {copied ? 'Copied ✓' : 'Copy'}
          </Button>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Field label="Status">
            <Select value={values.status} onChange={(e) => set('status', e.target.value as ReferralStatus)}>
              {REFERRAL_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {REFERRAL_STATUS_META[s].label}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Resume shared">
            <ResumeSelect value={values.resumeVersionId} onChange={(id) => set('resumeVersionId', id)} />
          </Field>
          <Field label="Asked on">
            <Input type="date" value={values.askedOn ?? ''} onChange={(e) => set('askedOn', e.target.value || undefined)} />
          </Field>
          <Field label="Last follow-up">
            <Input
              type="date"
              value={values.lastFollowUpOn ?? ''}
              onChange={(e) => set('lastFollowUpOn', e.target.value || undefined)}
            />
          </Field>
        </div>
        <Field label="Notes">
          <Textarea rows={2} value={values.notes} onChange={(e) => set('notes', e.target.value)} />
        </Field>
      </form>
    </Modal>
  );
}
