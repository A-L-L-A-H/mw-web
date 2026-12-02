export interface DocumentRevision {
  readonly publicId: string;
  readonly documentPublicId: string;
  readonly content: string;
}

export function createDocumentRevision(documentPublicId: string, content: string, index: number): DocumentRevision {
  if (!documentPublicId || !content.trim()) throw new Error('document revision requires document and content');
  return { publicId: `DOCREV-${documentPublicId}-${index}`, documentPublicId, content };
}
