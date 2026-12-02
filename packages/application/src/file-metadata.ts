import type { FileObject } from '@allah-com/ports';

export interface FileMetadataRecord {
  readonly fileId: string;
  readonly storageKey: string;
  readonly filename: string;
  readonly mimeType: string;
  readonly size: number;
  readonly checksum: string | null;
  readonly accessClassification: 'public' | 'protected';
  readonly ownerPublicId: string;
  readonly createdAt: string | null;
}

export function toFileMetadata(
  file: FileObject,
  ownerPublicId: string,
  accessClassification: 'public' | 'protected' = 'protected',
): FileMetadataRecord {
  if (!ownerPublicId) throw new Error('file owner required');
  return {
    fileId: file.id,
    storageKey: file.storageKey,
    filename: file.filename,
    mimeType: file.mimeType,
    size: file.size,
    checksum: file.checksum ?? null,
    accessClassification,
    ownerPublicId,
    createdAt: file.createdAt ?? null,
  };
}

export function synchronizedFileMetadata(
  stored: readonly FileObject[],
  records: readonly FileMetadataRecord[],
): FileMetadataRecord[] {
  const existing = new Set(records.map((record) => record.fileId));
  return [
    ...records,
    ...stored
      .filter((file) => !existing.has(file.id))
      .map((file) => toFileMetadata(file, 'unassigned')),
  ];
}
