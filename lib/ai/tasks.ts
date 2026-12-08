import type { CapturedJobFields, JobDraft } from '../capture/types';
import { settingsRepo } from '../repos/settings';
import type { Contact, Job } from '../types';
import { keyVault } from './keyVault';
import { AI_PROVIDERS, type AiRequest } from './providers';

/**
 * Every AI feature is a small function here. They all go through `runAi`,
 * which picks the user's provider, model and key.
 * Only the data passed in each prompt is sent; resumes are never sent.
 */

export async function runAi(request: AiRequest): Promise<string> {
  const settings = await settingsRepo.get();
  const apiKey = await keyVault.getActiveKey();
  if (!apiKey) throw new Error('Add or unlock your AI API key in Settings first.');
  const provider = AI_PROVIDERS[settings.aiProvider];
  return provider.complete(request, apiKey, settings.aiModel.trim() || provider.defaultModel);
}

const MAX_PAGE_CHARS = 15_000;
const JOB_FIELDS: CapturedJobFields[] = ['company', 'title', 'externalJobId', 'location', 'experience', 'description'];

function parseJsonObject(text: string): Record<string, unknown> {
  const start = text.indexOf('{');
  const end = text.lastIndexOf('}');
  if (start === -1 || end <= start) throw new Error('The AI response could not be read. Try again.');
  return JSON.parse(text.slice(start, end + 1)) as Record<string, unknown>;
}

/** Fallback for pages the built-in parsers don't understand. */
export async function extractJobWithAi(pageText: string, url: string): Promise<JobDraft> {
  const reply = await runAi({
    system: 'You extract job posting details from web page text. Reply with a single JSON object and nothing else.',
    prompt: `Extract these fields from the job posting below. Use an empty string when a field isn't stated; never guess.
- company: hiring company name
- title: job title
- externalJobId: the employer's job or requisition ID
- location: city/country or "Remote"
- experience: required experience, e.g. "3-5 years"
- description: the full job description as plain text, keeping line breaks

Page URL: ${url}
Page text:
"""
${pageText.slice(0, MAX_PAGE_CHARS)}
"""`,
    maxTokens: 4000,
  });

  const data = parseJsonObject(reply);
  const draft: JobDraft = {};
  for (const field of JOB_FIELDS) {
    const value = data[field];
    if (typeof value === 'string' && value.trim()) draft[field] = value.trim();
  }
  return draft;
}

export async function draftReferralWithAi(
  contact: Pick<Contact, 'name' | 'headline' | 'company'>,
  job: Pick<Job, 'company' | 'title' | 'externalJobId' | 'url' | 'description'>,
): Promise<string> {
  const { profileSummary } = await settingsRepo.get();
  const reply = await runAi({
    system:
      'You write short, warm, professional LinkedIn messages asking someone for a job referral. ' +
      'Plain text only. No subject line, no placeholders, no emojis, under 120 words. Never invent facts about the sender.',
    prompt: `Write a referral request message.

Recipient: ${contact.name}${contact.headline ? `, ${contact.headline}` : ''}${contact.company ? ` at ${contact.company}` : ''}
Role: ${job.title} at ${job.company}${job.externalJobId ? ` (Job ID: ${job.externalJobId})` : ''}
${job.url ? `Posting: ${job.url}` : ''}
Key parts of the job description: ${job.description.slice(0, 1500) || 'not available'}

About the sender: ${profileSummary.trim() || 'not provided; keep it general'}`,
    maxTokens: 600,
  });
  return reply.trim();
}
