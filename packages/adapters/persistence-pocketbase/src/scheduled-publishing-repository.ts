import type { EntityEnvelope, Page, PageRequest } from '@allah-com/ports';
import type { ScheduledPublishing } from '@allah-com/domain';
import { createMappedRepository, type ProviderRecord, type RecordGateway } from './mapped-repository';

function mapScheduledPublishing(record: ProviderRecord): ScheduledPublishing {
  return {
    publicId: record.public_id as ScheduledPublishing['publicId'],
    locale: record.locale as ScheduledPublishing['locale'],
    targetType: record.target_type as ScheduledPublishing['targetType'],
    targetPublicId: String(record.target_public_id ?? '') as ScheduledPublishing['targetPublicId'],
    action: record.action as ScheduledPublishing['action'],
    scheduledAt: String(record.scheduled_at ?? ''),
    status: record.status as ScheduledPublishing['status'],
    createdBy: String(record.created_by ?? '') as ScheduledPublishing['createdBy'],
    executedAt: record.executed_at ? String(record.executed_at) : null,
    errorMessage: record.error_message ? String(record.error_message) : null,
  };
}

export function createScheduledPublishingRepository(gateway: RecordGateway) {
  const base = createMappedRepository(gateway, 'scheduled_publishing', mapScheduledPublishing);
  return {
    ...base,
    async createForDocument(input: {
      publicId: string;
      locale: ScheduledPublishing['locale'];
      targetPublicId: string;
      action: ScheduledPublishing['action'];
      scheduledAt: string;
      createdBy: string;
    }): Promise<EntityEnvelope<ScheduledPublishing>> {
      return base.create(input.publicId, {
        locale: input.locale,
        target_type: 'document',
        target_public_id: input.targetPublicId,
        action: input.action,
        scheduled_at: input.scheduledAt,
        status: 'pending',
        created_by: input.createdBy,
        executed_at: null,
        error_message: null,
      });
    },
    async listPending(request: PageRequest = {}): Promise<Page<ScheduledPublishing>> {
      // request.filter is an internal-only provider filter expression: all
      // current callers pass constants, never user input. Never forward raw
      // request data here; escape values with escapeFilterValue first.
      return base.list({ ...request, filter: request.filter ? `${request.filter} && status = "pending"` : 'status = "pending"', limit: request.limit ?? 100 });
    },
  };
}
