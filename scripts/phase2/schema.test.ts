import { describe, expect, test } from 'bun:test';
import { expectedBaseCollections, expectedExtendedCollections, migrations } from './migrations';

describe('extended schema decision', () => {
  test('covers the 34-collection base set', () => {
    const names = new Set(migrations.flatMap((m) => m.collections.map((c) => c.name)));
    for (const name of expectedBaseCollections) expect(names.has(name)).toBe(true);
  });

  test('covers ADR-006 extended collections without generic JSON collapse', () => {
    const names = new Set(migrations.flatMap((m) => m.collections.map((c) => c.name)));
    for (const name of expectedExtendedCollections) expect(names.has(name)).toBe(true);
    const concepts = migrations.flatMap((m) => m.collections).find((c) => c.name === 'concepts');
    expect(concepts?.fields.some((f) => f.name === 'payload' && f.type === 'json')).toBe(false);
  });

  test('every collection carries stable public ID and mapping fields', () => {
    for (const collection of migrations.flatMap((m) => m.collections)) {
      const fieldNames = collection.fields.map((f) => f.name);
      expect(fieldNames).toContain('public_id');
      expect(fieldNames).toContain('pb_record_id');
    }
  });

  test('all collection rules deny public unrestricted access', () => {
    for (const collection of migrations.flatMap((m) => m.collections)) {
      expect(collection.listRule).toBeNull();
      expect(collection.viewRule).toBeNull();
      expect(collection.createRule).toBeNull();
      expect(collection.updateRule).toBeNull();
      expect(collection.deleteRule).toBeNull();
    }
  });
});
