import type { FastifyError, FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import {
  hasZodFastifySchemaValidationErrors,
  isResponseSerializationError,
} from 'fastify-type-provider-zod';

/** Машиночитаемые коды ошибок API. Стабильны в пределах мажорной версии API. */
export const ErrorCode = {
  VALIDATION_ERROR: 'VALIDATION_ERROR',
  ROUTE_NOT_FOUND: 'ROUTE_NOT_FOUND',
  BLOCK_NOT_FOUND: 'BLOCK_NOT_FOUND',
  TX_NOT_FOUND: 'TX_NOT_FOUND',
  TX_ALREADY_EXISTS: 'TX_ALREADY_EXISTS',
  FEE_LIMIT_EXCEEDED: 'FEE_LIMIT_EXCEEDED',
  INSUFFICIENT_FUNDS: 'INSUFFICIENT_FUNDS',
  PAYLOAD_TOO_LARGE: 'PAYLOAD_TOO_LARGE',
  UNSUPPORTED_MEDIA_TYPE: 'UNSUPPORTED_MEDIA_TYPE',
  RATE_LIMITED: 'RATE_LIMITED',
  NODE_UNAVAILABLE: 'NODE_UNAVAILABLE',
  INTERNAL_ERROR: 'INTERNAL_ERROR',
} as const;

export type ErrorCode = (typeof ErrorCode)[keyof typeof ErrorCode];

export type ErrorDetail = { path: string; message: string };

export class AppError extends Error {
  constructor(
    public readonly statusCode: number,
    public readonly code: ErrorCode,
    message: string,
    public readonly details?: ErrorDetail[],
  ) {
    super(message);
    this.name = 'AppError';
  }
}

export const errors = {
  blockNotFound: (height: number) =>
    new AppError(404, ErrorCode.BLOCK_NOT_FOUND, `Блок с высотой ${height} не найден.`),
  txNotFound: (hash: string) =>
    new AppError(404, ErrorCode.TX_NOT_FOUND, `Транзакция ${hash} не найдена.`),
  txAlreadyExists: (hash: string) =>
    new AppError(409, ErrorCode.TX_ALREADY_EXISTS, `Транзакция ${hash} уже была отправлена.`),
  feeLimitExceeded: (message: string) =>
    new AppError(422, ErrorCode.FEE_LIMIT_EXCEEDED, message),
  insufficientFunds: () =>
    new AppError(
      422,
      ErrorCode.INSUFFICIENT_FUNDS,
      'Недостаточно средств на адресе отправителя с учётом комиссии.',
    ),
  nodeUnavailable: (reason?: string) =>
    new AppError(
      503,
      ErrorCode.NODE_UNAVAILABLE,
      reason
        ? `Нода Abium недоступна: ${reason}`
        : 'Нода Abium временно недоступна. Повторите запрос позже.',
    ),
};

export type ErrorBody = {
  error: {
    code: ErrorCode;
    message: string;
    details?: ErrorDetail[];
    requestId: string;
  };
};

function body(
  request: FastifyRequest,
  code: ErrorCode,
  message: string,
  details?: ErrorDetail[],
): ErrorBody {
  return {
    error: {
      code,
      message,
      ...(details && details.length > 0 ? { details } : {}),
      requestId: request.id,
    },
  };
}

const PART_LABELS: Record<string, string> = {
  body: 'тело запроса',
  querystring: 'параметры строки запроса',
  params: 'параметры пути',
  headers: 'заголовки',
};

export function registerErrorHandlers(app: FastifyInstance): void {
  app.setNotFoundHandler((request, reply) => {
    void reply
      .code(404)
      .send(
        body(
          request,
          ErrorCode.ROUTE_NOT_FOUND,
          `Маршрут ${request.method} ${request.url.split('?')[0]} не найден.`,
        ),
      );
  });

  app.setErrorHandler((error: FastifyError, request: FastifyRequest, reply: FastifyReply) => {
    if (error instanceof AppError) {
      if (error.statusCode >= 500) request.log.error({ err: error }, error.message);
      return reply
        .code(error.statusCode)
        .send(body(request, error.code, error.message, error.details));
    }

    if (hasZodFastifySchemaValidationErrors(error)) {
      const part = PART_LABELS[error.validationContext ?? ''] ?? 'запрос';
      const details: ErrorDetail[] = error.validation.map((issue) => ({
        path: issue.instancePath.replace(/^\//, '').replaceAll('/', '.') || '(корень)',
        message: issue.message ?? 'Некорректное значение',
      }));
      return reply
        .code(400)
        .send(
          body(request, ErrorCode.VALIDATION_ERROR, `Некорректные данные: ${part}.`, details),
        );
    }

    if (isResponseSerializationError(error)) {
      request.log.error({ err: error, issues: error.cause.issues }, 'Ответ не прошёл валидацию схемы');
      return reply
        .code(500)
        .send(body(request, ErrorCode.INTERNAL_ERROR, 'Внутренняя ошибка сервиса.'));
    }

    const status = error.statusCode ?? 500;

    if (status === 429) {
      return reply
        .code(429)
        .send(
          body(
            request,
            ErrorCode.RATE_LIMITED,
            'Слишком много запросов. Подождите немного и повторите попытку.',
          ),
        );
    }
    if (status === 413) {
      return reply
        .code(413)
        .send(body(request, ErrorCode.PAYLOAD_TOO_LARGE, 'Слишком большой размер запроса.'));
    }
    if (status === 415) {
      return reply
        .code(415)
        .send(
          body(
            request,
            ErrorCode.UNSUPPORTED_MEDIA_TYPE,
            'Неподдерживаемый формат данных. Используйте application/json.',
          ),
        );
    }
    if (status >= 400 && status < 500) {
      // Например, некорректный JSON в теле запроса.
      return reply
        .code(status)
        .send(
          body(
            request,
            ErrorCode.VALIDATION_ERROR,
            error.code === 'FST_ERR_CTP_INVALID_JSON_BODY' ||
              error.code === 'FST_ERR_CTP_EMPTY_JSON_BODY'
              ? 'Тело запроса не является корректным JSON.'
              : 'Некорректный запрос.',
          ),
        );
    }

    request.log.error({ err: error }, 'Необработанная ошибка');
    return reply
      .code(500)
      .send(body(request, ErrorCode.INTERNAL_ERROR, 'Внутренняя ошибка сервиса.'));
  });
}
