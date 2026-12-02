import { assertSourceInvariant, type KnowledgeSource } from '@allah-com/domain';

export function createSource(source: KnowledgeSource): KnowledgeSource {
  assertSourceInvariant(source);
  return source;
}
