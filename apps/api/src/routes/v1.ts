import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod';
import type { NodeClient } from '../adapters/node-client.js';
import type { AppConfig } from '../config.js';
import { ErrorResponseSchema, errorResponses } from '../schemas/common.js';
import {
  BlockHeightParams,
  BlockListQuery,
  BlockListSchema,
  BlockSchema,
  ContactRequestBody,
  ContactResponseSchema,
  HealthSchema,
  NetworkStatusSchema,
  SubmitTransactionBody,
  SubmitTransactionResponseSchema,
  TransactionParams,
  TransactionSchema,
  WalletParams,
  WalletSchema,
} from '../schemas/domain.js';
import type { ChainService } from '../services/chain-service.js';
import type { ContactService } from '../services/contact-service.js';
import type { TransactionService } from '../services/transaction-service.js';
import { API_VERSION, SERVICE_VERSION } from '../version.js';

export interface V1Deps {
  config: AppConfig;
  node: NodeClient;
  chain: ChainService;
  transactions: TransactionService;
  contact: ContactService;
}

export const TAGS = {
  service: 'Сервис',
  network: 'Сеть',
  blocks: 'Блоки',
  wallets: 'Кошельки',
  transactions: 'Транзакции',
  contact: 'Обратная связь',
} as const;

export const v1Routes: FastifyPluginAsyncZod<V1Deps> = async (app, deps) => {
  const startedAt = Date.now();

  app.get(
    '/health',
    {
      schema: {
        operationId: 'getHealth',
        tags: [TAGS.service],
        summary: 'Состояние сервиса',
        description: 'Проверка работоспособности API-шлюза и доступности ноды (или демо-адаптера).',
        response: { 200: HealthSchema, 500: ErrorResponseSchema },
      },
      config: { rateLimit: false },
    },
    async () => {
      const nodeReachable = await deps.node.ping();
      return {
        status: nodeReachable ? ('ok' as const) : ('degraded' as const),
        version: SERVICE_VERSION,
        apiVersion: API_VERSION,
        uptimeSeconds: Math.floor((Date.now() - startedAt) / 1000),
        nodeClient: deps.node.kind,
        nodeReachable,
        time: new Date().toISOString(),
      };
    },
  );

  app.get(
    '/network/status',
    {
      schema: {
        operationId: 'getNetworkStatus',
        tags: [TAGS.network],
        summary: 'Статус сети',
        description:
          'Высота последнего блока, число узлов, версия протокола и режим сети. Пока нода не подключена, возвращаются демо-данные (`demo: true`).',
        response: { 200: NetworkStatusSchema, ...errorResponses },
      },
    },
    async () => deps.chain.getNetworkStatus(),
  );

  app.get(
    '/blocks',
    {
      schema: {
        operationId: 'listBlocks',
        tags: [TAGS.blocks],
        summary: 'Список блоков',
        description: 'Блоки от новых к старым с курсорной пагинацией по высоте (`before`).',
        querystring: BlockListQuery,
        response: { 200: BlockListSchema, ...errorResponses },
      },
    },
    async (request) => deps.chain.listBlocks(request.query.limit, request.query.before),
  );

  app.get(
    '/blocks/latest',
    {
      schema: {
        operationId: 'getLatestBlock',
        tags: [TAGS.blocks],
        summary: 'Последний блок',
        response: { 200: BlockSchema, ...errorResponses },
      },
    },
    async () => deps.chain.getLatestBlock(),
  );

  app.get(
    '/blocks/:height',
    {
      schema: {
        operationId: 'getBlockByHeight',
        tags: [TAGS.blocks],
        summary: 'Блок по высоте',
        params: BlockHeightParams,
        response: { 200: BlockSchema, 404: ErrorResponseSchema, ...errorResponses },
      },
    },
    async (request) => deps.chain.getBlock(request.params.height),
  );

  app.get(
    '/wallets/:address',
    {
      schema: {
        operationId: 'getWallet',
        tags: [TAGS.wallets],
        summary: 'Баланс адреса',
        description:
          'Баланс адреса в testnet в базовых единицах и в ABM. Testnet-ABM не имеют денежной ценности.',
        params: WalletParams,
        response: { 200: WalletSchema, ...errorResponses },
      },
    },
    async (request) => deps.chain.getWallet(request.params.address),
  );

  app.post(
    '/transactions',
    {
      schema: {
        operationId: 'submitTransaction',
        tags: [TAGS.transactions],
        summary: 'Отправить тестовую транзакцию',
        description:
          'Принимает подписанный перевод, проверяет формат полей и ограничение комиссии (`maxFee` кошелька и предельную комиссию сети). Проверку подписи и расчёт сдачи выполняет нода.',
        body: SubmitTransactionBody,
        response: {
          202: SubmitTransactionResponseSchema,
          409: ErrorResponseSchema,
          422: ErrorResponseSchema,
          ...errorResponses,
        },
      },
      config: { rateLimit: { max: deps.config.txRateLimitMax, timeWindow: '1 minute' } },
    },
    async (request, reply) => {
      const result = await deps.transactions.submit(request.body);
      return reply.code(202).send(result);
    },
  );

  app.get(
    '/transactions/:hash',
    {
      schema: {
        operationId: 'getTransaction',
        tags: [TAGS.transactions],
        summary: 'Статус транзакции',
        params: TransactionParams,
        response: { 200: TransactionSchema, 404: ErrorResponseSchema, ...errorResponses },
      },
    },
    async (request) => deps.chain.getTransaction(request.params.hash),
  );

  app.post(
    '/contact',
    {
      schema: {
        operationId: 'submitContactRequest',
        tags: [TAGS.contact],
        summary: 'Отправить заявку',
        description:
          'Форма обратной связи сайта. Поле `website` — ловушка для ботов и должно оставаться пустым. Действует отдельный строгий лимит запросов.',
        body: ContactRequestBody,
        response: { 201: ContactResponseSchema, 400: ErrorResponseSchema, 429: ErrorResponseSchema, 500: ErrorResponseSchema },
      },
      config: { rateLimit: deps.config.contactRateLimit },
    },
    async (request, reply) => {
      const result = await deps.contact.submit(request.body);
      return reply.code(201).send(result);
    },
  );
};
