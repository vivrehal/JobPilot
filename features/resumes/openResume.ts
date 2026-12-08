import { downloadBlob, openBlob } from '@/lib/files';
import { isPdf, resumesRepo } from '@/lib/repos/resumes';
import type { ResumeVersion } from '@/lib/types';

/** PDFs open in Chrome's viewer; DOCX files (which browsers can't render) are downloaded. */
export async function openResume(resume: ResumeVersion): Promise<void> {
  const blob = await resumesRepo.getFile(resume.id);
  if (!blob) {
    alert('The file for this resume version could not be found.');
    return;
  }
  if (isPdf(resume)) openBlob(blob);
  else downloadBlob(blob, resume.fileName);
}

export async function downloadResume(resume: ResumeVersion): Promise<void> {
  const blob = await resumesRepo.getFile(resume.id);
  if (blob) downloadBlob(blob, resume.fileName);
}
