/** Версия сервиса (синхронизируйте с package.json при релизе). */
export const SERVICE_VERSION = '0.1.0';
/** Мажорная версия публичного API. Изменение формата ответов — только в новой версии. */
export const API_VERSION = 'v1' as const;
export const API_PREFIX = `/api/${API_VERSION}`;
