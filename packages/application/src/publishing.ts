import type { DocumentStatus } from '@allah-com/domain';

const publishingTransitions: Readonly<Record<DocumentStatus, readonly DocumentStatus[]>> = {
  draft: ['in_review', 'archived'],
  in_review: ['draft', 'approved'],
  approved: ['published', 'archived'],
  published: ['archived'],
  archived: [],
};

export function transitionPublishingStatus(current: DocumentStatus, next: DocumentStatus): DocumentStatus {
  if (!publishingTransitions[current].includes(next)) {
    throw new Error(`invalid publishing transition ${current} -> ${next}`);
  }
  return next;
}
