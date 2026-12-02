export interface ClassificationInput {
  readonly termId: string;
  readonly taxonomyId: string;
}

export function mapClassification(input: ClassificationInput): { key: string; termId: string; taxonomyId: string } {
  if (!input.termId || !input.taxonomyId) throw new Error('termId and taxonomyId required');
  return { key: `${input.taxonomyId}:${input.termId}`, termId: input.termId, taxonomyId: input.taxonomyId };
}
