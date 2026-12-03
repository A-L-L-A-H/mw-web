import type { PublicId } from '../shared/public-id';

/** Minimal concept view the rule engine can classify. */
export interface ClassifiableConcept {
  readonly title?: string;
  readonly summary?: string;
  readonly labels?: Readonly<Record<string, string>>;
}

export interface ClassificationRule {
  readonly id: string;
  readonly taxonomyId: PublicId;
  readonly keywords: readonly string[];
  /** Confidence multiplier; defaults to 1. */
  readonly weight?: number;
}

export interface ClassificationCandidate {
  readonly taxonomyId: PublicId;
  readonly confidence: number;
  readonly matchedRule: string;
}

/** Extension point: embedding-based classifiers can implement this later. */
export interface ConceptClassifier {
  classify(concept: ClassifiableConcept): Promise<readonly ClassificationCandidate[]> | readonly ClassificationCandidate[];
}

function buildHaystack(concept: ClassifiableConcept): string {
  return [concept.title ?? '', concept.summary ?? '', ...Object.values(concept.labels ?? {})]
    .join(' ')
    .toLowerCase();
}

/**
 * Rule-based classifier: keyword matching over title, summary and labels.
 * Returns one candidate per taxonomy, keeping the highest-confidence rule.
 */
export class ClassificationEngine implements ConceptClassifier {
  readonly #rules: readonly ClassificationRule[];

  constructor(rules: readonly ClassificationRule[]) {
    this.#rules = rules;
  }

  get rules(): readonly ClassificationRule[] {
    return this.#rules;
  }

  classify(concept: ClassifiableConcept): readonly ClassificationCandidate[] {
    const text = buildHaystack(concept);
    const best = new Map<PublicId, ClassificationCandidate>();
    for (const rule of this.#rules) {
      if (rule.keywords.length === 0) continue;
      const matched = rule.keywords.filter((keyword) => text.includes(keyword.toLowerCase()));
      if (matched.length === 0) continue;
      const weight = rule.weight ?? 1;
      const confidence = Math.min(1, (matched.length / rule.keywords.length) * weight);
      const previous = best.get(rule.taxonomyId);
      if (!previous || confidence > previous.confidence) {
        best.set(rule.taxonomyId, { taxonomyId: rule.taxonomyId, confidence, matchedRule: rule.id });
      }
    }
    return [...best.values()].sort((a, b) => b.confidence - a.confidence);
  }
}
