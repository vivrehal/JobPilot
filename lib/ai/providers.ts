import type { AiProviderId } from '../types';

export interface AiRequest {
  system: string;
  prompt: string;
  maxTokens?: number;
}

/**
 * One entry per AI vendor. Requests go straight from the extension to the vendor
 * with the user's own key. To add a provider: add its id to AI_PROVIDER_IDS in
 * types.ts, then add an entry here.
 */
export interface AiProvider {
  label: string;
  /** Requested as an optional host permission when the user saves a key. */
  origin: string;
  defaultModel: string;
  keyPlaceholder: string;
  keysUrl: string;
  complete(request: AiRequest, apiKey: string, model: string): Promise<string>;
}

async function postJson(url: string, headers: Record<string, string>, body: unknown): Promise<unknown> {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...headers },
    body: JSON.stringify(body),
  });
  const data = (await res.json().catch(() => ({}))) as { error?: { message?: string } };
  if (!res.ok) {
    if (res.status === 401) throw new Error('The API key was rejected. Check it in Settings.');
    throw new Error(data.error?.message ?? `AI request failed (HTTP ${res.status}).`);
  }
  return data;
}

export const AI_PROVIDERS: Record<AiProviderId, AiProvider> = {
  anthropic: {
    label: 'Anthropic (Claude)',
    origin: 'https://api.anthropic.com',
    defaultModel: 'claude-haiku-5-5',
    keyPlaceholder: 'sk-ant-…',
    keysUrl: 'https://console.anthropic.com/settings/keys',
    async complete({ system, prompt, maxTokens = 1024 }, apiKey, model) {
      const data = (await postJson(
        'https://api.anthropic.com/v1/messages',
        {
          'x-api-key': apiKey,
          'anthropic-version': '2023-06-01',
          // Required for calls made directly from a browser/extension.
          'anthropic-dangerous-direct-browser-access': 'true',
        },
        { model, max_tokens: maxTokens, system, messages: [{ role: 'user', content: prompt }] },
      )) as { content?: { type: string; text?: string }[] };
      return (data.content ?? []).map((block) => (block.type === 'text' ? block.text ?? '' : '')).join('');
    },
  },

  openai: {
    label: 'OpenAI',
    origin: 'https://api.openai.com',
    defaultModel: 'gpt-5-mini',
    keyPlaceholder: 'sk-…',
    keysUrl: 'https://platform.openai.com/api-keys',
    async complete({ system, prompt, maxTokens = 1024 }, apiKey, model) {
      const data = (await postJson(
        'https://api.openai.com/v1/chat/completions',
        { authorization: `Bearer ${apiKey}` },
        {
          model,
          max_completion_tokens: maxTokens,
          messages: [
            { role: 'system', content: system },
            { role: 'user', content: prompt },
          ],
        },
      )) as { choices?: { message?: { content?: string } }[] };
      return data.choices?.[0]?.message?.content ?? '';
    },
  },
};
