/**
 * Типизированный клиент Abium API.
 *
 * Типы в `schema.d.ts` генерируются командой `npm run openapi` из спецификации,
 * которую экспортирует сервис apps/api. Не редактируйте их вручную.
 */
import createClient from 'openapi-fetch';
import type { components, paths } from './schema';

export type { components, paths } from './schema';

type Schemas = components['schemas'];
export type NetworkStatus = Schemas['NetworkStatus'];
export type NodeInfo = Schemas['NodeInfo'];
export type Block = Schemas['Block'];
export type BlockList = Schemas['BlockList'];
export type Wallet = Schemas['Wallet'];
export type Transaction = Schemas['Transaction'];
export type SubmitTransactionRequest = Schemas['SubmitTransactionRequest'];
export type SubmitTransactionResponse = Schemas['SubmitTransactionResponse'];
export type ContactRequest = Schemas['ContactRequest'];
export type ContactResponse = Schemas['ContactResponse'];
export type ApiError = Schemas['ErrorResponse'];
export type Health = Schemas['Health'];

export function createAbiumClient(baseUrl: string, init?: { fetch?: typeof fetch }) {
  return createClient<paths>({
    baseUrl: baseUrl.replace(/\/$/, ''),
    ...(init?.fetch ? { fetch: init.fetch } : {}),
  });
}

export type AbiumClient = ReturnType<typeof createAbiumClient>;

/** Извлекает русское сообщение об ошибке из ответа API. */
export function errorMessage(error: unknown, fallback = 'Не удалось выполнить запрос.'): string {
  if (error && typeof error === 'object' && 'error' in error) {
    const inner = (error as ApiError).error;
    if (inner?.message) return inner.message;
  }
  return fallback;
}
