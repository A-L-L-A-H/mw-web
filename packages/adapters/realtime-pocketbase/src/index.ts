import type { DomainEvent, RealtimeCapabilityProfile, RealtimePort, RealtimeSubscription } from '../../../ports/src/realtime';

export const realtimeCapabilities: RealtimeCapabilityProfile = {
  publish: true,
  subscribe: true,
  replay: false,
};

export function createInMemoryRealtimeAdapter(): RealtimePort {
  const handlers = new Map<string, Set<(event: DomainEvent) => void>>();
  return {
    capabilities: realtimeCapabilities,
    async publish(event: DomainEvent): Promise<void> {
      for (const handler of handlers.get(event.type) ?? []) handler(event);
    },
    subscribe(type: string, handler: (event: DomainEvent) => void): RealtimeSubscription {
      const set = handlers.get(type) ?? new Set<(event: DomainEvent) => void>();
      set.add(handler);
      handlers.set(type, set);
      return { close: () => set.delete(handler) };
    },
  };
}
