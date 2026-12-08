import { db } from '../db';
import { today } from '../dates';
import { newId } from '../utils';
import type { ID, Input, Referral } from '../types';

export type ReferralInput = Input<Referral>;

export const referralsRepo = {
  list(): Promise<Referral[]> {
    return db.referrals.orderBy('updatedAt').reverse().toArray();
  },

  listForJob(jobId: ID): Promise<Referral[]> {
    return db.referrals.where('jobId').equals(jobId).toArray();
  },

  async create(input: ReferralInput): Promise<Referral> {
    const now = Date.now();
    const referral: Referral = { ...input, id: newId(), createdAt: now, updatedAt: now };

    await db.transaction('rw', db.referrals, db.jobs, async () => {
      await db.referrals.add(referral);
      // Asking for a referral moves a merely "saved" job one step forward.
      const job = await db.jobs.get(input.jobId);
      if (job?.status === 'saved') {
        await db.jobs.update(job.id, { status: 'referral_requested', updatedAt: now });
      }
    });

    return referral;
  },

  async update(id: ID, patch: Partial<ReferralInput>): Promise<void> {
    await db.referrals.update(id, { ...patch, updatedAt: Date.now() });
  },

  markFollowedUp(id: ID): Promise<void> {
    return this.update(id, { status: 'asked', lastFollowUpOn: today() });
  },

  async remove(id: ID): Promise<void> {
    await db.referrals.delete(id);
  },
};
