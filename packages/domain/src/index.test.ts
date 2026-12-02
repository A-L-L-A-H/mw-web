import { describe, expect, test } from 'bun:test';
import { assertConceptInvariant, localizedLabel, createPublicId, type Concept } from './index';
const concept: Concept = {
  publicId: createPublicId(1_700_000_000_000, new Uint8Array(10)),
  slug: 'truth',
  labels: { id: 'Kebenaran', en: 'Truth', ar: 'الحقيقة' },
  status: 'published',
  summary: [{ locale: 'id', value: 'Ringkasan' }],
};
describe('domain-kernel', () => {
  test('concept invariant holds for valid domain object', () => { expect(() => assertConceptInvariant(concept)).not.toThrow(); });
  test('localization uses the requested locale when present', () => { expect(localizedLabel(concept, 'ar')).toBe('الحقيقة'); });
});
