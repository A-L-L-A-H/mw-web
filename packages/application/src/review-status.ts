export type ReviewStatus = 'draft' | 'in-review' | 'changes-requested' | 'approved' | 'rejected';

const transitions: Readonly<Record<ReviewStatus, readonly ReviewStatus[]>> = {
  draft: ['in-review'],
  'in-review': ['changes-requested', 'approved', 'rejected'],
  'changes-requested': ['in-review'],
  approved: [],
  rejected: [],
};

export function canTransition(from: ReviewStatus, to: ReviewStatus): boolean {
  return transitions[from].includes(to);
}
