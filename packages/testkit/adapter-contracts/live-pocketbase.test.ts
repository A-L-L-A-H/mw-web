import { describe, expect, test } from 'bun:test';
import { createPocketBaseGateway } from '../../adapters/persistence-pocketbase/src/pocketbase-gateway';

const ENDPOINT = process.env.POCKETBASE_URL ?? 'http://127.0.0.1:8090';
const TOKEN = process.env.POCKETBASE_TOKEN ?? '';

const hasLiveConfig = Boolean(ENDPOINT && TOKEN);

describe.skipIf(!hasLiveConfig)('live PocketBase gateway contract', () => {
  test('performs full CRUD against a real collection', async () => {
    const gateway = await createPocketBaseGateway({
      endpoint: ENDPOINT,
      token: TOKEN,
      provider: 'pocketbase-live-test',
    });

    expect(await gateway.health()).toEqual({ status: 'ok', provider: 'pocketbase-live-test' });

    const publicId = `TEST-LIVE-${Date.now()}`;
    const created = await gateway.create('concepts', {
      public_id: publicId,
      slug: `test-live-${Date.now()}`,
      locale: 'en',
      status: 'draft',
      labels: { en: 'test' },
    });
    expect(created.public_id).toBe(publicId);
    expect(created.id).toBeTruthy();

    const byPublicId = await gateway.findByPublicId('concepts', publicId);
    expect(byPublicId?.id).toBe(created.id);

    const byProviderId = await gateway.findByProviderId('concepts', created.id);
    expect(byProviderId?.public_id).toBe(publicId);

    const page = await gateway.list('concepts', { limit: 10 });
    expect(page.items.length).toBeGreaterThan(0);
    expect(page.items.some((item) => item.public_id === publicId)).toBe(true);
  });

  test('findByProviderId returns null for missing record', async () => {
    const gateway = await createPocketBaseGateway({
      endpoint: ENDPOINT,
      token: TOKEN,
      provider: 'pocketbase-live-test',
    });
    const result = await gateway.findByProviderId('concepts', 'nonexistent-id-12345');
    expect(result).toBeNull();
  });
});
