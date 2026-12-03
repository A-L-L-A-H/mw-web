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

export interface EntityEnvelope<T> {
  readonly publicId: string;
  readonly providerId: string;
  readonly entity: T;
}

export interface Repository<TEntity, TCreate> {
  findByPublicId(publicId: string): Promise<TEntity | null>;
  findByProviderId(providerId: string): Promise<TEntity | null>;
  list(request: PageRequest): Promise<Page<TEntity>>;
  create(publicId: string, input: TCreate): Promise<EntityEnvelope<TEntity>>;
}

export interface PersistencePort {
  readonly capabilities: PersistenceCapabilityProfile;
  readonly repositories: {
    readonly concepts: Repository<unknown, unknown>;
    readonly ontologies: Repository<unknown, unknown>;
    readonly sources: Repository<unknown, unknown>;
    readonly research: Repository<unknown, unknown>;
    readonly community: Repository<unknown, unknown>;
  };
  health(): Promise<{ readonly status: 'ok' | 'degraded'; readonly provider: string }>;
}
