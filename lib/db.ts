import Dexie, { type EntityTable } from 'dexie';
import type { Contact, Job, Referral, ResumeFile, ResumeVersion, SettingsRow } from './types';

/**
 * IndexedDB database (via Dexie). Works in the side panel and the service worker,
 * and stores resume files as Blobs.
 *
 * Schema strings list only *indexed* fields; every other property is still stored.
 * Never edit an existing version: to change indexes, add `this.version(2).stores({...})`
 * (plus `.upgrade(tx => ...)` if existing rows need migrating).
 */
class JobPilotDB extends Dexie {
  jobs!: EntityTable<Job, 'id'>;
  contacts!: EntityTable<Contact, 'id'>;
  referrals!: EntityTable<Referral, 'id'>;
  resumes!: EntityTable<ResumeVersion, 'id'>;
  resumeFiles!: EntityTable<ResumeFile, 'id'>;
  settings!: EntityTable<SettingsRow, 'id'>;

  constructor() {
    super('jobpilot');
    this.version(1).stores({
      jobs: 'id, status, updatedAt, resumeVersionId',
      contacts: 'id, name',
      referrals: 'id, jobId, contactId, status, updatedAt, resumeVersionId',
      resumes: 'id, createdAt',
      resumeFiles: 'id',
      settings: 'id',
    });
  }
}

export const db = new JobPilotDB();
