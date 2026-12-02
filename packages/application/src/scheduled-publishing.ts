import type { DocumentStatus } from '@allah-com/domain';

export interface ScheduledPublication {
  readonly documentPublicId: string;
  readonly publishAt: string;
  readonly status: DocumentStatus;
}

export function dueForPublication(schedule: ScheduledPublication, now: string): boolean {
  return schedule.status === 'approved' && schedule.publishAt <= now;
}

export function markScheduledPublished(schedule: ScheduledPublication): ScheduledPublication {
  return { ...schedule, status: 'published' };
}
