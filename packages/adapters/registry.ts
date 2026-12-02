import type { Ports } from '@allah-com/ports';

export type ProviderName = 'pocketbase' | 'console' | 'basic';

export interface AdapterRegistration {
  readonly name: string;
  readonly provider: ProviderName;
  readonly createPorts: () => Ports;
}

const registrations = new Map<string, AdapterRegistration>();

export function registerAdapter(registration: AdapterRegistration): void {
  if (registrations.has(registration.name)) throw new Error(`duplicate adapter: ${registration.name}`);
  registrations.set(registration.name, registration);
}

export function resolvePorts(provider: ProviderName): Ports {
  const found = [...registrations.values()].find((r) => r.provider === provider);
  if (!found) throw new Error(`no adapter registered for provider: ${provider}`);
  return found.createPorts();
}

export function registeredAdapters(): readonly AdapterRegistration[] {
  return [...registrations.values()];
}
