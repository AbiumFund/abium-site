import type { NetworkStatus } from '@abium/api-client';
import { blake3 } from '@noble/hashes/blake3.js';
import { bytesToHex, utf8ToBytes } from '@noble/hashes/utils.js';

/**
 * Демо-статус сети, вычисляемый прямо в браузере.
 * Используется в статической версии сайта (GitHub Pages), где нет API-шлюза.
 * Алгоритм совпадает с MockNodeClient из apps/api, поэтому значения одинаковые.
 */
const GENESIS = Date.UTC(2026, 10, 2);
const INTERVAL = 5_000;
const VERSION = '0.1.0-demo';

const hex = (s: string) => bytesToHex(blake3(utf8ToBytes(s)));
const u32 = (s: string) => {
  const b = blake3(utf8ToBytes(s), { dkLen: 4 });
  return new DataView(b.buffer, b.byteOffset, b.byteLength).getUint32(0);
};

export function demoNetworkStatus(now = Date.now()): NetworkStatus {
  const height = Math.max(0, Math.floor((now - GENESIS) / INTERVAL));
  const syncing = u32(`abium-demo/sync/${Math.floor(now / 60_000)}`) % 4 === 0;
  const nodes: NetworkStatus['nodes'] = [
    ...['node-1', 'node-2', 'node-3'].map((id) => ({ id, role: 'validator' as const, status: 'online' as const, height, version: VERSION })),
    { id: 'node-4', role: 'observer', status: syncing ? 'syncing' : 'online', height: syncing ? Math.max(0, height - 3) : height, version: VERSION },
  ];
  const online = nodes.filter((n) => n.status === 'online').length;
  return {
    mode: 'testnet',
    status: online === nodes.length ? 'online' : 'degraded',
    height,
    latestBlockHash: hex(`abium-demo/block/${height}`),
    latestBlockTime: new Date(GENESIS + height * INTERVAL).toISOString(),
    nodeCount: nodes.length,
    nodesOnline: online,
    protocolVersion: VERSION,
    averageBlockTimeMs: INTERVAL,
    nodes,
    source: 'mock',
    demo: true,
    updatedAt: new Date(now).toISOString(),
  };
}
