import { db } from '../db';
import { newId } from '../utils';
import type { ID, Input, Job } from '../types';

export type JobInput = Input<Job>;

const norm = (s: string) => s.trim().toLowerCase();

export const jobsRepo = {
  list(): Promise<Job[]> {
    return db.jobs.orderBy('updatedAt').reverse().toArray();
  },

  get(id: ID): Promise<Job | undefined> {
    return db.jobs.get(id);
  },

  /** Another job with the same company and job ID, if one exists. Blank job IDs never match. */
  findDuplicate(company: string, externalJobId: string, excludeId?: ID): Promise<Job | undefined> {
    const jobId = norm(externalJobId);
    if (!jobId) return Promise.resolve(undefined);
    return db.jobs
      .filter((j) => j.id !== excludeId && norm(j.externalJobId) === jobId && norm(j.company) === norm(company))
      .first();
  },

  async create(input: JobInput): Promise<Job> {
    const now = Date.now();
    const job: Job = { ...input, id: newId(), createdAt: now, updatedAt: now };
    await db.jobs.add(job);
    return job;
  },

  async update(id: ID, patch: Partial<JobInput>): Promise<void> {
    await db.jobs.update(id, { ...patch, updatedAt: Date.now() });
  },

  /** Deletes the job together with every referral linked to it. */
  async remove(id: ID): Promise<void> {
    await db.transaction('rw', db.jobs, db.referrals, async () => {
      await db.referrals.where('jobId').equals(id).delete();
      await db.jobs.delete(id);
    });
  },
};
