import type { EntityEnvelope } from '@allah-com/ports';
import { createMappedRepository, escapeFilterValue, type ProviderRecord, type RecordGateway } from './mapped-repository';

export interface DocumentNotification {
  readonly publicId: string;
  readonly documentPublicId: string;
  readonly recipientPublicId: string | null;
  readonly event: 'submitted' | 'approved' | 'rejected' | 'scheduled' | 'published' | 'archived';
  readonly message: string;
  readonly actorPublicId: string;
  readonly readAt: string | null;
  readonly createdAt: string;
}

function mapNotification(record: ProviderRecord): DocumentNotification {
  return {
    publicId: record.public_id,
    documentPublicId: String(record.document ?? ''),
    recipientPublicId: record.recipient_public_id ? String(record.recipient_public_id) : null,
    event: record.event as DocumentNotification['event'],
    message: String(record.message ?? ''),
    actorPublicId: String(record.actor_public_id ?? ''),
    readAt: record.read_at ? String(record.read_at) : null,
    createdAt: String(record.created_at ?? ''),
  };
}

export function createDocumentNotificationRepository(gateway: RecordGateway) {
  const base = createMappedRepository(gateway, 'document_notifications', mapNotification);
  return {
    ...base,
    async createForDocument(input: {
      publicId: string;
      documentPublicId: string;
      event: DocumentNotification['event'];
      message: string;
      actorPublicId: string;
      recipientPublicId?: string;
    }): Promise<EntityEnvelope<DocumentNotification>> {
      const docRecord = await gateway.findByPublicId('knowledge_documents', input.documentPublicId);
      return base.create(input.publicId, {
        document: docRecord?.id ?? input.documentPublicId,
        ...(input.recipientPublicId ? { recipient_public_id: input.recipientPublicId } : {}),
        event: input.event,
        message: input.message,
        actor_public_id: input.actorPublicId,
        created_at: new Date().toISOString(),
      });
    },
    async listForDocument(documentPublicId: string) {
      const docRecord = await gateway.findByPublicId('knowledge_documents', documentPublicId);
      // The fallback value can originate from a route param, so it is escaped
      // before interpolation into the filter literal.
      const target = escapeFilterValue(docRecord?.id ?? documentPublicId);
      const page = await base.list({ filter: `document = "${target}"`, limit: 200 });
      return page.items;
    },
  };
}
