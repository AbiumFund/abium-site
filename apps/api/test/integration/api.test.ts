import type { FastifyInstance } from 'fastify';
import { afterEach, describe, expect, it } from 'vitest';
import type { MemoryContactStore } from '../../src/storage/contact-store.js';
import { ADDRESS_A, createTestApp, validTransfer } from '../helpers.js';

let app: FastifyInstance;
let contactStore: MemoryContactStore;
let advance: (ms: number) => void;

async function setup(env?: Record<string, string>) {
  const created = await createTestApp(env ? { env } : {});
  app = created.app;
  contactStore = created.contactStore;
  advance = created.clock.advance;
}

afterEach(async () => {
  await app?.close();
});

const validContact = {
  name: 'Мария',
  email: 'maria@example.com',
  organization: 'ООО «Пример»',
  topic: 'pilot',
  message: 'Хотим обсудить пилотное внедрение.',
  consent: true,
  website: '',
};

describe('Сервисные эндпоинты', () => {
  it('GET /api/v1/health', async () => {
    await setup();
    const res = await app.inject({ method: 'GET', url: '/api/v1/health' });
    expect(res.statusCode).toBe(200);
    expect(res.json()).toMatchObject({ status: 'ok', apiVersion: 'v1', nodeClient: 'mock', nodeReachable: true });
    expect(res.headers['x-request-id']).toBeTruthy();
    expect(res.headers['x-api-version']).toBe('v1');
    expect(res.headers['x-content-type-options']).toBe('nosniff');
  });

  it('GET /openapi.json содержит все эндпоинты v1', async () => {
    await setup();
    const res = await app.inject({ method: 'GET', url: '/openapi.json' });
    expect(res.statusCode).toBe(200);
    const spec = res.json();
    expect(spec.openapi).toBe('3.1.0');
    expect(Object.keys(spec.paths)).toEqual(
      expect.arrayContaining([
        '/api/v1/health',
        '/api/v1/network/status',
        '/api/v1/blocks/latest',
        '/api/v1/blocks/{height}',
        '/api/v1/wallets/{address}',
        '/api/v1/transactions',
        '/api/v1/transactions/{hash}',
        '/api/v1/contact',
      ]),
    );
    expect(JSON.stringify(spec)).not.toContain('Default Response');
  });

  it('GET /docs отдаёт Swagger UI', async () => {
    await setup();
    const res = await app.inject({ method: 'GET', url: '/docs/' });
    expect(res.statusCode).toBe(200);
    expect(res.headers['content-type']).toContain('text/html');
  });

  it('неизвестный маршрут — 404 в едином формате', async () => {
    await setup();
    const res = await app.inject({ method: 'GET', url: '/api/v1/unknown' });
    expect(res.statusCode).toBe(404);
    expect(res.json().error).toMatchObject({ code: 'ROUTE_NOT_FOUND' });
    expect(res.json().error.message).toContain('не найден');
  });
});

describe('Сеть и блоки', () => {
  it('GET /api/v1/network/status', async () => {
    await setup();
    const res = await app.inject({ method: 'GET', url: '/api/v1/network/status' });
    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(body).toMatchObject({ mode: 'testnet', height: 1000, demo: true, source: 'mock' });
    expect(body.nodes.length).toBe(body.nodeCount);
  });

  it('GET /api/v1/blocks/latest и /blocks/{height}', async () => {
    await setup();
    const latest = await app.inject({ method: 'GET', url: '/api/v1/blocks/latest' });
    expect(latest.json().height).toBe(1000);
    const byHeight = await app.inject({ method: 'GET', url: '/api/v1/blocks/999' });
    expect(byHeight.statusCode).toBe(200);
    expect(latest.json().parentHash).toBe(byHeight.json().hash);
  });

  it('GET /api/v1/blocks/{height} — 404 для будущего блока', async () => {
    await setup();
    const res = await app.inject({ method: 'GET', url: '/api/v1/blocks/999999' });
    expect(res.statusCode).toBe(404);
    expect(res.json().error.code).toBe('BLOCK_NOT_FOUND');
  });

  it('GET /api/v1/blocks/{height} — 400 для некорректной высоты', async () => {
    await setup();
    const res = await app.inject({ method: 'GET', url: '/api/v1/blocks/-5' });
    expect(res.statusCode).toBe(400);
    expect(res.json().error.code).toBe('VALIDATION_ERROR');
    expect(res.json().error.details[0].message).toMatch(/отрицательной|целым/);
  });

  it('GET /api/v1/blocks — пагинация', async () => {
    await setup();
    const res = await app.inject({ method: 'GET', url: '/api/v1/blocks?limit=2&before=500' });
    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(body.items.map((b: { height: number }) => b.height)).toEqual([499, 498]);
    expect(body.pagination).toEqual({ limit: 2, nextCursor: 498 });
  });

  it('GET /api/v1/blocks — ограничение размера страницы', async () => {
    await setup();
    const res = await app.inject({ method: 'GET', url: '/api/v1/blocks?limit=500' });
    expect(res.statusCode).toBe(400);
    expect(res.json().error.details[0].message).toContain('50');
  });
});

describe('Кошельки и транзакции', () => {
  it('GET /api/v1/wallets/{address}', async () => {
    await setup();
    const res = await app.inject({ method: 'GET', url: `/api/v1/wallets/${ADDRESS_A}` });
    expect(res.statusCode).toBe(200);
    expect(res.json()).toMatchObject({ address: ADDRESS_A, unit: 'ABM', decimals: 8, mode: 'testnet', demo: true });
    expect(res.json().note).toContain('не имеют денежной ценности');
  });

  it('GET /api/v1/wallets/{address} — 400 для некорректного адреса', async () => {
    await setup();
    const res = await app.inject({ method: 'GET', url: '/api/v1/wallets/0x123' });
    expect(res.statusCode).toBe(400);
    expect(res.json().error.message).toContain('параметры пути');
  });

  it('POST /api/v1/transactions → GET /api/v1/transactions/{hash}', async () => {
    await setup();
    const submit = await app.inject({ method: 'POST', url: '/api/v1/transactions', payload: validTransfer() });
    expect(submit.statusCode).toBe(202);
    const { hash } = submit.json();

    const pending = await app.inject({ method: 'GET', url: `/api/v1/transactions/${hash}` });
    expect(pending.json()).toMatchObject({ status: 'pending', confirmations: 0, blockHeight: null });

    advance(5_000);
    const confirmed = await app.inject({ method: 'GET', url: `/api/v1/transactions/${hash}` });
    expect(confirmed.json()).toMatchObject({ status: 'confirmed', confirmations: 1, blockHeight: 1001 });
  });

  it('POST /api/v1/transactions — 422 при превышении лимита комиссии', async () => {
    await setup();
    const res = await app.inject({
      method: 'POST',
      url: '/api/v1/transactions',
      payload: validTransfer({ fee: '2000000', maxFee: undefined }),
    });
    expect(res.statusCode).toBe(422);
    expect(res.json().error.code).toBe('FEE_LIMIT_EXCEEDED');
  });

  it('POST /api/v1/transactions — 400 с подробностями по полям', async () => {
    await setup();
    const res = await app.inject({
      method: 'POST',
      url: '/api/v1/transactions',
      payload: validTransfer({ to: 'abm1bad', signature: '00' }),
    });
    expect(res.statusCode).toBe(400);
    const paths = res.json().error.details.map((d: { path: string }) => d.path);
    expect(paths).toEqual(expect.arrayContaining(['to', 'signature']));
  });

  it('POST /api/v1/transactions — некорректный JSON', async () => {
    await setup();
    const res = await app.inject({
      method: 'POST',
      url: '/api/v1/transactions',
      headers: { 'content-type': 'application/json' },
      payload: '{not json',
    });
    expect(res.statusCode).toBe(400);
    expect(res.json().error.message).toContain('JSON');
  });

  it('GET /api/v1/transactions/{hash} — 404 для неизвестного хэша', async () => {
    await setup();
    const res = await app.inject({ method: 'GET', url: `/api/v1/transactions/${'f'.repeat(64)}` });
    expect(res.statusCode).toBe(404);
    expect(res.json().error.code).toBe('TX_NOT_FOUND');
  });
});

describe('Обратная связь', () => {
  it('POST /api/v1/contact сохраняет заявку', async () => {
    await setup();
    const res = await app.inject({ method: 'POST', url: '/api/v1/contact', payload: validContact });
    expect(res.statusCode).toBe(201);
    expect(res.json().message).toContain('Спасибо');
    expect(contactStore.records).toHaveLength(1);
    expect(contactStore.records[0]).toMatchObject({ email: 'maria@example.com', topic: 'pilot' });
  });

  it('POST /api/v1/contact — honeypot не сохраняет заявку', async () => {
    await setup();
    const res = await app.inject({
      method: 'POST',
      url: '/api/v1/contact',
      payload: { ...validContact, website: 'http://spam.example' },
    });
    expect(res.statusCode).toBe(201);
    expect(contactStore.records).toHaveLength(0);
  });

  it('POST /api/v1/contact — требует согласие и корректный email', async () => {
    await setup();
    const res = await app.inject({
      method: 'POST',
      url: '/api/v1/contact',
      payload: { ...validContact, email: 'not-an-email', consent: false },
    });
    expect(res.statusCode).toBe(400);
    const messages = res.json().error.details.map((d: { message: string }) => d.message).join(' ');
    expect(messages).toContain('электронной почты');
    expect(messages).toContain('согласие');
  });

  it('POST /api/v1/contact — строгий лимит запросов', async () => {
    await setup();
    const statuses: number[] = [];
    for (let i = 0; i < 4; i += 1) {
      const res = await app.inject({ method: 'POST', url: '/api/v1/contact', payload: validContact });
      statuses.push(res.statusCode);
    }
    expect(statuses.slice(0, 3)).toEqual([201, 201, 201]);
    expect(statuses[3]).toBe(429);
  });

  it('429 в едином формате ошибок', async () => {
    await setup({ CONTACT_RATE_LIMIT_MAX: '1' });
    await app.inject({ method: 'POST', url: '/api/v1/contact', payload: validContact });
    const res = await app.inject({ method: 'POST', url: '/api/v1/contact', payload: validContact });
    expect(res.statusCode).toBe(429);
    expect(res.json().error.code).toBe('RATE_LIMITED');
    expect(res.json().error.message).toContain('Слишком много запросов');
  });
});

describe('CORS', () => {
  it('разрешает источник из белого списка', async () => {
    await setup();
    const res = await app.inject({
      method: 'OPTIONS',
      url: '/api/v1/network/status',
      headers: { origin: 'http://localhost:3000', 'access-control-request-method': 'GET' },
    });
    expect(res.headers['access-control-allow-origin']).toBe('http://localhost:3000');
  });

  it('не разрешает посторонний источник', async () => {
    await setup();
    const res = await app.inject({
      method: 'GET',
      url: '/api/v1/network/status',
      headers: { origin: 'https://evil.example' },
    });
    expect(res.headers['access-control-allow-origin']).toBeUndefined();
  });
});
