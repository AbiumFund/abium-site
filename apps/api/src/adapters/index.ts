import type { AppConfig } from '../config.js';
import { HttpNodeClient } from './http-node-client.js';
import { MockNodeClient } from './mock-node-client.js';
import type { NodeClient } from './node-client.js';

export type { NodeClient } from './node-client.js';

/** Создаёт адаптер ноды согласно `NODE_CLIENT`. */
export function createNodeClient(config: AppConfig): NodeClient {
  if (config.nodeClient === 'http') {
    if (!config.nodeRpcUrl) throw new Error('NODE_RPC_URL не задан');
    return new HttpNodeClient({ baseUrl: config.nodeRpcUrl, timeoutMs: config.nodeRpcTimeoutMs });
  }
  return new MockNodeClient();
}
