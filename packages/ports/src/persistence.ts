export interface PageRequest {
  readonly limit?: number;
  readonly cursor?: string;
  readonly offset?: number;
  readonly locale?: string;
  readonly filter?: string;
  readonly status?: string;
}

export interface Page<T> {
  readonly items: readonly T[];
  readonly nextCursor: string | null;
}

export interface PersistenceCapabilityProfile {
  readonly transactions: 'none' | 'single-record' | 'multi-record';
  readonly cursorPagination: boolean;
  readonly offsetPagination: boolean;
  readonly optimisticConcurrency: boolean;
  readonly atomicUpsert: boolean;
  readonly fullText: boolean;
  readonly realtime: boolean;
  readonly vector: boolean;
}

export class UnsupportedOperationError extends Error {
  readonly operation: string;
  readonly provider: string;
  constructor(operation: string, provider: string) {
    super(`unsupported operation ${operation} for provider ${provider}`);
    this.name = 'UnsupportedOperationError';
    this.operation = operation;
    this.provider = provider;
  }
}

/** Base class for provider-neutral persistence failures. */
export class PersistenceError extends Error {
  constructor(message: string) {
    super(message);
    this.name = new.target.name;
  }
}

export class NotFoundError extends PersistenceError {
  readonly entity: string;
  readonly id: string;
  constructor(entity: string, id: string) {
    super(`${entity} "${id}" not found`);
    this.entity = entity;
    this.id = id;
  }
}

export class ConflictError extends PersistenceError {
  readonly entity: string;
  readonly detail: string | undefined;
  constructor(entity: string, detail?: string) {
    super(detail ? `${entity} conflict: ${detail}` : `${entity} conflict`);
    this.entity = entity;
    this.detail = detail;
  }
}

export class ValidationError extends PersistenceError {
  readonly details: unknown;
  constructor(message: string, details?: unknown) {
    super(message);
    this.details = details;
  }
}

export class UnauthorizedError extends PersistenceError {
  constructor(message = 'unauthorized') {
    super(message);
  }
}

export interface EntityEnvelope<T> {
  readonly publicId: string;
  readonly providerId: string;
  readonly entity: T;
}

export interface Repository<TEntity, TCreate> {
  /** Look up by canonical public id (domain identity). */
  findById(id: string): Promise<TEntity | null>;
  findByPublicId(publicId: string): Promise<TEntity | null>;
  findByProviderId(providerId: string): Promise<TEntity | null>;
  list(request: PageRequest): Promise<Page<TEntity>>;
  create(publicId: string, input: TCreate): Promise<EntityEnvelope<TEntity>>;
  /** Partial update addressed by canonical public id. Throws NotFoundError when absent. */
  update(publicId: string, input: Partial<TCreate>): Promise<EntityEnvelope<TEntity>>;
  /** Delete addressed by canonical public id. Throws NotFoundError when absent. */
  delete(publicId: string): Promise<void>;
}

import type { SearchPort } from './search';

export interface PersistencePort {
  readonly capabilities: PersistenceCapabilityProfile;
  readonly repositories: {
    readonly concepts: Repository<unknown, unknown>;
    readonly ontologies: Repository<unknown, unknown>;
    readonly sources: Repository<unknown, unknown>;
    readonly research: Repository<unknown, unknown>;
    readonly community: Repository<unknown, unknown>;
    readonly documents?: Repository<unknown, unknown>;
  };
  readonly search: SearchPort;
  health(): Promise<{ readonly status: 'ok' | 'degraded'; readonly provider: string }>;
}
