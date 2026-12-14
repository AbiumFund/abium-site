import { randomUUID } from 'node:crypto';
import cors from '@fastify/cors';
import helmet from '@fastify/helmet';
import rateLimit from '@fastify/rate-limit';
import swagger from '@fastify/swagger';
import swaggerUi from '@fastify/swagger-ui';
import Fastify, { type FastifyInstance, type FastifyServerOptions } from 'fastify';
import {
  jsonSchemaTransform,
  jsonSchemaTransformObject,
  serializerCompiler,
  validatorCompiler,
  type ZodTypeProvider,
} from 'fastify-type-provider-zod';
import { z } from 'zod';
import { createNodeClient } from './adapters/index.js';
import type { NodeClient } from './adapters/node-client.js';
import type { AppConfig } from './config.js';
import { registerErrorHandlers } from './errors.js';
import { polishOpenApi } from './lib/openapi.js';
import { swaggerUiDarkCss } from './lib/swagger-theme.js';
import { TAGS, v1Routes } from './routes/v1.js';
import { ChainService } from './services/chain-service.js';
import { ContactService } from './services/contact-service.js';
import { TransactionService } from './services/transaction-service.js';
import { type ContactStore, JsonlContactStore } from './storage/contact-store.js';
import { API_PREFIX, SERVICE_VERSION } from './version.js';

// Сообщения валидации zod по умолчанию — на русском.
const TYPE_NAMES: Record<string, string> = {
  string: 'строка',
  number: 'число',
  int: 'целое число',
  boolean: 'логическое значение (true/false)',
  object: 'объект',
  array: 'массив',
  bigint: 'целое число',
};
z.config(z.locales.ru());
z.config({
  customError: (issue) => {
    if (issue.code !== 'invalid_type') return undefined;
    if (issue.input === undefined) return 'Обязательное поле.';
    return `Неверный тип: ожидается ${TYPE_NAMES[issue.expected] ?? issue.expected}.`;
  },
});

export interface BuildAppOptions {
  config: AppConfig;
  nodeClient?: NodeClient;
  contactStore?: ContactStore;
  logger?: FastifyServerOptions['logger'];
}

export async function buildApp(options: BuildAppOptions): Promise<FastifyInstance> {
  const { config } = options;

  const app = Fastify({
    logger: options.logger ?? {
      level: config.logLevel,
      redact: ['req.headers.authorization', 'req.headers.cookie'],
      ...(config.logPretty
        ? { transport: { target: 'pino-pretty', options: { translateTime: 'SYS:HH:MM:ss' } } }
        : {}),
    },
    trustProxy: config.trustProxy,
    bodyLimit: 32 * 1024,
    requestIdHeader: 'x-request-id',
    genReqId: () => randomUUID(),
  }).withTypeProvider<ZodTypeProvider>();

  app.setValidatorCompiler(validatorCompiler);
  app.setSerializerCompiler(serializerCompiler);
  registerErrorHandlers(app);

  app.addHook('onSend', async (request, reply) => {
    reply.header('x-request-id', request.id);
    reply.header('x-api-version', 'v1');
  });

  await app.register(helmet, {
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'"],
        imgSrc: ["'self'", 'data:'],
        connectSrc: ["'self'"],
        frameAncestors: ["'none'"],
      },
    },
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  });

  await app.register(cors, {
    origin: config.corsOrigins,
    methods: ['GET', 'POST', 'OPTIONS'],
    allowedHeaders: ['content-type', 'x-request-id'],
    exposedHeaders: ['x-request-id', 'x-api-version', 'retry-after'],
    maxAge: 600,
  });

  await app.register(rateLimit, {
    global: true,
    max: config.rateLimit.max,
    timeWindow: config.rateLimit.timeWindow,
  });

  await app.register(swagger, {
    openapi: {
      openapi: '3.1.0',
      info: {
        title: 'Abium API',
        version: SERVICE_VERSION,
        description:
          'API-шлюз между сайтом Abium и нодой сети. Сейчас работает в режиме testnet; без подключённой ноды отдаёт демо-данные (`demo: true`). ABM — расчётная единица внутри сети, testnet-ABM не имеют денежной ценности.',
        license: { name: 'MIT', identifier: 'MIT' },
      },
      servers: [{ url: config.publicApiUrl, description: 'Текущий сервер' }],
      tags: [
        { name: TAGS.service, description: 'Служебные эндпоинты' },
        { name: TAGS.network, description: 'Состояние сети testnet' },
        { name: TAGS.blocks, description: 'Блоки распределённого реестра' },
        { name: TAGS.wallets, description: 'Балансы адресов (testnet)' },
        { name: TAGS.transactions, description: 'Отправка и статус тестовых транзакций' },
        { name: TAGS.contact, description: 'Форма обратной связи сайта' },
      ],
    },
    transform: jsonSchemaTransform,
    transformObject: (input) => polishOpenApi(jsonSchemaTransformObject(input)),
  });

  await app.register(swaggerUi, {
    routePrefix: '/docs',
    uiConfig: { docExpansion: 'list', deepLinking: true, defaultModelsExpandDepth: 0 },
    theme: {
      title: 'Abium API — документация',
      css: [{ filename: 'abium-dark.css', content: swaggerUiDarkCss }],
    },
  });

  const node = options.nodeClient ?? createNodeClient(config);
  const contactStore = options.contactStore ?? new JsonlContactStore(config.dataDir);

  await app.register(v1Routes, {
    prefix: API_PREFIX,
    config,
    node,
    chain: new ChainService(node),
    transactions: new TransactionService(node, config.txFeeCap),
    contact: new ContactService(contactStore, app.log),
  });

  app.get('/openapi.json', { schema: { hide: true }, config: { rateLimit: false } }, async () =>
    app.swagger(),
  );

  app.get('/', { schema: { hide: true } }, async () => ({
    name: 'Abium API',
    version: SERVICE_VERSION,
    docs: '/docs',
    openapi: '/openapi.json',
    api: API_PREFIX,
  }));

  return app;
}
