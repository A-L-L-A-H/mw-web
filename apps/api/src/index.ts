import { Hono } from 'hono';

const app = new Hono();

app.get('/health', (c) => c.json({ status: 'ok', service: 'api' }));

export default {
  port: Number(process.env.PORT ?? 8787),
  fetch: app.fetch,
};
