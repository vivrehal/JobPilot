import { useMemo, useState } from 'react';
import { Badge, Button, Card, EmptyState } from '@/components/ui';
import { useJobs, useReferrals, useResumes } from '@/hooks/useData';
import { formatTimestamp } from '@/lib/dates';
import { fileTypeLabel, isPdf, resumesRepo } from '@/lib/repos/resumes';
import type { ID, ResumeVersion } from '@/lib/types';
import { errorMessage, formatBytes, indexById } from '@/lib/utils';
import { downloadResume, openResume } from './openResume';
import { ResumeForm } from './ResumeForm';

type ModalState = { resume?: ResumeVersion } | null;

export function ResumesPage() {
  const resumes = useResumes();
  const jobs = useJobs();
  const referrals = useReferrals();
  const [showArchived, setShowArchived] = useState(false);
  const [modal, setModal] = useState<ModalState>(null);

  const resumesById = indexById(resumes);
  const jobCounts = useMemo(() => {
    const counts = new Map<ID, number>();
    for (const j of jobs) if (j.resumeVersionId) counts.set(j.resumeVersionId, (counts.get(j.resumeVersionId) ?? 0) + 1);
    return counts;
  }, [jobs]);

  const archivedCount = resumes.filter((r) => r.archived).length;
  const visible = resumes.filter((r) => showArchived || !r.archived);

  async function handleDelete(resume: ResumeVersion) {
    const linkedReferrals = referrals.filter((r) => r.resumeVersionId === resume.id).length;
    if (jobCounts.has(resume.id) || linkedReferrals) {
      alert('This version is linked to applications or referrals. Archive it instead to keep your history.');
      return;
    }
    if (!confirm(`Permanently delete "${resume.name}"?`)) return;
    try {
      await resumesRepo.remove(resume.id);
    } catch (err) {
      alert(errorMessage(err));
    }
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs text-gray-500">Files are stored only in this browser.</p>
        <Button variant="primary" onClick={() => setModal({})} className="shrink-0">
          + Upload
        </Button>
      </div>

      {resumes.length === 0 ? (
        <EmptyState
          title="No resume versions yet"
          description="Upload each version you send out so you always know which one went to which company."
        />
      ) : (
        <div className="space-y-2">
          {visible.map((resume) => {
            const parent = resume.parentId ? resumesById.get(resume.parentId) : undefined;
            const used = jobCounts.get(resume.id) ?? 0;
            return (
              <Card key={resume.id} className={resume.archived ? 'opacity-60' : undefined}>
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-gray-900">{resume.name}</p>
                    <p className="truncate text-xs text-gray-500">
                      {fileTypeLabel(resume)} · {formatBytes(resume.size)} · {formatTimestamp(resume.createdAt)}
                    </p>
                  </div>
                  <div className="flex shrink-0 gap-1">
                    {resume.isDefault && <Badge tone="indigo">Default</Badge>}
                    {resume.archived && <Badge>Archived</Badge>}
                  </div>
                </div>

                <div className="mt-2 space-y-1 text-xs text-gray-600">
                  {resume.targetRole && <p>For: {resume.targetRole}</p>}
                  {parent && <p>Based on: {parent.name}</p>}
                  <p>
                    Used in {used} application{used === 1 ? '' : 's'}
                  </p>
                  {resume.notes && <p className="whitespace-pre-wrap text-gray-500">{resume.notes}</p>}
                  {resume.tags.length > 0 && (
                    <div className="flex flex-wrap gap-1 pt-1">
                      {resume.tags.map((t) => (
                        <Badge key={t} tone="blue">
                          {t}
                        </Badge>
                      ))}
                    </div>
                  )}
                </div>

                <div className="mt-3 flex flex-wrap gap-1.5">
                  {isPdf(resume) && (
                    <Button size="sm" onClick={() => openResume(resume)}>
                      Preview
                    </Button>
                  )}
                  <Button size="sm" onClick={() => downloadResume(resume)}>
                    Download
                  </Button>
                  <Button size="sm" onClick={() => setModal({ resume })}>
                    Edit
                  </Button>
                  {!resume.isDefault && !resume.archived && (
                    <Button size="sm" onClick={() => resumesRepo.setDefault(resume.id)}>
                      Make default
                    </Button>
                  )}
                  <Button size="sm" onClick={() => resumesRepo.setArchived(resume.id, !resume.archived)}>
                    {resume.archived ? 'Unarchive' : 'Archive'}
                  </Button>
                  <Button size="sm" variant="danger" onClick={() => handleDelete(resume)}>
                    Delete
                  </Button>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {archivedCount > 0 && (
        <Button variant="ghost" size="sm" onClick={() => setShowArchived((v) => !v)}>
          {showArchived ? 'Hide archived' : `Show archived (${archivedCount})`}
        </Button>
      )}

      {modal && <ResumeForm resume={modal.resume} onClose={() => setModal(null)} />}
    </div>
  );
}
