/**
 * Экспорт спецификации OpenAPI в packages/api-client/openapi.json.
 * Из неё генерируются типы клиента и страница «Справочник API» сайта.
 */
import { writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildApp } from '../src/app.js';
import { loadConfig } from '../src/config.js';
import { MemoryContactStore } from '../src/storage/contact-store.js';

const here = dirname(fileURLToPath(import.meta.url));
const target = resolve(here, '../../../packages/api-client/openapi.json');

const config = loadConfig({
  ...process.env,
  NODE_ENV: 'production',
  LOG_LEVEL: 'silent',
  NODE_CLIENT: 'mock',
  PUBLIC_API_URL: process.env.PUBLIC_API_URL ?? 'http://localhost:4000',
});

const app = await buildApp({ config, contactStore: new MemoryContactStore(), logger: false });
await app.ready();
const spec = app.swagger();
await writeFile(target, `${JSON.stringify(spec, null, 2)}\n`, 'utf8');
await app.close();
console.log(`OpenAPI-спецификация сохранена: ${target}`);
