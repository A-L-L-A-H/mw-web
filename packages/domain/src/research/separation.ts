export type ResearchContributionKind = 'interpretation' | 'hypothesis' | 'conclusion';

export interface ResearchContribution {
  readonly publicId: string;
  readonly claimPublicId: string;
  readonly kind: ResearchContributionKind;
  readonly statement: string;
}

export function separateContribution(contribution: ResearchContribution): ResearchContribution {
  if (!Object.values(['interpretation', 'hypothesis', 'conclusion']).includes(contribution.kind)) throw new Error('invalid research contribution kind');
  return contribution;
}
