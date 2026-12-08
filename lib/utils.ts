/** Builds an id → item lookup. */
export function indexById<T extends { id: string }>(items: T[]): Map<string, T> {
  return new Map(items.map((item) => [item.id, item]));
}

export const newId = () => crypto.randomUUID();

/** Strips system-managed fields, turning a stored entity back into form input. */
export function withoutMeta<T extends { id: string; createdAt: number; updatedAt: number }>({
  id,
  createdAt,
  updatedAt,
  ...input
}: T): Omit<T, 'id' | 'createdAt' | 'updatedAt'> {
  return input;
}

/** "Backend, Java , ,SDE" → ["Backend", "Java", "SDE"] */
export function parseTags(text: string): string[] {
  return [...new Set(text.split(',').map((t) => t.trim()).filter(Boolean))];
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function matchesQuery(query: string, ...fields: (string | undefined)[]): boolean {
  const q = query.trim().toLowerCase();
  return !q || fields.some((f) => f?.toLowerCase().includes(q));
}

export const errorMessage = (e: unknown) => (e instanceof Error ? e.message : String(e));
