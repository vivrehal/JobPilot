import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Button, Field, Input, SectionTitle, Textarea } from '@/components/ui';
import { useSettings } from '@/hooks/useData';
import { exportBackup, importBackup } from '@/lib/backup';
import { exportJobsCsv, exportReferralsCsv } from '@/lib/exports';
import { DEFAULT_REFERRAL_TEMPLATE, settingsRepo } from '@/lib/repos/settings';
import { TEMPLATE_VARIABLES } from '@/lib/templates';
import { errorMessage } from '@/lib/utils';
import { AiSettings } from './AiSettings';

export function SettingsPage() {
  const settings = useSettings();
  const [followUpDays, setFollowUpDays] = useState(settings.followUpDays);
  const [template, setTemplate] = useState(settings.referralTemplate);
  const [saved, setSaved] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);

  // Settings load asynchronously; sync the form once they arrive.
  useEffect(() => {
    setFollowUpDays(settings.followUpDays);
    setTemplate(settings.referralTemplate);
  }, [settings]);

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    await settingsRepo.update({ followUpDays, referralTemplate: template });
    setSaved(true);
    setTimeout(() => setSaved(false), 1500);
  }

  async function handleImport(file: File | undefined) {
    if (!file) return;
    if (!confirm('Restoring a backup replaces ALL current jobs, referrals and resumes. Continue?')) return;
    try {
      await importBackup(file);
      alert('Backup restored.');
    } catch (err) {
      alert(`Could not restore backup: ${errorMessage(err)}`);
    } finally {
      if (fileInput.current) fileInput.current.value = '';
    }
  }

  return (
    <div className="space-y-6">
      <form onSubmit={handleSave} className="space-y-3">
        <SectionTitle>Preferences</SectionTitle>
        <Field label="Remind me to follow up after (days)">
          <Input
            type="number"
            min={1}
            max={60}
            required
            value={followUpDays}
            onChange={(e) => setFollowUpDays(Number(e.target.value))}
          />
        </Field>
        <Field
          label="Referral message template"
          hint={
            <>
              Placeholders:{' '}
              {Object.entries(TEMPLATE_VARIABLES).map(([key, description]) => (
                <code key={key} title={description} className="mr-1 rounded bg-gray-100 px-1">
                  {`{${key}}`}
                </code>
              ))}
            </>
          }
        >
          <Textarea rows={10} value={template} onChange={(e) => setTemplate(e.target.value)} />
        </Field>
        <div className="flex gap-2">
          <Button type="submit" variant="primary">
            {saved ? 'Saved ✓' : 'Save'}
          </Button>
          <Button onClick={() => setTemplate(DEFAULT_REFERRAL_TEMPLATE)}>Reset template</Button>
        </div>
      </form>

      <AiSettings />

      <section className="space-y-3">
        <SectionTitle>Your data</SectionTitle>
        <p className="text-xs text-gray-500">
          Everything, including resume files, is stored only in this browser. Nothing is sent to any server. Back up
          regularly: uninstalling the extension deletes its data.
        </p>
        <div className="flex flex-wrap gap-2">
          <Button onClick={() => exportBackup()}>Download backup</Button>
          <Button onClick={() => fileInput.current?.click()}>Restore backup</Button>
          <input
            ref={fileInput}
            type="file"
            accept="application/json,.json"
            hidden
            onChange={(e) => handleImport(e.target.files?.[0])}
          />
        </div>
        <div className="flex flex-wrap gap-2">
          <Button onClick={() => exportJobsCsv()}>Export jobs (CSV)</Button>
          <Button onClick={() => exportReferralsCsv()}>Export referrals (CSV)</Button>
        </div>
      </section>
    </div>
  );
}
