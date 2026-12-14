/**
 * Пост-обработка спецификации OpenAPI:
 *  • русские описания ответов вместо «Default Response»;
 *  • удаление неиспользуемых схем (zod-провайдер создаёт пары Input/Output);
 *  • схемы запросов без суффикса «Input», если одноимённой выходной схемы нет.
 */

const RESPONSE_DESCRIPTIONS: Record<string, string> = {
  '200': 'Успешный ответ',
  '201': 'Создано',
  '202': 'Принято в обработку',
  '400': 'Ошибка валидации запроса',
  '404': 'Объект не найден',
  '409': 'Конфликт: объект уже существует',
  '422': 'Запрос отклонён правилами сети',
  '429': 'Превышен лимит запросов',
  '500': 'Внутренняя ошибка сервиса',
  '503': 'Нода недоступна',
};

type Json = Record<string, unknown>;

function collectRefs(value: unknown, refs: Set<string>): void {
  if (Array.isArray(value)) {
    for (const item of value) collectRefs(item, refs);
    return;
  }
  if (value && typeof value === 'object') {
    for (const [key, inner] of Object.entries(value)) {
      if (key === '$ref' && typeof inner === 'string') refs.add(inner.replace('#/components/schemas/', ''));
      else collectRefs(inner, refs);
    }
  }
}

function renameRefs(value: unknown, from: string, to: string): void {
  if (Array.isArray(value)) {
    for (const item of value) renameRefs(item, from, to);
    return;
  }
  if (value && typeof value === 'object') {
    const obj = value as Json;
    for (const [key, inner] of Object.entries(obj)) {
      if (key === '$ref' && inner === `#/components/schemas/${from}`) obj[key] = `#/components/schemas/${to}`;
      else renameRefs(inner, from, to);
    }
  }
}

export function polishOpenApi<T extends Json>(document: T): T {
  const paths = (document.paths ?? {}) as Record<string, Record<string, Json>>;

  for (const operations of Object.values(paths)) {
    for (const operation of Object.values(operations)) {
      const responses = (operation.responses ?? {}) as Record<string, Json>;
      for (const [status, response] of Object.entries(responses)) {
        if (!response.description || response.description === 'Default Response') {
          response.description = RESPONSE_DESCRIPTIONS[status] ?? 'Ответ';
        }
      }
    }
  }

  const components = document.components as { schemas?: Record<string, unknown> } | undefined;
  const schemas = components?.schemas;
  if (!schemas) return document;

  // Транзитивно собираем используемые схемы.
  const used = new Set<string>();
  collectRefs(paths, used);
  let frontier = [...used];
  while (frontier.length > 0) {
    const next = new Set<string>();
    for (const name of frontier) collectRefs(schemas[name], next);
    frontier = [...next].filter((name) => !used.has(name));
    for (const name of frontier) used.add(name);
  }
  for (const name of Object.keys(schemas)) {
    if (!used.has(name)) delete schemas[name];
  }

  for (const name of Object.keys(schemas)) {
    if (!name.endsWith('Input')) continue;
    const base = name.slice(0, -'Input'.length);
    if (schemas[base]) continue;
    schemas[base] = schemas[name];
    delete schemas[name];
    renameRefs(document, name, base);
  }

  return document;
}
