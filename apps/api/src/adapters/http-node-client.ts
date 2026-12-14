import { z } from 'zod';
import { AppError, ErrorCode, errors } from '../errors.js';
import type {
  AccountState,
  ChainBlock,
  ChainStatus,
  ChainTransaction,
  NodeClient,
  SignedTransfer,
  TransferReceipt,
} from './node-client.js';

/**
 * Адаптер для реальной ноды Abium по HTTP/JSON.
 *
 * Допущение (TODO: сверить с RPC ноды, когда он будет зафиксирован):
 *   GET  {NODE_RPC_URL}/v1/status
 *   GET  {NODE_RPC_URL}/v1/blocks/latest
 *   GET  {NODE_RPC_URL}/v1/blocks/{height}
 *   GET  {NODE_RPC_URL}/v1/accounts/{address}
 *   POST {NODE_RPC_URL}/v1/transactions
 *   GET  {NODE_RPC_URL}/v1/transactions/{hash}
 *
 * Ответы ноды проверяются zod-схемами ниже: если формат изменится,
 * достаточно поправить схемы и маппинг в этом файле — сайт и сервисы не меняются.
 */

const hex64 = z.string().regex(/^[0-9a-f]{64}$/);
const isoDate = z.iso.datetime({ offset: true }).transform((value) => new Date(value));
const bigintString = z
  .string()
  .regex(/^\d+$/)
  .transform((value) => BigInt(value));

const wireNode = z.object({
  id: z.string(),
  role: z.enum(['validator', 'observer']),
  status: z.enum(['online', 'syncing', 'offline']),
  height: z.number().int().min(0),
  version: z.string(),
});

const wireStatus = z.object({
  mode: z.enum(['testnet', 'mainnet']),
  height: z.number().int().min(0),
  latestBlockHash: hex64,
  latestBlockTime: isoDate,
  protocolVersion: z.string(),
  averageBlockTimeMs: z.number().int().min(0),
  nodes: z.array(wireNode),
});

const wireBlock = z.object({
  height: z.number().int().min(0),
  hash: hex64,
  parentHash: hex64,
  timestamp: isoDate,
  proposer: z.string(),
  transactions: z.array(hex64),
});

const wireAccount = z.object({
  address: z.string(),
  balance: bigintString,
  pendingOutgoing: bigintString.default(0n),
});

const wireReceipt = z.object({ hash: hex64, acceptedAt: isoDate });

const wireTransaction = z.object({
  hash: hex64,
  status: z.enum(['pending', 'confirmed', 'rejected']),
  from: z.string(),
  to: z.string(),
  amount: bigintString,
  fee: bigintString,
  blockHeight: z.number().int().nullable(),
  timestamp: isoDate,
});

const wireError = z.object({ code: z.string().optional(), message: z.string().optional() });

export interface HttpNodeClientOptions {
  baseUrl: string;
  timeoutMs: number;
  fetchImpl?: typeof fetch;
}

export class HttpNodeClient implements NodeClient {
  readonly kind = 'http' as const;
  readonly isDemo = false;

  private readonly baseUrl: string;
  private readonly timeoutMs: number;
  private readonly fetchImpl: typeof fetch;

  constructor(options: HttpNodeClientOptions) {
    this.baseUrl = options.baseUrl.replace(/\/$/, '');
    this.timeoutMs = options.timeoutMs;
    this.fetchImpl = options.fetchImpl ?? fetch;
  }

  async getChainStatus(): Promise<ChainStatus> {
    return this.parse(wireStatus, await this.request('GET', '/v1/status'));
  }

  async getLatestBlock(): Promise<ChainBlock> {
    return this.parse(wireBlock, await this.request('GET', '/v1/blocks/latest'));
  }

  async getBlock(height: number): Promise<ChainBlock | null> {
    const data = await this.request('GET', `/v1/blocks/${height}`, undefined, true);
    return data === null ? null : this.parse(wireBlock, data);
  }

  async getAccount(address: string): Promise<AccountState> {
    return this.parse(wireAccount, await this.request('GET', `/v1/accounts/${address}`));
  }

  async submitTransfer(transfer: SignedTransfer): Promise<TransferReceipt> {
    const payload = {
      ...transfer,
      amount: transfer.amount.toString(),
      fee: transfer.fee.toString(),
    };
    return this.parse(wireReceipt, await this.request('POST', '/v1/transactions', payload));
  }

  async getTransaction(hash: string): Promise<ChainTransaction | null> {
    const data = await this.request('GET', `/v1/transactions/${hash}`, undefined, true);
    return data === null ? null : this.parse(wireTransaction, data);
  }

  async ping(): Promise<boolean> {
    try {
      await this.request('GET', '/v1/status');
      return true;
    } catch {
      return false;
    }
  }

  private async request(
    method: 'GET' | 'POST',
    path: string,
    body?: unknown,
    allowNotFound = false,
  ): Promise<unknown> {
    let response: Response;
    try {
      response = await this.fetchImpl(`${this.baseUrl}${path}`, {
        method,
        headers: {
          accept: 'application/json',
          ...(body === undefined ? {} : { 'content-type': 'application/json' }),
        },
        body: body === undefined ? null : JSON.stringify(body),
        signal: AbortSignal.timeout(this.timeoutMs),
      });
    } catch (error) {
      const reason =
        error instanceof Error && error.name === 'TimeoutError'
          ? `превышено время ожидания (${this.timeoutMs} мс)`
          : 'нет соединения';
      throw errors.nodeUnavailable(reason);
    }

    if (response.status === 404 && allowNotFound) return null;

    const text = await response.text();
    let json: unknown = null;
    if (text) {
      try {
        json = JSON.parse(text);
      } catch {
        throw errors.nodeUnavailable('нода вернула некорректный ответ');
      }
    }

    if (!response.ok) {
      const nodeError = wireError.safeParse(json);
      const message = nodeError.success ? nodeError.data.message : undefined;
      if (response.status === 409) {
        throw new AppError(409, ErrorCode.TX_ALREADY_EXISTS, message ?? 'Транзакция уже была отправлена.');
      }
      if (response.status === 422 || response.status === 400) {
        throw new AppError(422, ErrorCode.VALIDATION_ERROR, message ?? 'Нода отклонила транзакцию.');
      }
      throw errors.nodeUnavailable(`код ответа ${response.status}`);
    }

    return json;
  }

  private parse<T extends z.ZodType>(schema: T, data: unknown): z.output<T> {
    const result = schema.safeParse(data);
    if (!result.success) throw errors.nodeUnavailable('формат ответа ноды не распознан');
    return result.data;
  }
}
