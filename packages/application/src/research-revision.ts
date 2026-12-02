export function researchRevision(claimPublicId: string, note: string, version: number) {
  if (!claimPublicId || !note.trim()) throw new Error('research revision requires claim and note');
  return { publicId: `RESREV-${claimPublicId}-${version}`, claimPublicId, note, version };
}
