import { useEffect, useState, type FormEvent } from 'react';
import { Badge, Button, Field, Input, Notice, SectionTitle, Select, Textarea } from '@/components/ui';
import { useAction } from '@/hooks/useAction';
import { useAiKeyStatus } from '@/hooks/useAiKeyStatus';
import { useSettings } from '@/hooks/useData';
import { keyVault } from '@/lib/ai/keyVault';
import { AI_PROVIDERS } from '@/lib/ai/providers';
import { settingsRepo } from '@/lib/repos/settings';
import { AI_PROVIDER_IDS, type AiProviderId } from '@/lib/types';

const MIN_PASSPHRASE = 8;

/** Optional AI setup: provider, model, the user's own API key and an "about me" blurb. */
export function AiSettings() {
  const settings = useSettings();
  const status = useAiKeyStatus();
  const provider = AI_PROVIDERS[settings.aiProvider];
  const action = useAction();

  const [model, setModel] = useState(settings.aiModel);
  const [summary, setSummary] = useState(settings.profileSummary);
  const [apiKey, setApiKey] = useState('');
  const [remember, setRemember] = useState(false);
  const [passphrase, setPassphrase] = useState('');
  const [confirmPassphrase, setConfirmPassphrase] = useState('');
  const [unlockPassphrase, setUnlockPassphrase] = useState('');

  useEffect(() => {
    setModel(settings.aiModel);
    setSummary(settings.profileSummary);
  }, [settings.aiModel, settings.profileSummary]);

  async function changeProvider(id: AiProviderId) {
    if (status !== 'none') {
      if (!confirm('Switching provider removes your saved API key. Continue?')) return;
      await keyVault.forget();
    }
    await settingsRepo.update({ aiProvider: id, aiModel: '' });
  }

  function saveKey(e: FormEvent) {
    e.preventDefault();
    if (remember && passphrase.length < MIN_PASSPHRASE) {
      action.setError(`Use a passphrase of at least ${MIN_PASSPHRASE} characters.`);
      return;
    }
    if (remember && passphrase !== confirmPassphrase) {
      action.setError("Passphrases don't match.");
      return;
    }
    void action.run(async () => {
      // Must be the first await: Chrome only shows permission prompts during a click.
      const granted = await browser.permissions.request({ origins: [`${provider.origin}/*`] });
      if (!granted) throw new Error(`JobPilot needs permission to contact ${provider.label}.`);
      if (remember) await keyVault.saveEncrypted(apiKey.trim(), passphrase);
      else await keyVault.saveForSession(apiKey.trim());
      setApiKey('');
      setPassphrase('');
      setConfirmPassphrase('');
    });
  }

  function unlock(e: FormEvent) {
    e.preventDefault();
    void action.run(async () => {
      await keyVault.unlock(unlockPassphrase);
      setUnlockPassphrase('');
    });
  }

  function forget() {
    if (confirm('Remove your API key from JobPilot?')) void keyVault.forget();
  }

  return (
    <section className="space-y-3">
      <SectionTitle>AI assistant (optional)</SectionTitle>
      <p className="text-xs text-gray-500">
        Fills in captured jobs and drafts referral messages with your own API key. Requests go directly from your
        browser to {provider.label}. API usage is billed by the provider and is separate from chat subscriptions.
        Your resumes are never sent.
      </p>

      <div className="grid grid-cols-2 gap-3">
        <Field label="Provider">
          <Select value={settings.aiProvider} onChange={(e) => changeProvider(e.target.value as AiProviderId)}>
            {AI_PROVIDER_IDS.map((id) => (
              <option key={id} value={id}>
                {AI_PROVIDERS[id].label}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Model">
          <Input
            value={model}
            placeholder={provider.defaultModel}
            onChange={(e) => setModel(e.target.value)}
            onBlur={() => settingsRepo.update({ aiModel: model.trim() })}
          />
        </Field>
      </div>

      <div className="flex items-center gap-2 text-xs text-gray-600">
        API key:
        {status === 'active' && <Badge tone="green">Active</Badge>}
        {status === 'locked' && <Badge tone="amber">Locked</Badge>}
        {status === 'none' && <Badge>Not set</Badge>}
      </div>

      <Notice tone="error">{action.error}</Notice>

      {status === 'locked' && (
        <form onSubmit={unlock} className="flex gap-2">
          <Input
            type="password"
            required
            placeholder="Passphrase"
            value={unlockPassphrase}
            onChange={(e) => setUnlockPassphrase(e.target.value)}
          />
          <Button type="submit" variant="primary" disabled={action.busy} className="shrink-0">
            Unlock
          </Button>
        </form>
      )}

      {status === 'none' ? (
        <form onSubmit={saveKey} className="space-y-3 rounded-lg border border-gray-200 bg-white p-3">
          <Field
            label="API key"
            required
            hint={
              <a href={provider.keysUrl} target="_blank" rel="noreferrer" className="text-indigo-600 hover:underline">
                Get a key from {provider.label} ↗
              </a>
            }
          >
            <Input
              type="password"
              required
              autoComplete="off"
              placeholder={provider.keyPlaceholder}
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
            />
          </Field>
          <fieldset className="space-y-1.5 text-xs text-gray-700">
            <label className="flex items-start gap-2">
              <input type="radio" checked={!remember} onChange={() => setRemember(false)} className="mt-0.5" />
              <span>
                <strong>This browser session only.</strong> Never written to disk; re-enter it after restarting Chrome.
              </span>
            </label>
            <label className="flex items-start gap-2">
              <input type="radio" checked={remember} onChange={() => setRemember(true)} className="mt-0.5" />
              <span>
                <strong>Remember, encrypted with a passphrase.</strong> Unlock it once per browser session.
              </span>
            </label>
          </fieldset>
          {remember && (
            <div className="grid grid-cols-2 gap-3">
              <Field label="Passphrase" required>
                <Input type="password" required value={passphrase} onChange={(e) => setPassphrase(e.target.value)} />
              </Field>
              <Field label="Confirm" required>
                <Input
                  type="password"
                  required
                  value={confirmPassphrase}
                  onChange={(e) => setConfirmPassphrase(e.target.value)}
                />
              </Field>
            </div>
          )}
          <Button type="submit" variant="primary" disabled={action.busy}>
            Save key
          </Button>
        </form>
      ) : (
        <div className="flex gap-2">
          {status === 'active' && (
            <Button onClick={() => keyVault.lock()} title="Removes the key from this session. A remembered key stays encrypted.">
              Lock
            </Button>
          )}
          <Button variant="danger" onClick={forget}>
            Remove key
          </Button>
        </div>
      )}

      <Field label="About you" hint="A few lines used only to personalise AI-drafted referral messages.">
        <Textarea
          rows={3}
          value={summary}
          placeholder="Backend engineer, 4 years with Java and Spring at a fintech startup…"
          onChange={(e) => setSummary(e.target.value)}
          onBlur={() => settingsRepo.update({ profileSummary: summary })}
        />
      </Field>
    </section>
  );
}
