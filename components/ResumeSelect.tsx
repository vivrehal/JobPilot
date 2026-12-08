import { useResumes } from '@/hooks/useData';
import type { ID } from '@/lib/types';
import { Select } from './ui';

/** Picker for active resume versions. Keeps showing the current value even if it was archived. */
export function ResumeSelect({ value, onChange }: { value?: ID; onChange: (id: ID | undefined) => void }) {
  const resumes = useResumes();
  const options = resumes.filter((r) => !r.archived || r.id === value);

  return (
    <Select value={value ?? ''} onChange={(e) => onChange(e.target.value || undefined)}>
      <option value="">None</option>
      {options.map((r) => (
        <option key={r.id} value={r.id}>
          {r.name}
          {r.isDefault ? ' (default)' : ''}
          {r.archived ? ' (archived)' : ''}
        </option>
      ))}
    </Select>
  );
}
