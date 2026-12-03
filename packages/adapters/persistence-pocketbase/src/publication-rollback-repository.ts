import type { EntityEnvelope } from '@allah-com/ports';
import type { Locale, PublicationRollback } from '@allah-com/domain';
import { createMappedRepository, type ProviderRecord, type RecordGateway } from './mapped-repository';

function mapPublicationRollback(record: ProviderRecord): PublicationRollback {
  return {
    publicId: record.public_id as PublicationRollback['publicId'],
    locale: record.locale as Locale,
    targetType: (record.target_type ?? 'document') as PublicationRollback['targetType'],
    targetPublicId: String(record.target_public_id ?? '') as PublicationRollback['targetPublicId'],
    rollbackToVersion: Number(record.rollback_to_version ?? 0),
    reason: String(record.reason ?? ''),
    initiatedBy: String(record.initiated_by ?? '') as PublicationRollback['initiatedBy'],
    status: (record.status ?? 'pending') as PublicationRollback['status'],
    createdAt: String(record.created_at ?? ''),
    executedAt: record.executed_at ? String(record.executed_at) : null,
  };
}

export function createPublicationRollbackRepository(gateway: RecordGateway) {
  const base = createMappedRepository(gateway, 'publication_rollback', mapPublicationRollback);
  return {
    ...base,
    async createForDocument(input: {
      publicId: string;
      locale: Locale;
      targetPublicId: string;
      rollbackToVersion: number;
      reason: string;
      initiatedBy: string;
    }): Promise<EntityEnvelope<PublicationRollback>> {
      const now = new Date().toISOString();
      return base.create(input.publicId, {
        locale: input.locale,
        target_type: 'document',
        target_public_id: input.targetPublicId,
        rollback_to_version: input.rollbackToVersion,
        reason: input.reason,
        initiated_by: input.initiatedBy,
        status: 'executed',
        created_at: now,
        executed_at: now,
      });
    },
  };
}
