import { db } from '../db';
import { newId } from '../utils';
import type { ID, ResumeVersion } from '../types';

export const RESUME_MIME = {
  pdf: 'application/pdf',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
} as const;

export const RESUME_ACCEPT = '.pdf,.docx';
export const MAX_RESUME_BYTES = 10 * 1024 * 1024;

/** Editable metadata of a resume version (the file itself is immutable). */
export type ResumeMeta = Pick<ResumeVersion, 'name' | 'targetRole' | 'tags' | 'notes' | 'parentId'>;

export class ResumeInUseError extends Error {
  constructor(public readonly jobs: number, public readonly referrals: number) {
    super(
      `This version is linked to ${jobs} job(s) and ${referrals} referral(s). Archive it instead to keep your history.`,
    );
  }
}

function detectMimeType(file: File): string | undefined {
  const ext = file.name.split('.').pop()?.toLowerCase();
  if (file.type === RESUME_MIME.pdf || ext === 'pdf') return RESUME_MIME.pdf;
  if (file.type === RESUME_MIME.docx || ext === 'docx') return RESUME_MIME.docx;
  return undefined;
}

export const isPdf = (resume: ResumeVersion) => resume.mimeType === RESUME_MIME.pdf;
export const fileTypeLabel = (resume: ResumeVersion) => (isPdf(resume) ? 'PDF' : 'DOCX');

function clearDefault() {
  return db.resumes.filter((r) => r.isDefault).modify({ isDefault: false });
}

export const resumesRepo = {
  list(): Promise<ResumeVersion[]> {
    return db.resumes.orderBy('createdAt').reverse().toArray();
  },

  get(id: ID): Promise<ResumeVersion | undefined> {
    return db.resumes.get(id);
  },

  async getFile(id: ID): Promise<Blob | undefined> {
    return (await db.resumeFiles.get(id))?.blob;
  },

  /** Stores a new version. The first version ever uploaded becomes the default. */
  async create(file: File, meta: ResumeMeta, makeDefault = false): Promise<ResumeVersion> {
    const mimeType = detectMimeType(file);
    if (!mimeType) throw new Error('Only PDF and DOCX files are supported.');
    if (file.size > MAX_RESUME_BYTES) throw new Error('File is larger than 10 MB.');

    const now = Date.now();
    const resume: ResumeVersion = {
      ...meta,
      id: newId(),
      fileName: file.name,
      mimeType,
      size: file.size,
      isDefault: false,
      archived: false,
      createdAt: now,
      updatedAt: now,
    };

    await db.transaction('rw', db.resumes, db.resumeFiles, async () => {
      const hasDefault = (await db.resumes.filter((r) => r.isDefault).count()) > 0;
      resume.isDefault = makeDefault || !hasDefault;
      if (resume.isDefault) await clearDefault();
      await db.resumes.add(resume);
      await db.resumeFiles.add({ id: resume.id, blob: new Blob([file], { type: mimeType }) });
    });

    return resume;
  },

  async update(id: ID, patch: Partial<ResumeMeta>): Promise<void> {
    await db.resumes.update(id, { ...patch, updatedAt: Date.now() });
  },

  async setDefault(id: ID): Promise<void> {
    await db.transaction('rw', db.resumes, async () => {
      await clearDefault();
      await db.resumes.update(id, { isDefault: true, archived: false, updatedAt: Date.now() });
    });
  },

  /** Archived versions stay linked to past applications but are hidden from pickers. */
  async setArchived(id: ID, archived: boolean): Promise<void> {
    const patch = archived ? { archived, isDefault: false } : { archived };
    await db.resumes.update(id, { ...patch, updatedAt: Date.now() });
  },

  async usage(id: ID): Promise<{ jobs: number; referrals: number }> {
    const [jobs, referrals] = await Promise.all([
      db.jobs.where('resumeVersionId').equals(id).count(),
      db.referrals.where('resumeVersionId').equals(id).count(),
    ]);
    return { jobs, referrals };
  },

  /** Permanently deletes an unused version. Throws ResumeInUseError if anything links to it. */
  async remove(id: ID): Promise<void> {
    await db.transaction('rw', [db.resumes, db.resumeFiles, db.jobs, db.referrals], async () => {
      const { jobs, referrals } = await this.usage(id);
      if (jobs || referrals) throw new ResumeInUseError(jobs, referrals);
      await db.resumes.filter((r) => r.parentId === id).modify({ parentId: undefined });
      await db.resumes.delete(id);
      await db.resumeFiles.delete(id);
    });
  },
};
