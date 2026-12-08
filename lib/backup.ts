import { db } from './db';
import { today } from './dates';
import { base64ToBlob, blobToBase64, downloadBlob } from './files';
import type { Contact, Job, Referral, ResumeVersion, SettingsRow } from './types';

/**
 * Full backup, including resume files, as a single JSON file.
 * All data is local, so this is the user's only protection against
 * uninstalling the extension or clearing browser data.
 */

const FORMAT = 'jobpilot-backup';
const VERSION = 1;

interface Backup {
  format: typeof FORMAT;
  version: number;
  exportedAt: string;
  jobs: Job[];
  contacts: Contact[];
  referrals: Referral[];
  resumes: ResumeVersion[];
  resumeFiles: { id: string; type: string; base64: string }[];
  settings: SettingsRow[];
}

export async function exportBackup(): Promise<void> {
  const files = await db.resumeFiles.toArray();
  const backup: Backup = {
    format: FORMAT,
    version: VERSION,
    exportedAt: new Date().toISOString(),
    jobs: await db.jobs.toArray(),
    contacts: await db.contacts.toArray(),
    referrals: await db.referrals.toArray(),
    resumes: await db.resumes.toArray(),
    resumeFiles: await Promise.all(
      files.map(async (f) => ({ id: f.id, type: f.blob.type, base64: await blobToBase64(f.blob) })),
    ),
    settings: await db.settings.toArray(),
  };
  const blob = new Blob([JSON.stringify(backup)], { type: 'application/json' });
  downloadBlob(blob, `jobpilot-backup-${today()}.json`);
}

function parseBackup(text: string): Backup {
  const data = JSON.parse(text) as Partial<Backup>;
  if (data.format !== FORMAT) throw new Error('This is not a JobPilot backup file.');
  if (typeof data.version !== 'number' || data.version > VERSION) {
    throw new Error('This backup was made by a newer version of JobPilot. Please update the extension.');
  }
  const lists = [data.jobs, data.contacts, data.referrals, data.resumes, data.resumeFiles, data.settings];
  if (!lists.every(Array.isArray)) throw new Error('The backup file is incomplete or damaged.');
  return data as Backup;
}

/** Replaces ALL current data with the backup's contents. */
export async function importBackup(file: File): Promise<void> {
  const backup = parseBackup(await file.text());
  const resumeFiles = backup.resumeFiles.map((f) => ({ id: f.id, blob: base64ToBlob(f.base64, f.type) }));

  await db.transaction('rw', db.tables, async () => {
    await Promise.all(db.tables.map((t) => t.clear()));
    await db.jobs.bulkAdd(backup.jobs);
    await db.contacts.bulkAdd(backup.contacts);
    await db.referrals.bulkAdd(backup.referrals);
    await db.resumes.bulkAdd(backup.resumes);
    await db.resumeFiles.bulkAdd(resumeFiles);
    await db.settings.bulkAdd(backup.settings);
  });
}
