import { errors } from '../errors.js';
import { blake3Hex, seededUint32 } from '../lib/hash.js';
import type {
  AccountState,
  ChainBlock,
  ChainStatus,
  ChainTransaction,
  NodeClient,
  NodeSnapshot,
  SignedTransfer,
  TransferReceipt,
} from './node-client.js';

/**
 * Демо-адаптер ноды.
 *
 * Генерирует детерминированные, правдоподобные данные без реальной сети:
 * высота растёт со временем, блоки и балансы вычисляются из BLAKE3-хэшей,
 * отправленные транзакции «подтверждаются» в следующем блоке.
 *
 * ВАЖНО: все значения — демонстрационные (поле `demo: true` в ответах API).
 * Они не описывают реальное состояние закрытого testnet.
 */

export interface MockNodeClientOptions {
  /** Источник текущего времени (для тестов). */
  now?: () => number;
  /** Время «генезис-блока» демо-сети. */
  genesisTime?: number;
  /** Интервал между демо-блоками, мс. */
  blockIntervalMs?: number;
}

/** TODO: демо-параметры. Заменить реальными после подключения ноды (NODE_CLIENT=http). */
const DEMO_GENESIS_TIME = Date.UTC(2026, 10, 2);
const DEMO_BLOCK_INTERVAL_MS = 5_000;
const DEMO_PROTOCOL_VERSION = '0.1.0-demo';
const DEMO_NODE_VERSION = '0.1.0-demo';
const DEMO_VALIDATORS = ['node-1', 'node-2', 'node-3'] as const;
const DEMO_OBSERVER = 'node-4';

const BASE_UNITS_PER_ABM = 100_000_000n;
const MAX_TRACKED_TRANSACTIONS = 10_000;

interface SubmittedTransfer {
  transfer: SignedTransfer;
  hash: string;
  acceptedAt: number;
  includedHeight: number;
}

export class MockNodeClient implements NodeClient {
  readonly kind = 'mock' as const;
  readonly isDemo = true;

  private readonly now: () => number;
  private readonly genesisTime: number;
  private readonly interval: number;
  private readonly submitted = new Map<string, SubmittedTransfer>();
  private readonly blockTxIndex = new Map<string, number>();

  constructor(options: MockNodeClientOptions = {}) {
    this.now = options.now ?? Date.now;
    this.genesisTime = options.genesisTime ?? DEMO_GENESIS_TIME;
    this.interval = options.blockIntervalMs ?? DEMO_BLOCK_INTERVAL_MS;
  }

  currentHeight(): number {
    return Math.max(0, Math.floor((this.now() - this.genesisTime) / this.interval));
  }

  async getChainStatus(): Promise<ChainStatus> {
    const height = this.currentHeight();
    return {
      mode: 'testnet',
      height,
      latestBlockHash: this.blockHash(height),
      latestBlockTime: new Date(this.blockTime(height)),
      protocolVersion: DEMO_PROTOCOL_VERSION,
      averageBlockTimeMs: this.interval,
      nodes: this.nodes(height),
    };
  }

  async getLatestBlock(): Promise<ChainBlock> {
    return this.buildBlock(this.currentHeight());
  }

  async getBlock(height: number): Promise<ChainBlock | null> {
    if (height > this.currentHeight()) return null;
    return this.buildBlock(height);
  }

  async getAccount(address: string): Promise<AccountState> {
    const height = this.currentHeight();
    let balance = this.initialBalance(address);
    let pendingOutgoing = 0n;

    for (const item of this.submitted.values()) {
      const { transfer } = item;
      const confirmed = item.includedHeight <= height;
      if (transfer.from === address) {
        if (confirmed) balance -= transfer.amount + transfer.fee;
        else pendingOutgoing += transfer.amount + transfer.fee;
      }
      if (transfer.to === address && confirmed) balance += transfer.amount;
    }

    return { address, balance: balance < 0n ? 0n : balance, pendingOutgoing };
  }

  async submitTransfer(transfer: SignedTransfer): Promise<TransferReceipt> {
    const hash = blake3Hex(
      [
        'abium-demo/transfer',
        transfer.from,
        transfer.to,
        transfer.amount.toString(),
        transfer.fee.toString(),
        transfer.changeAddress,
        transfer.nonce.toString(),
        transfer.publicKey,
        transfer.signature,
        transfer.memo ?? '',
      ].join('|'),
    );

    if (this.submitted.has(hash)) throw errors.txAlreadyExists(hash);

    const account = await this.getAccount(transfer.from);
    if (transfer.amount + transfer.fee > account.balance - account.pendingOutgoing) {
      throw errors.insufficientFunds();
    }

    const acceptedAt = this.now();
    this.remember(this.submitted, hash, {
      transfer,
      hash,
      acceptedAt,
      includedHeight: this.currentHeight() + 1,
    });
    return { hash, acceptedAt: new Date(acceptedAt) };
  }

  async getTransaction(hash: string): Promise<ChainTransaction | null> {
    const height = this.currentHeight();
    const own = this.submitted.get(hash);
    if (own) {
      const confirmed = own.includedHeight <= height;
      return {
        hash,
        status: confirmed ? 'confirmed' : 'pending',
        from: own.transfer.from,
        to: own.transfer.to,
        amount: own.transfer.amount,
        fee: own.transfer.fee,
        blockHeight: confirmed ? own.includedHeight : null,
        timestamp: new Date(confirmed ? this.blockTime(own.includedHeight) : own.acceptedAt),
      };
    }

    const blockHeight = this.blockTxIndex.get(hash);
    if (blockHeight === undefined) return null;
    return {
      hash,
      status: 'confirmed',
      from: this.demoAddress(`from/${hash}`),
      to: this.demoAddress(`to/${hash}`),
      amount: BigInt(seededUint32(`amount/${hash}`) % 5_000) * 1_000_000n,
      fee: BigInt(1_000 + (seededUint32(`fee/${hash}`) % 9_000)),
      blockHeight,
      timestamp: new Date(this.blockTime(blockHeight)),
    };
  }

  async ping(): Promise<boolean> {
    return true;
  }

  /* ───────────── Внутренние генераторы ───────────── */

  private blockTime(height: number): number {
    return this.genesisTime + height * this.interval;
  }

  private blockHash(height: number): string {
    return blake3Hex(`abium-demo/block/${height}`);
  }

  private buildBlock(height: number): ChainBlock {
    const txCount = seededUint32(`abium-demo/tx-count/${height}`) % 9;
    const transactions: string[] = [];
    for (let i = 0; i < txCount; i += 1) {
      const txHash = blake3Hex(`abium-demo/tx/${height}/${i}`);
      transactions.push(txHash);
      this.remember(this.blockTxIndex, txHash, height);
    }
    for (const item of this.submitted.values()) {
      if (item.includedHeight === height) transactions.push(item.hash);
    }
    return {
      height,
      hash: this.blockHash(height),
      parentHash: height === 0 ? '0'.repeat(64) : this.blockHash(height - 1),
      timestamp: new Date(this.blockTime(height)),
      proposer: DEMO_VALIDATORS[height % DEMO_VALIDATORS.length] ?? 'node-1',
      transactions,
    };
  }

  private nodes(height: number): NodeSnapshot[] {
    // Наблюдатель периодически «догоняет» сеть, чтобы статус выглядел живым.
    const minute = Math.floor(this.now() / 60_000);
    const observerSyncing = seededUint32(`abium-demo/sync/${minute}`) % 4 === 0;
    return [
      ...DEMO_VALIDATORS.map<NodeSnapshot>((id) => ({
        id,
        role: 'validator',
        status: 'online',
        height,
        version: DEMO_NODE_VERSION,
      })),
      {
        id: DEMO_OBSERVER,
        role: 'observer',
        status: observerSyncing ? 'syncing' : 'online',
        height: observerSyncing ? Math.max(0, height - 3) : height,
        version: DEMO_NODE_VERSION,
      },
    ];
  }

  private initialBalance(address: string): bigint {
    const whole = BigInt(seededUint32(`abium-demo/balance/${address}`) % 10_000);
    const fraction = BigInt(seededUint32(`abium-demo/balance-fraction/${address}`)) % BASE_UNITS_PER_ABM;
    return whole * BASE_UNITS_PER_ABM + fraction;
  }

  private demoAddress(seed: string): string {
    return `abm1${blake3Hex(`abium-demo/address/${seed}`).slice(0, 40)}`;
  }

  private remember<V>(map: Map<string, V>, key: string, value: V): void {
    map.set(key, value);
    if (map.size > MAX_TRACKED_TRANSACTIONS) {
      const oldest = map.keys().next().value;
      if (oldest !== undefined) map.delete(oldest);
    }
  }
}
