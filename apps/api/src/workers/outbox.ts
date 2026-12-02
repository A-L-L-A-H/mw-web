import type { DomainEvent, RealtimePort } from '../../../../packages/ports/src/realtime';

export interface OutboxRecord {
  readonly id: string;
  readonly event: DomainEvent;
  readonly published: boolean;
}

export function createOutboxRecord(id: string, event: DomainEvent): OutboxRecord {
  return { id, event, published: false };
}

export async function dispatchOutbox(records: readonly OutboxRecord[], realtime: RealtimePort): Promise<OutboxRecord[]> {
  const pending = records.filter((record) => !record.published);
  for (const record of pending) {
    await realtime.publish(record.event);
  }
  return records.map((record) => pending.includes(record) ? { ...record, published: true } : record);
}
