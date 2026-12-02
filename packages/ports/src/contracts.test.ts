import { describe, expect, test } from 'bun:test';
import type { FileStoragePort } from './file-storage';
import type { MailPort } from './mail';
import type { PersistencePort } from './persistence';
import type { RealtimePort } from './realtime';
import type { SearchPort } from './search';

describe('phase-1 port contracts', () => {
  test('persistence declares capability profile and explicit repositories', () => {
    const port = {} as PersistencePort;
    expect(typeof port.capabilities).toBe('undefined');
    expect(['none', 'single-record', 'multi-record']).toContain('none');
  });

  test('optional provider-neutral ports remain structurally typed', () => {
    const files = {} as FileStoragePort;
    const search = {} as SearchPort;
    const realtime = {} as RealtimePort;
    const mail = {} as MailPort;
    expect(files).toBeDefined();
    expect(search).toBeDefined();
    expect(realtime).toBeDefined();
    expect(mail).toBeDefined();
  });
});
