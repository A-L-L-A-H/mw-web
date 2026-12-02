export interface RevisionRecord {
  readonly publicId: string;
  readonly entityPublicId: string;
  readonly note: string;
}

export function createRevision(entityPublicId: string, note: string, index: number): RevisionRecord {
  if (!entityPublicId || !note.trim()) throw new Error('revision requires entity and note');
  return { publicId: `REV-${entityPublicId}-${index}`, entityPublicId, note };
}
