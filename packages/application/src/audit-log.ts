export interface BlamelessAuditEvent {
  readonly publicId: string;
  readonly action: string;
  readonly actorPublicId: string;
  readonly reason: string;
  readonly timestamp: string;
}

export function createAuditEvent(input: BlamelessAuditEvent): BlamelessAuditEvent {
  if (!input.publicId || !input.action || !input.reason.trim() || !input.timestamp) throw new Error('incomplete audit event');
  return input;
}
