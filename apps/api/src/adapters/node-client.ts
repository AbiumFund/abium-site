/**
 * Контракт между API-шлюзом и нодой Abium.
 *
 * Сервисы работают только с этим интерфейсом, поэтому переход с демо-данных
 * на реальный testnet сводится к смене переменной окружения `NODE_CLIENT`.
 */

export type NodeStatus = 'online' | 'syncing' | 'offline';

export interface NodeSnapshot {
  id: string;
  role: 'validator' | 'observer';
  status: NodeStatus;
  height: number;
  version: string;
}

export interface ChainStatus {
  mode: 'testnet' | 'mainnet';
  height: number;
  latestBlockHash: string;
  latestBlockTime: Date;
  protocolVersion: string;
  averageBlockTimeMs: number;
  nodes: NodeSnapshot[];
}

export interface ChainBlock {
  height: number;
  hash: string;
  parentHash: string;
  timestamp: Date;
  proposer: string;
  transactions: string[];
}

export interface AccountState {
  address: string;
  /** Подтверждённый баланс в базовых единицах. */
  balance: bigint;
  /** Неподтверждённые исходящие переводы вместе с комиссией. */
  pendingOutgoing: bigint;
}

export interface SignedTransfer {
  from: string;
  to: string;
  amount: bigint;
  fee: bigint;
  changeAddress: string;
  nonce: number;
  publicKey: string;
  signature: string;
  memo?: string | undefined;
}

export interface TransferReceipt {
  hash: string;
  acceptedAt: Date;
}

export interface ChainTransaction {
  hash: string;
  status: 'pending' | 'confirmed' | 'rejected';
  from: string;
  to: string;
  amount: bigint;
  fee: bigint;
  blockHeight: number | null;
  timestamp: Date;
}

export interface NodeClient {
  /** Название реализации для логов и `/health`. */
  readonly kind: 'mock' | 'http';
  /** `true`, если клиент отдаёт демо-данные. */
  readonly isDemo: boolean;

  getChainStatus(): Promise<ChainStatus>;
  getLatestBlock(): Promise<ChainBlock>;
  /** Возвращает `null`, если блока с такой высотой нет. */
  getBlock(height: number): Promise<ChainBlock | null>;
  getAccount(address: string): Promise<AccountState>;
  /** Отправляет подписанную транзакцию. Бросает `AppError` при отказе. */
  submitTransfer(transfer: SignedTransfer): Promise<TransferReceipt>;
  /** Возвращает `null`, если транзакция неизвестна. */
  getTransaction(hash: string): Promise<ChainTransaction | null>;
  /** Быстрая проверка доступности. */
  ping(): Promise<boolean>;
}
