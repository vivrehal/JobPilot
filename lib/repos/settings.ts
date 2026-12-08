import { db } from '../db';
import type { Settings } from '../types';

export const DEFAULT_REFERRAL_TEMPLATE = `Hi {firstName},

I came across your profile and noticed that you're working at {company}.

I'm interested in the {jobTitle} opportunity (Job ID: {jobId}). I'd really appreciate it if you could consider referring me for this position.

{jobUrl}

Thanks for your time!`;

export const DEFAULT_SETTINGS: Settings = {
  followUpDays: 7,
  referralTemplate: DEFAULT_REFERRAL_TEMPLATE,
  aiProvider: 'anthropic',
  aiModel: '',
  profileSummary: '',
};

export const settingsRepo = {
  /** Saved settings merged over defaults, so new settings fields work for existing users. */
  async get(): Promise<Settings> {
    const row = await db.settings.get('app');
    return { ...DEFAULT_SETTINGS, ...row };
  },

  async update(patch: Partial<Settings>): Promise<void> {
    const current = await this.get();
    await db.settings.put({ ...current, ...patch, id: 'app' });
  },
};
