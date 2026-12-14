import { describe, expect, it } from 'vitest';
import { MockNodeClient } from '../../src/adapters/mock-node-client.js';
import { AppError } from '../../src/errors.js';
import { ADDRESS_A, ADDRESS_B, PUBLIC_KEY, SIGNATURE, createClock } from '../helpers.js';

function transfer(overrides: Partial<Parameters<MockNodeClient['submitTransfer']>[0]> = {}) {
  return {
    from: ADDRESS_A,
    to: ADDRESS_B,
    amount: 100_000_000n,
    fee: 10_000n,
    changeAddress: ADDRESS_A,
    nonce: 1,
    publicKey: PUBLIC_KEY,
    signature: SIGNATURE,
    ...overrides,
  };
}

describe('MockNodeClient', () => {
  it('вычисляет высоту из времени и интервала блоков', async () => {
    const clock = createClock();
    const node = new MockNodeClient({ now: clock.now });
    expect(node.currentHeight()).toBe(1000);
    clock.advance(5_000);
    expect(node.currentHeight()).toBe(1001);
  });

  it('генерирует детерминированные блоки со связанными хэшами', async () => {
    const node = new MockNodeClient({ now: createClock().now });
    const block = await node.getBlock(500);
    const again = await node.getBlock(500);
    const parent = await node.getBlock(499);
    expect(block).toEqual(again);
    expect(block?.hash).toMatch(/^[0-9a-f]{64}$/);
    expect(block?.parentHash).toBe(parent?.hash);
  });

  it('не возвращает блоки из будущего', async () => {
    const node = new MockNodeClient({ now: createClock().now });
    expect(await node.getBlock(1001)).toBeNull();
  });

  it('возвращает статус сети с узлами в режиме testnet', async () => {
    const node = new MockNodeClient({ now: createClock().now });
    const status = await node.getChainStatus();
    expect(status.mode).toBe('testnet');
    expect(status.height).toBe(1000);
    expect(status.nodes.length).toBeGreaterThan(0);
  });

  it('подтверждает отправленную транзакцию в следующем блоке и пересчитывает балансы', async () => {
    const clock = createClock();
    const node = new MockNodeClient({ now: clock.now });
    const before = await node.getAccount(ADDRESS_A);
    const receiverBefore = await node.getAccount(ADDRESS_B);

    const receipt = await node.submitTransfer(transfer());
    const pending = await node.getTransaction(receipt.hash);
    expect(pending?.status).toBe('pending');
    expect((await node.getAccount(ADDRESS_A)).pendingOutgoing).toBe(100_010_000n);

    clock.advance(5_000);
    const confirmed = await node.getTransaction(receipt.hash);
    expect(confirmed?.status).toBe('confirmed');
    expect(confirmed?.blockHeight).toBe(1001);

    const after = await node.getAccount(ADDRESS_A);
    expect(after.balance).toBe(before.balance - 100_010_000n);
    expect(after.pendingOutgoing).toBe(0n);
    expect((await node.getAccount(ADDRESS_B)).balance).toBe(receiverBefore.balance + 100_000_000n);

    const block = await node.getBlock(1001);
    expect(block?.transactions).toContain(receipt.hash);
  });

  it('отклоняет повторную отправку той же транзакции', async () => {
    const node = new MockNodeClient({ now: createClock().now });
    await node.submitTransfer(transfer());
    await expect(node.submitTransfer(transfer())).rejects.toMatchObject({
      code: 'TX_ALREADY_EXISTS',
      statusCode: 409,
    });
  });

  it('отклоняет перевод сверх баланса', async () => {
    const node = new MockNodeClient({ now: createClock().now });
    const error = await node
      .submitTransfer(transfer({ amount: 10n ** 20n }))
      .catch((e: unknown) => e);
    expect(error).toBeInstanceOf(AppError);
    expect((error as AppError).code).toBe('INSUFFICIENT_FUNDS');
  });

  it('находит транзакции из сгенерированных блоков', async () => {
    const node = new MockNodeClient({ now: createClock().now });
    let txHash: string | undefined;
    for (let h = 1000; h > 990 && !txHash; h -= 1) {
      txHash = (await node.getBlock(h))?.transactions[0];
    }
    expect(txHash).toBeDefined();
    const tx = await node.getTransaction(txHash!);
    expect(tx?.status).toBe('confirmed');
    expect(tx?.from).toMatch(/^abm1[0-9a-f]{40}$/);
  });
});
