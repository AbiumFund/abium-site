import { describe, expect, it } from 'vitest';
import { HttpNodeClient } from '../../src/adapters/http-node-client.js';

const HASH = 'a'.repeat(64);

function stubFetch(routes: Record<string, { status?: number; body?: unknown } | Error>) {
  const calls: { url: string; init?: RequestInit }[] = [];
  const fetchImpl = (async (input: string | URL | Request, init?: RequestInit) => {
    const url = String(input);
    calls.push({ url, ...(init ? { init } : {}) });
    const key = `${init?.method ?? 'GET'} ${new URL(url).pathname}`;
    const route = routes[key];
    if (!route) return new Response('{}', { status: 404 });
    if (route instanceof Error) throw route;
    return new Response(JSON.stringify(route.body ?? {}), { status: route.status ?? 200 });
  }) as typeof fetch;
  return { fetchImpl, calls };
}

const block = {
  height: 42,
  hash: HASH,
  parentHash: 'b'.repeat(64),
  timestamp: '2026-12-01T10:00:00Z',
  proposer: 'node-1',
  transactions: [],
};

describe('HttpNodeClient', () => {
  it('преобразует ответ ноды во внутренний формат', async () => {
    const { fetchImpl, calls } = stubFetch({ 'GET /v1/blocks/42': { body: block } });
    const client = new HttpNodeClient({ baseUrl: 'http://node.local/', timeoutMs: 1000, fetchImpl });
    const result = await client.getBlock(42);
    expect(result?.timestamp).toBeInstanceOf(Date);
    expect(result?.height).toBe(42);
    expect(calls[0]?.url).toBe('http://node.local/v1/blocks/42');
  });

  it('возвращает null для неизвестного блока', async () => {
    const { fetchImpl } = stubFetch({});
    const client = new HttpNodeClient({ baseUrl: 'http://node.local', timeoutMs: 1000, fetchImpl });
    expect(await client.getBlock(7)).toBeNull();
  });

  it('сообщает о недоступности ноды при сетевой ошибке', async () => {
    const { fetchImpl } = stubFetch({ 'GET /v1/status': new TypeError('fetch failed') });
    const client = new HttpNodeClient({ baseUrl: 'http://node.local', timeoutMs: 1000, fetchImpl });
    await expect(client.getChainStatus()).rejects.toMatchObject({
      code: 'NODE_UNAVAILABLE',
      statusCode: 503,
    });
    expect(await client.ping()).toBe(false);
  });

  it('отклоняет ответ ноды неожиданного формата', async () => {
    const { fetchImpl } = stubFetch({ 'GET /v1/blocks/latest': { body: { height: 'x' } } });
    const client = new HttpNodeClient({ baseUrl: 'http://node.local', timeoutMs: 1000, fetchImpl });
    await expect(client.getLatestBlock()).rejects.toMatchObject({ code: 'NODE_UNAVAILABLE' });
  });

  it('передаёт суммы строками при отправке транзакции', async () => {
    const { fetchImpl, calls } = stubFetch({
      'POST /v1/transactions': { status: 202, body: { hash: HASH, acceptedAt: '2026-12-01T10:00:00Z' } },
    });
    const client = new HttpNodeClient({ baseUrl: 'http://node.local', timeoutMs: 1000, fetchImpl });
    const receipt = await client.submitTransfer({
      from: 'abm1' + '1'.repeat(40),
      to: 'abm1' + '2'.repeat(40),
      amount: 5n,
      fee: 1n,
      changeAddress: 'abm1' + '1'.repeat(40),
      nonce: 0,
      publicKey: 'c'.repeat(64),
      signature: 'd'.repeat(128),
    });
    expect(receipt.hash).toBe(HASH);
    expect(JSON.parse(String(calls[0]?.init?.body))).toMatchObject({ amount: '5', fee: '1' });
  });

  it('пробрасывает конфликт от ноды как TX_ALREADY_EXISTS', async () => {
    const { fetchImpl } = stubFetch({
      'POST /v1/transactions': { status: 409, body: { message: 'duplicate' } },
    });
    const client = new HttpNodeClient({ baseUrl: 'http://node.local', timeoutMs: 1000, fetchImpl });
    await expect(
      client.submitTransfer({
        from: 'abm1' + '1'.repeat(40),
        to: 'abm1' + '2'.repeat(40),
        amount: 5n,
        fee: 1n,
        changeAddress: 'abm1' + '1'.repeat(40),
        nonce: 0,
        publicKey: 'c'.repeat(64),
        signature: 'd'.repeat(128),
      }),
    ).rejects.toMatchObject({ code: 'TX_ALREADY_EXISTS', statusCode: 409 });
  });
});
