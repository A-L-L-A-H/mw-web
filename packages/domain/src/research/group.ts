export interface ResearchGroup {
  readonly publicId: string;
  readonly name: string;
  readonly memberPublicIds: readonly string[];
}

export function assertResearchGroup(group: ResearchGroup): void {
  if (!group.publicId || !group.name.trim()) throw new Error('incomplete research group');
  if (new Set(group.memberPublicIds).size !== group.memberPublicIds.length) throw new Error('duplicate research group member');
}
