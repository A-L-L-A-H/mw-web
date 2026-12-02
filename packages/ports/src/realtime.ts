export interface DomainEvent {
  readonly id: string;
  readonly type: string;
  readonly occurredAt: string;
  readonly aggregatePublicId: string;
  readonly payload: Readonly<Record<string, unknown>>;
}

export interface RealtimeSubscription {
  readonly close: () => void;
}

export interface RealtimeCapabilityProfile {
  readonly publish: boolean;
  readonly subscribe: boolean;
  readonly replay: boolean;
}

export interface RealtimePort {
  readonly capabilities: RealtimeCapabilityProfile;
  publish(event: DomainEvent): Promise<void>;
  subscribe(type: string, handler: (event: DomainEvent) => void): RealtimeSubscription;
}
