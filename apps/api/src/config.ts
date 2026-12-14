import { z } from 'zod';

/**
 * Конфигурация сервиса. Все значения берутся из переменных окружения
 * (см. `.env.example` в корне репозитория) и проверяются при старте.
 */
const booleanFromEnv = z
  .enum(['true', 'false', '1', '0'])
  .transform((value) => value === 'true' || value === '1');

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  HOST: z.string().default('0.0.0.0'),
  PORT: z.coerce.number().int().min(1).max(65535).default(4000),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent']).default('info'),
  LOG_PRETTY: booleanFromEnv.default(false),
  TRUST_PROXY: booleanFromEnv.default(false),

  /** Публичный адрес API: попадает в раздел `servers` спецификации OpenAPI. */
  PUBLIC_API_URL: z.url().default('http://localhost:4000'),
  /** Белый список источников для CORS, через запятую. */
  CORS_ORIGINS: z.string().default('http://localhost:3000'),

  /** Источник данных сети: `mock` — демо-данные, `http` — реальная нода. */
  NODE_CLIENT: z.enum(['mock', 'http']).default('mock'),
  NODE_RPC_URL: z.url().optional(),
  NODE_RPC_TIMEOUT_MS: z.coerce.number().int().min(100).max(60_000).default(5000),

  /** Общий лимит запросов с одного IP. */
  RATE_LIMIT_MAX: z.coerce.number().int().min(1).default(120),
  RATE_LIMIT_WINDOW: z.string().default('1 minute'),
  /** Отдельный, более строгий лимит для формы обратной связи. */
  CONTACT_RATE_LIMIT_MAX: z.coerce.number().int().min(1).default(5),
  CONTACT_RATE_LIMIT_WINDOW: z.string().default('15 minutes'),
  /** Лимит на отправку тестовых транзакций. */
  TX_RATE_LIMIT_MAX: z.coerce.number().int().min(1).default(20),

  /**
   * Предельная комиссия транзакции в базовых единицах ABM.
   * TODO: согласовать значение с параметрами сети после запуска многоузлового testnet.
   */
  TX_FEE_CAP: z.coerce.bigint().positive().default(1_000_000n),

  /** Каталог для файлового хранилища заявок. */
  DATA_DIR: z.string().default('./data'),
});

export type AppConfig = {
  env: 'development' | 'test' | 'production';
  host: string;
  port: number;
  logLevel: string;
  logPretty: boolean;
  trustProxy: boolean;
  publicApiUrl: string;
  corsOrigins: string[];
  nodeClient: 'mock' | 'http';
  nodeRpcUrl: string | undefined;
  nodeRpcTimeoutMs: number;
  rateLimit: { max: number; timeWindow: string };
  contactRateLimit: { max: number; timeWindow: string };
  txRateLimitMax: number;
  txFeeCap: bigint;
  dataDir: string;
};

export class ConfigError extends Error {
  override name = 'ConfigError';
}

export function loadConfig(env: NodeJS.ProcessEnv = process.env): AppConfig {
  const parsed = envSchema.safeParse(env);
  if (!parsed.success) {
    const details = parsed.error.issues
      .map((issue) => `  • ${issue.path.join('.')}: ${issue.message}`)
      .join('\n');
    throw new ConfigError(`Некорректная конфигурация окружения:\n${details}`);
  }
  const e = parsed.data;

  if (e.NODE_CLIENT === 'http' && !e.NODE_RPC_URL) {
    throw new ConfigError('Для NODE_CLIENT=http необходимо указать NODE_RPC_URL — адрес RPC ноды Abium.');
  }

  return {
    env: e.NODE_ENV,
    host: e.HOST,
    port: e.PORT,
    logLevel: e.LOG_LEVEL,
    logPretty: e.LOG_PRETTY,
    trustProxy: e.TRUST_PROXY,
    publicApiUrl: e.PUBLIC_API_URL.replace(/\/$/, ''),
    corsOrigins: e.CORS_ORIGINS.split(',')
      .map((origin) => origin.trim())
      .filter(Boolean),
    nodeClient: e.NODE_CLIENT,
    nodeRpcUrl: e.NODE_RPC_URL,
    nodeRpcTimeoutMs: e.NODE_RPC_TIMEOUT_MS,
    rateLimit: { max: e.RATE_LIMIT_MAX, timeWindow: e.RATE_LIMIT_WINDOW },
    contactRateLimit: { max: e.CONTACT_RATE_LIMIT_MAX, timeWindow: e.CONTACT_RATE_LIMIT_WINDOW },
    txRateLimitMax: e.TX_RATE_LIMIT_MAX,
    txFeeCap: e.TX_FEE_CAP,
    dataDir: e.DATA_DIR,
  };
}

/** Подгружает `.env`, если файл существует (Node.js ≥ 21.7). */
export function loadDotEnv(path = '.env'): void {
  try {
    process.loadEnvFile(path);
  } catch {
    // Файла нет — используем переменные окружения процесса.
  }
}
