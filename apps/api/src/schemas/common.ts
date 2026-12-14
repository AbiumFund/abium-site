import { z } from 'zod';

/**
 * Форматы данных сети Abium.
 *
 * Допущение (TODO: сверить с реализацией ноды):
 *  • адрес — префикс `abm1` и 40 шестнадцатеричных символов
 *    (20 байт BLAKE3-хэша публичного ключа Ed25519);
 *  • хэш блока или транзакции — 64 шестнадцатеричных символа (BLAKE3-256);
 *  • суммы передаются строкой в базовых единицах, 1 ABM = 10^8 базовых единиц.
 */
export const ADDRESS_PATTERN = /^abm1[0-9a-f]{40}$/;
export const HASH_PATTERN = /^[0-9a-f]{64}$/;
export const PUBLIC_KEY_PATTERN = /^[0-9a-f]{64}$/;
export const SIGNATURE_PATTERN = /^[0-9a-f]{128}$/;
export const ABM_DECIMALS = 8;
export const ABM_UNIT = 'ABM';

export const AddressSchema = z
  .string()
  .trim()
  .toLowerCase()
  .regex(ADDRESS_PATTERN, {
    error: 'Адрес должен начинаться с «abm1» и содержать 40 шестнадцатеричных символов.',
  })
  .meta({
    description: 'Адрес в сети Abium: `abm1` + 40 hex-символов.',
    example: 'abm1f3a9c2d4e5b6a7980123456789abcdef01234567',
  });

export const HashSchema = z
  .string()
  .trim()
  .toLowerCase()
  .regex(HASH_PATTERN, { error: 'Хэш должен состоять из 64 шестнадцатеричных символов.' })
  .meta({
    description: 'BLAKE3-хэш (64 hex-символа).',
    example: '6437b3ac38465133ffb63b75273a8db548c558465d79db03fd359c6cd5bd9d85',
  });

export const AmountSchema = z
  .string()
  .regex(/^\d{1,30}$/, { error: 'Сумма передаётся строкой из цифр в базовых единицах ABM.' })
  .meta({
    description: 'Сумма в базовых единицах (1 ABM = 100 000 000 базовых единиц).',
    example: '150000000',
  });

export const HeightSchema = z.coerce
  .number({ error: 'Высота блока должна быть целым числом.' })
  .int({ error: 'Высота блока должна быть целым числом.' })
  .min(0, { error: 'Высота блока не может быть отрицательной.' })
  .max(Number.MAX_SAFE_INTEGER)
  .meta({ description: 'Высота блока.', example: 1024 });

export const DemoFlagSchema = z
  .boolean()
  .meta({ description: '`true`, если данные получены от демо-адаптера, а не от реальной ноды.' });

export const ErrorResponseSchema = z
  .object({
    error: z.object({
      code: z.string().meta({ description: 'Машиночитаемый код ошибки.', example: 'VALIDATION_ERROR' }),
      message: z.string().meta({ description: 'Описание ошибки на русском языке.' }),
      details: z
        .array(z.object({ path: z.string(), message: z.string() }))
        .optional()
        .meta({ description: 'Подробности по полям (для ошибок валидации).' }),
      requestId: z.string().meta({ description: 'Идентификатор запроса для обращения в поддержку.' }),
    }),
  })
  .meta({ id: 'ErrorResponse', description: 'Единый формат ошибки API.' });

/** Форматирует сумму из базовых единиц в человекочитаемый вид: `150000000` → `1.50000000`. */
export function formatAbm(baseUnits: bigint): string {
  const negative = baseUnits < 0n;
  const abs = negative ? -baseUnits : baseUnits;
  const divisor = 10n ** BigInt(ABM_DECIMALS);
  const whole = abs / divisor;
  const fraction = (abs % divisor).toString().padStart(ABM_DECIMALS, '0');
  return `${negative ? '-' : ''}${whole}.${fraction}`;
}

/** Набор стандартных ответов с ошибками для описания маршрутов. */
export const errorResponses = {
  400: ErrorResponseSchema,
  429: ErrorResponseSchema,
  500: ErrorResponseSchema,
  503: ErrorResponseSchema,
} as const;
