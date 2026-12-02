import { describe, expect, test } from 'bun:test';
import { createPocketBasePersistenceAdapter } from './index';

describe('PocketBase adapter capabilities', () => {
  test('declares no transaction boundary', () => {
    const adapter = createPocketBasePersistenceAdapter();
    expect(adapter.capabilities.transactions).toBe('none');
  });
});
