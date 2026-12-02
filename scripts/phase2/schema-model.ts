export interface FieldDefinition {
  readonly name: string;
  readonly type: 'text' | 'number' | 'bool' | 'date' | 'json' | 'relation' | 'email' | 'url' | 'editor';
  readonly required?: boolean;
  readonly unique?: boolean;
  readonly collection?: string;
  readonly max?: number;
  readonly values?: readonly string[];
}

export interface CollectionDefinition {
  readonly name: string;
  readonly type?: 'base' | 'auth' | 'view';
  readonly fields: readonly FieldDefinition[];
  readonly indexes?: readonly string[];
  readonly listRule?: string | null;
  readonly viewRule?: string | null;
  readonly createRule?: string | null;
  readonly updateRule?: string | null;
  readonly deleteRule?: string | null;
}

export interface MigrationDefinition {
  readonly id: string;
  readonly description: string;
  readonly collections: readonly CollectionDefinition[];
}

export const BASE_IDENTITY_FIELDS: readonly FieldDefinition[] = [
  { name: 'public_id', type: 'text', required: true, unique: true },
  { name: 'pb_record_id', type: 'text', unique: true },
  { name: 'locale', type: 'text', required: true, values: ['id', 'en', 'ar'] },
];

export function fields(...extra: readonly FieldDefinition[]): readonly FieldDefinition[] {
  return [...BASE_IDENTITY_FIELDS, ...extra];
}
