import { z } from 'zod';
import {
  ADDRESS_PATTERN,
  AddressSchema,
  AmountSchema,
  DemoFlagSchema,
  HASH_PATTERN,
  HashSchema,
  HeightSchema,
  PUBLIC_KEY_PATTERN,
  SIGNATURE_PATTERN,
} from './common.js';

/* ───────────── Выходные форматы (ответы API) ───────────── */

const HashOut = z.string().regex(HASH_PATTERN).meta({ description: 'BLAKE3-хэш (64 hex-символа).' });
const AddressOut = z.string().regex(ADDRESS_PATTERN).meta({ description: 'Адрес в сети Abium.' });
const AmountOut = z.string().regex(/^\d+$/).meta({ description: 'Сумма в базовых единицах ABM.' });
const DateTimeOut = z.iso.datetime().meta({ description: 'Дата и время в формате ISO 8601 (UTC).' });

/* ───────────── Сервис ───────────── */

export const HealthSchema = z
  .object({
    status: z.enum(['ok', 'degraded']).meta({ description: 'Состояние сервиса.' }),
    version: z.string().meta({ description: 'Версия API-шлюза.', example: '0.1.0' }),
    apiVersion: z.literal('v1'),
    uptimeSeconds: z.number().int().min(0),
    nodeClient: z.enum(['mock', 'http']).meta({ description: 'Активный адаптер ноды.' }),
    nodeReachable: z.boolean().meta({ description: 'Отвечает ли нода (или демо-адаптер).' }),
    time: DateTimeOut,
  })
  .meta({ id: 'Health', description: 'Состояние API-шлюза.' });

/* ───────────── Сеть ───────────── */

export const NodeInfoSchema = z
  .object({
    id: z.string().meta({ example: 'node-1' }),
    role: z.enum(['validator', 'observer']).meta({ description: 'Роль узла в сети.' }),
    status: z.enum(['online', 'syncing', 'offline']),
    height: z.number().int().min(0).meta({ description: 'Последний известный узлу блок.' }),
    version: z.string().meta({ description: 'Версия ПО узла.' }),
  })
  .meta({ id: 'NodeInfo', description: 'Сведения об узле сети.' });

export const NetworkStatusSchema = z
  .object({
    mode: z.enum(['testnet', 'mainnet']).meta({ description: 'Режим сети. Сейчас — только testnet.' }),
    status: z.enum(['online', 'degraded', 'offline']).meta({ description: 'Общее состояние сети.' }),
    height: z.number().int().min(0).meta({ description: 'Высота последнего блока.' }),
    latestBlockHash: HashOut,
    latestBlockTime: DateTimeOut,
    nodeCount: z.number().int().min(0).meta({ description: 'Число известных узлов.' }),
    nodesOnline: z.number().int().min(0),
    protocolVersion: z.string().meta({ description: 'Версия протокола.' }),
    averageBlockTimeMs: z.number().int().min(0).meta({ description: 'Средний интервал между блоками, мс.' }),
    nodes: z.array(NodeInfoSchema),
    source: z.enum(['mock', 'node']).meta({ description: 'Источник данных.' }),
    demo: DemoFlagSchema,
    updatedAt: DateTimeOut,
  })
  .meta({ id: 'NetworkStatus', description: 'Сводное состояние сети.' });

/* ───────────── Блоки ───────────── */

export const BlockSchema = z
  .object({
    height: z.number().int().min(0),
    hash: HashOut,
    parentHash: HashOut,
    timestamp: DateTimeOut,
    proposer: z.string().meta({ description: 'Идентификатор узла, предложившего блок.' }),
    txCount: z.number().int().min(0),
    transactions: z.array(HashOut).meta({ description: 'Хэши транзакций блока.' }),
    demo: DemoFlagSchema,
  })
  .meta({ id: 'Block', description: 'Блок распределённого реестра.' });

export const BlockHeightParams = z.object({ height: HeightSchema });

export const BlockListQuery = z.object({
  limit: z.coerce
    .number()
    .int()
    .min(1, { error: 'Минимальный размер страницы — 1.' })
    .max(50, { error: 'Максимальный размер страницы — 50.' })
    .default(10)
    .meta({ description: 'Размер страницы (1–50).' }),
  before: HeightSchema.optional().meta({
    description: 'Курсор: вернуть блоки с высотой строго меньше указанной.',
  }),
});

export const BlockListSchema = z
  .object({
    items: z.array(BlockSchema),
    pagination: z.object({
      limit: z.number().int(),
      nextCursor: z
        .number()
        .int()
        .nullable()
        .meta({ description: 'Значение для параметра `before` следующей страницы или `null`.' }),
    }),
    demo: DemoFlagSchema,
  })
  .meta({ id: 'BlockList', description: 'Страница списка блоков (от новых к старым).' });

/* ───────────── Кошельки ───────────── */

export const WalletParams = z.object({ address: AddressSchema });

export const WalletSchema = z
  .object({
    address: AddressOut,
    balance: AmountOut,
    balanceFormatted: z.string().meta({ description: 'Баланс в ABM с 8 знаками после точки.', example: '12.50000000' }),
    pendingOutgoing: AmountOut.meta({ description: 'Сумма неподтверждённых исходящих переводов с комиссией.' }),
    unit: z.literal('ABM'),
    decimals: z.literal(8),
    mode: z.enum(['testnet', 'mainnet']),
    demo: DemoFlagSchema,
    note: z.string().meta({ description: 'Пояснение о статусе расчётной единицы.' }),
  })
  .meta({ id: 'Wallet', description: 'Баланс адреса в сети.' });

/* ───────────── Транзакции ───────────── */

export const SubmitTransactionBody = z
  .object({
    from: AddressSchema.meta({ description: 'Адрес отправителя.' }),
    to: AddressSchema.meta({ description: 'Адрес получателя.' }),
    amount: AmountSchema.meta({ description: 'Сумма перевода в базовых единицах.' }),
    fee: AmountSchema.meta({ description: 'Комиссия в базовых единицах.' }),
    maxFee: AmountSchema.optional().meta({
      description: 'Ограничение комиссии, заданное кошельком. Если `fee` больше — транзакция отклоняется.',
    }),
    changeAddress: AddressSchema.optional().meta({
      description: 'Адрес для сдачи (change-output). По умолчанию — адрес отправителя.',
    }),
    nonce: z
      .number({ error: 'nonce должен быть целым неотрицательным числом.' })
      .int({ error: 'nonce должен быть целым неотрицательным числом.' })
      .min(0, { error: 'nonce должен быть целым неотрицательным числом.' })
      .meta({ description: 'Порядковый номер транзакции отправителя.' }),
    publicKey: z
      .string()
      .toLowerCase()
      .regex(PUBLIC_KEY_PATTERN, { error: 'Публичный ключ Ed25519 — 64 шестнадцатеричных символа.' })
      .meta({ description: 'Публичный ключ Ed25519 отправителя (32 байта, hex).' }),
    signature: z
      .string()
      .toLowerCase()
      .regex(SIGNATURE_PATTERN, { error: 'Подпись Ed25519 — 128 шестнадцатеричных символов.' })
      .meta({ description: 'Подпись Ed25519 (64 байта, hex).' }),
    memo: z
      .string()
      .max(140, { error: 'Комментарий — не длиннее 140 символов.' })
      .optional()
      .meta({ description: 'Необязательный комментарий.' }),
  })
  .superRefine((tx, ctx) => {
    if (tx.from === tx.to) {
      ctx.addIssue({ code: 'custom', path: ['to'], message: 'Адреса отправителя и получателя совпадают.' });
    }
    if (/^0+$/.test(tx.amount)) {
      ctx.addIssue({ code: 'custom', path: ['amount'], message: 'Сумма перевода должна быть больше нуля.' });
    }
  })
  .meta({
    id: 'SubmitTransactionRequest',
    description: 'Подписанная тестовая транзакция.',
    example: {
      from: 'abm1f3a9c2d4e5b6a7980123456789abcdef01234567',
      to: 'abm17d2e9b40c1a85f36e0d4b7a9c2f15e8a36d0b4c1',
      amount: '150000000',
      fee: '10000',
      maxFee: '50000',
      nonce: 0,
      publicKey: '6437b3ac38465133ffb63b75273a8db548c558465d79db03fd359c6cd5bd9d85',
      signature:
        '9f2c4e1ab7d3508c6e2f91a4b8d07c35e6a1f2b4c8d9e0a7b3c5d1e2f4a6b8c0d2e4f6a8b0c2d4e6f8a0b2c4d6e8f0a2b4c6d8e0f2a4b6c8d0e2f4a6b8c0d2e4',
      memo: 'Тестовый перевод',
    },
  });

export const SubmitTransactionResponseSchema = z
  .object({
    hash: HashOut,
    status: z.literal('pending'),
    fee: AmountOut,
    acceptedAt: DateTimeOut,
    demo: DemoFlagSchema,
  })
  .meta({ id: 'SubmitTransactionResponse', description: 'Транзакция принята в обработку.' });

export const TransactionParams = z.object({ hash: HashSchema });

export const TransactionSchema = z
  .object({
    hash: HashOut,
    status: z.enum(['pending', 'confirmed', 'rejected']).meta({ description: 'Статус транзакции.' }),
    from: AddressOut,
    to: AddressOut,
    amount: AmountOut,
    fee: AmountOut,
    blockHeight: z.number().int().nullable().meta({ description: 'Высота блока или `null`, если ещё не включена.' }),
    confirmations: z.number().int().min(0),
    timestamp: DateTimeOut,
    demo: DemoFlagSchema,
  })
  .meta({ id: 'Transaction', description: 'Сведения о транзакции.' });

/* ───────────── Обратная связь ───────────── */

export const CONTACT_TOPICS = ['pilot', 'integration', 'research', 'other'] as const;

export const ContactRequestBody = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, { error: 'Укажите имя (не короче 2 символов).' })
      .max(100, { error: 'Имя — не длиннее 100 символов.' }),
    email: z
      .email({ error: 'Укажите корректный адрес электронной почты.' })
      .max(254, { error: 'Слишком длинный адрес электронной почты.' }),
    organization: z
      .string()
      .trim()
      .max(150, { error: 'Название организации — не длиннее 150 символов.' })
      .optional(),
    topic: z.enum(CONTACT_TOPICS, { error: 'Выберите тему обращения.' }).meta({
      description: '`pilot` — пилотный проект, `integration` — интеграция, `research` — исследования, `other` — другое.',
    }),
    message: z
      .string()
      .trim()
      .min(10, { error: 'Сообщение должно быть не короче 10 символов.' })
      .max(3000, { error: 'Сообщение — не длиннее 3000 символов.' }),
    consent: z.literal(true, { error: 'Необходимо согласие на обработку персональных данных.' }),
    website: z
      .string()
      .max(500)
      .optional()
      .meta({ description: 'Служебное поле-ловушка для ботов. Должно оставаться пустым.' }),
  })
  .meta({
    id: 'ContactRequest',
    description: 'Заявка из формы обратной связи.',
    example: {
      name: 'Мария',
      email: 'maria@example.com',
      organization: 'ООО «Пример»',
      topic: 'pilot',
      message: 'Хотим обсудить пилотное внедрение Abium во внутреннем проекте.',
      consent: true,
      website: '',
    },
  });

export const ContactResponseSchema = z
  .object({
    id: z.uuid(),
    message: z.string(),
  })
  .meta({ id: 'ContactResponse', description: 'Заявка принята.' });

export type NetworkStatus = z.infer<typeof NetworkStatusSchema>;
export type NodeInfo = z.infer<typeof NodeInfoSchema>;
export type Block = z.infer<typeof BlockSchema>;
export type BlockList = z.infer<typeof BlockListSchema>;
export type Wallet = z.infer<typeof WalletSchema>;
export type SubmitTransactionInput = z.infer<typeof SubmitTransactionBody>;
export type SubmitTransactionResult = z.infer<typeof SubmitTransactionResponseSchema>;
export type Transaction = z.infer<typeof TransactionSchema>;
export type ContactInput = z.infer<typeof ContactRequestBody>;
