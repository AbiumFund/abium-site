import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { MockNodeClient } from '../../src/adapters/mock-node-client.js';
import { ConfigError, loadConfig } from '../../src/config.js';
import { formatAbm } from '../../src/schemas/common.js';
import { SubmitTransactionBody } from '../../src/schemas/domain.js';
import { ChainService } from '../../src/services/chain-service.js';
import { TransactionService } from '../../src/services/transaction-service.js';
import { JsonlContactStore } from '../../src/storage/contact-store.js';
import { createClock, validTransfer } from '../helpers.js';

describe('formatAbm', () => {
  it('форматирует базовые единицы с 8 знаками', () => {
    expect(formatAbm(0n)).toBe('0.00000000');
    expect(formatAbm(150_000_000n)).toBe('1.50000000');
    expect(formatAbm(1n)).toBe('0.00000001');
    expect(formatAbm(-250_000_000n)).toBe('-2.50000000');
  });
});

describe('SubmitTransactionBody', () => {
  it('принимает корректную транзакцию и нормализует регистр адреса', () => {
    const parsed = SubmitTransactionBody.parse(
      validTransfer({ from: 'ABM1F3A9C2D4E5B6A7980123456789ABCDEF01234567' }),
    );
    expect(parsed.from).toBe('abm1f3a9c2d4e5b6a7980123456789abcdef01234567');
  });

  it.each([
    ['from', 'abm1xyz', 'Адрес должен начинаться'],
    ['amount', '1.5', 'базовых единицах'],
    ['amount', '0', 'больше нуля'],
    ['signature', 'abcd', 'Подпись Ed25519'],
    ['publicKey', 'zz', 'Публичный ключ'],
  ])('отклоняет некорректное поле %s', (field, value, message) => {
    const result = SubmitTransactionBody.safeParse(validTransfer({ [field]: value }));
    expect(result.success).toBe(false);
    expect(result.error?.issues.map((i) => i.message).join(' ')).toContain(message);
  });

  it('отклоняет перевод самому себе', () => {
    const tx = validTransfer();
    const result = SubmitTransactionBody.safeParse({ ...tx, to: tx.from });
    expect(result.success).toBe(false);
  });
});

describe('TransactionService', () => {
  const node = () => new MockNodeClient({ now: createClock().now });

  it('отклоняет комиссию выше ограничения кошелька', async () => {
    const service = new TransactionService(node(), 1_000_000n);
    const input = SubmitTransactionBody.parse(validTransfer({ fee: '60000', maxFee: '50000' }));
    await expect(service.submit(input)).rejects.toMatchObject({ code: 'FEE_LIMIT_EXCEEDED' });
  });

  it('отклоняет комиссию выше предельной комиссии сети', async () => {
    const service = new TransactionService(node(), 5_000n);
    const input = SubmitTransactionBody.parse(validTransfer({ fee: '10000', maxFee: undefined }));
    await expect(service.submit(input)).rejects.toMatchObject({
      code: 'FEE_LIMIT_EXCEEDED',
      statusCode: 422,
    });
  });

  it('принимает корректную транзакцию', async () => {
    const service = new TransactionService(node(), 1_000_000n);
    const result = await service.submit(SubmitTransactionBody.parse(validTransfer()));
    expect(result.status).toBe('pending');
    expect(result.hash).toMatch(/^[0-9a-f]{64}$/);
    expect(result.demo).toBe(true);
  });
});

describe('ChainService', () => {
  it('отдаёт страницы блоков с курсором', async () => {
    const service = new ChainService(new MockNodeClient({ now: createClock().now }));
    const first = await service.listBlocks(3);
    expect(first.items.map((b) => b.height)).toEqual([1000, 999, 998]);
    expect(first.pagination.nextCursor).toBe(998);
    const second = await service.listBlocks(3, first.pagination.nextCursor ?? undefined);
    expect(second.items.map((b) => b.height)).toEqual([997, 996, 995]);
  });

  it('помечает статус сети как демо-данные', async () => {
    const service = new ChainService(new MockNodeClient({ now: createClock().now }));
    const status = await service.getNetworkStatus();
    expect(status.demo).toBe(true);
    expect(status.source).toBe('mock');
    expect(status.nodesOnline).toBeLessThanOrEqual(status.nodeCount);
  });
});

describe('JsonlContactStore', () => {
  it('сохраняет и читает заявки', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'abium-contact-'));
    try {
      const store = new JsonlContactStore(dir);
      await Promise.all([
        store.save({ name: 'А', email: 'a@example.com', organization: null, topic: 'pilot', message: 'Первое сообщение' }),
        store.save({ name: 'Б', email: 'b@example.com', organization: 'Орг', topic: 'other', message: 'Второе сообщение' }),
      ]);
      const records = await store.list();
      expect(records).toHaveLength(2);
      expect(records.map((r) => r.email).sort()).toEqual(['a@example.com', 'b@example.com']);
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  });
});

describe('loadConfig', () => {
  it('использует значения по умолчанию', () => {
    const config = loadConfig({});
    expect(config.port).toBe(4000);
    expect(config.nodeClient).toBe('mock');
    expect(config.corsOrigins).toEqual(['http://localhost:3000']);
  });

  it('требует NODE_RPC_URL для NODE_CLIENT=http', () => {
    expect(() => loadConfig({ NODE_CLIENT: 'http' })).toThrow(ConfigError);
  });

  it('сообщает о некорректных значениях на русском', () => {
    expect(() => loadConfig({ PORT: 'abc' })).toThrow(/Некорректная конфигурация/);
  });
});
