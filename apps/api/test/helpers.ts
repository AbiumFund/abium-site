import { buildApp } from '../src/app.js';
import { MockNodeClient } from '../src/adapters/mock-node-client.js';
import type { NodeClient } from '../src/adapters/node-client.js';
import { loadConfig } from '../src/config.js';
import { MemoryContactStore } from '../src/storage/contact-store.js';

export const GENESIS = Date.UTC(2026, 10, 2);
export const FIXED_NOW = GENESIS + 1000 * 5_000 + 1234; // высота 1000

export const ADDRESS_A = 'abm1f3a9c2d4e5b6a7980123456789abcdef01234567';
export const ADDRESS_B = 'abm17d2e9b40c1a85f36e0d4b7a9c2f15e8a36d0b4c1';
export const PUBLIC_KEY = '6437b3ac38465133ffb63b75273a8db548c558465d79db03fd359c6cd5bd9d85';
export const SIGNATURE = 'ab'.repeat(64);

export function validTransfer(overrides: Record<string, unknown> = {}) {
  return {
    from: ADDRESS_A,
    to: ADDRESS_B,
    amount: '100000000',
    fee: '10000',
    maxFee: '50000',
    nonce: 1,
    publicKey: PUBLIC_KEY,
    signature: SIGNATURE,
    ...overrides,
  };
}

export function createClock(start = FIXED_NOW) {
  let now = start;
  return {
    now: () => now,
    advance: (ms: number) => {
      now += ms;
    },
  };
}

export function testConfig(env: Record<string, string> = {}) {
  return loadConfig({
    NODE_ENV: 'test',
    LOG_LEVEL: 'silent',
    CORS_ORIGINS: 'http://localhost:3000,https://abium.example',
    CONTACT_RATE_LIMIT_MAX: '3',
    ...env,
  });
}

export async function createTestApp(
  options: { env?: Record<string, string>; node?: NodeClient; clock?: ReturnType<typeof createClock> } = {},
) {
  const clock = options.clock ?? createClock();
  const node = options.node ?? new MockNodeClient({ now: clock.now });
  const contactStore = new MemoryContactStore();
  const app = await buildApp({
    config: testConfig(options.env),
    nodeClient: node,
    contactStore,
    logger: false,
  });
  await app.ready();
  return { app, node, clock, contactStore };
}
