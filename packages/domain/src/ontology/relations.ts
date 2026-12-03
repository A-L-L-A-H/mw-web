import type { PublicId } from '../shared/public-id';
import { RELATION_TYPES, type RelationKind } from './entities';

export interface PredefinedRelationType {
  readonly kind: RelationKind;
  readonly inverse: RelationKind;
  readonly label: string;
  readonly inverseLabel: string;
}

/** The predefined relation-type catalogue (is_a, part_of, supported kinds). */
export function listRelationTypes(): readonly PredefinedRelationType[] {
  return RELATION_TYPES;
}

export function isRelationKind(value: string): value is RelationKind {
  return RELATION_TYPES.some((type) => type.kind === value);
}

export function getRelationType(kind: RelationKind): PredefinedRelationType {
  const found = RELATION_TYPES.find((type) => type.kind === kind);
  if (!found) throw new Error(`unknown relation kind ${kind}`);
  return found;
}

export function getInverseKind(kind: RelationKind): RelationKind {
  return getRelationType(kind).inverse;
}

const SELF_INVALID_KINDS: ReadonlySet<RelationKind> = new Set(['is_a', 'part_of', 'derives_from']);

/** Rejects self-referential hierarchical edges; generic relations may self-reference. */
export function validateConceptRelationship(input: {
  readonly fromConceptId: PublicId;
  readonly toConceptId: PublicId;
  readonly kind: RelationKind;
}): void {
  if (input.fromConceptId === input.toConceptId && SELF_INVALID_KINDS.has(input.kind)) {
    throw new Error(`self-referential ${input.kind} relationship is invalid`);
  }
}
