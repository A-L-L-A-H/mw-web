import { describe, expect, test } from 'bun:test';
import { mapPBRecord } from './pocketbase-gateway';

describe('PocketBase record mapping', () => {
  test('preserves relationship and taxonomy fields consumed by domain mappers', () => {
    const record = mapPBRecord({
      id: 'pb-1',
      public_id: 'PUBLIC-1',
      from_concept: 'CONCEPT-A',
      to_concept: 'CONCEPT-B',
      relation_type: 'RELATION-1',
      is_directed: true,
      sort_order: 3,
      parent: 'PARENT-1',
      inverse_name: 'has subtype',
      snapshot: '{"a":1}',
      change_summary: 'draft',
      secret_token: 'must-not-leak',
    });

    expect(record.from_concept).toBe('CONCEPT-A');
    expect(record.to_concept).toBe('CONCEPT-B');
    expect(record.relation_type).toBe('RELATION-1');
    expect(record.is_directed).toBe(true);
    expect(record.sort_order).toBe(3);
    expect(record.parent).toBe('PARENT-1');
    expect(record.inverse_name).toBe('has subtype');
    expect(record.snapshot).toBe('{"a":1}');
    expect(record.change_summary).toBe('draft');
    expect(record.secret_token).toBeUndefined();
  });
});
