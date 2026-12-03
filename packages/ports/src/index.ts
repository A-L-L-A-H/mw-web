/**
 * Canonical port contracts. These interfaces are provider-neutral.
 * Domain and application packages may depend on this file; adapters implement it.
 */

import type {
  PageRequest as PersistencePageRequest,
  Page as PersistencePage,
  PersistenceCapabilityProfile,
  EntityEnvelope,
  Repository,
  PersistencePort,
} from './persistence';

import type {
  FileObject,
  UploadFileInput,
  FileStorageCapabilityProfile,
  FileStoragePort,
} from './file-storage';

import type {
  SearchRequest,
  SearchHit,
  SearchPage,
  SearchCapabilityProfile,
  SearchPort,
} from './search';

import type {
  DomainEvent,
  RealtimeSubscription,
  RealtimeCapabilityProfile,
  RealtimePort,
} from './realtime';

import type {
  SupportedLocale,
  LocalizedMailTemplate,
  MailMessage,
  MailDeliveryResult,
  MailCapabilityProfile,
  MailPort,
} from './mail';

// Re-export canonical types from submodules
export type PageRequest = PersistencePageRequest;
export type Page<T> = PersistencePage<T>;
export type CapabilityProfile = PersistenceCapabilityProfile;
export { UnsupportedOperationError } from './persistence';
export type { EntityEnvelope, Repository, PersistencePort };
export type { FileObject, UploadFileInput, FileStorageCapabilityProfile, FileStoragePort };
export type { SearchRequest, SearchHit, SearchPage, SearchCapabilityProfile, SearchPort };
export type { DomainEvent, RealtimeSubscription, RealtimeCapabilityProfile, RealtimePort };
export type { SupportedLocale, LocalizedMailTemplate, MailMessage, MailDeliveryResult, MailCapabilityProfile, MailPort };

// Unified concept types (domain-level, not provider-specific)
export interface Concept {
  readonly id: string;
  readonly slug: string;
  readonly labels: Readonly<Record<string, string>>;
  readonly status: 'draft' | 'published' | 'archived';
}

export interface ConceptRepository {
  findById(id: string): Promise<Concept | null>;
  findBySlug(locale: string, slug: string): Promise<Concept | null>;
  listPublished(request: PageRequest): Promise<Page<Concept>>;
  create(input: Omit<Concept, 'id'>): Promise<Concept>;
}

export interface Ports {
  readonly capabilities: CapabilityProfile;
  readonly concepts: ConceptRepository;
  readonly files: FileStoragePort;
  readonly search: SearchPort;
  readonly mail: MailPort;
  readonly realtime: RealtimePort;
}

export * from './persistence';
export * from './file-storage';
export * from './search';
export * from './realtime';
export * from './mail';
