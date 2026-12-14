import type { ChainBlock, NodeClient } from '../adapters/node-client.js';
import { errors } from '../errors.js';
import { formatAbm } from '../schemas/common.js';
import type { Block, BlockList, NetworkStatus, Transaction, Wallet } from '../schemas/domain.js';

/**
 * Сервис чтения данных сети: статус, блоки, балансы, транзакции.
 * Преобразует внутренние типы адаптера в публичный формат API.
 */
export class ChainService {
  constructor(private readonly node: NodeClient) {}

  async getNetworkStatus(): Promise<NetworkStatus> {
    const status = await this.node.getChainStatus();
    const nodesOnline = status.nodes.filter((n) => n.status === 'online').length;
    const networkStatus: NetworkStatus['status'] =
      status.nodes.length === 0 || nodesOnline === 0
        ? 'offline'
        : nodesOnline < status.nodes.length
          ? 'degraded'
          : 'online';

    return {
      mode: status.mode,
      status: networkStatus,
      height: status.height,
      latestBlockHash: status.latestBlockHash,
      latestBlockTime: status.latestBlockTime.toISOString(),
      nodeCount: status.nodes.length,
      nodesOnline,
      protocolVersion: status.protocolVersion,
      averageBlockTimeMs: status.averageBlockTimeMs,
      nodes: status.nodes,
      source: this.node.isDemo ? 'mock' : 'node',
      demo: this.node.isDemo,
      updatedAt: new Date().toISOString(),
    };
  }

  async getLatestBlock(): Promise<Block> {
    return this.toBlock(await this.node.getLatestBlock());
  }

  async getBlock(height: number): Promise<Block> {
    const block = await this.node.getBlock(height);
    if (!block) throw errors.blockNotFound(height);
    return this.toBlock(block);
  }

  async listBlocks(limit: number, before?: number): Promise<BlockList> {
    const latest = await this.node.getLatestBlock();
    const start = before === undefined ? latest.height : Math.min(before - 1, latest.height);
    const items: Block[] = [];
    for (let height = start; height >= 0 && items.length < limit; height -= 1) {
      const block = height === latest.height ? latest : await this.node.getBlock(height);
      if (block) items.push(this.toBlock(block));
    }
    const last = items.at(-1);
    return {
      items,
      pagination: {
        limit,
        nextCursor: last && last.height > 0 ? last.height : null,
      },
      demo: this.node.isDemo,
    };
  }

  async getWallet(address: string): Promise<Wallet> {
    const account = await this.node.getAccount(address);
    return {
      address: account.address,
      balance: account.balance.toString(),
      balanceFormatted: formatAbm(account.balance),
      pendingOutgoing: account.pendingOutgoing.toString(),
      unit: 'ABM',
      decimals: 8,
      mode: 'testnet',
      demo: this.node.isDemo,
      note: 'ABM — расчётная единица testnet. Testnet-ABM не имеют денежной ценности.',
    };
  }

  async getTransaction(hash: string): Promise<Transaction> {
    const tx = await this.node.getTransaction(hash);
    if (!tx) throw errors.txNotFound(hash);
    const status = await this.node.getChainStatus();
    return {
      hash: tx.hash,
      status: tx.status,
      from: tx.from,
      to: tx.to,
      amount: tx.amount.toString(),
      fee: tx.fee.toString(),
      blockHeight: tx.blockHeight,
      confirmations: tx.blockHeight === null ? 0 : Math.max(0, status.height - tx.blockHeight + 1),
      timestamp: tx.timestamp.toISOString(),
      demo: this.node.isDemo,
    };
  }

  private toBlock(block: ChainBlock): Block {
    return {
      height: block.height,
      hash: block.hash,
      parentHash: block.parentHash,
      timestamp: block.timestamp.toISOString(),
      proposer: block.proposer,
      txCount: block.transactions.length,
      transactions: block.transactions,
      demo: this.node.isDemo,
    };
  }
}
