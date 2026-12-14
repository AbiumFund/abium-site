# Abium — сайт, документация и API-шлюз

Монорепозиторий сайта платформы распределённого реестра Abium (расчётная единица ABM).

- `apps/web` — сайт на Next.js (App Router, TypeScript, Tailwind CSS): главная, «Кто мы», документация, справочник API, статус testnet, 404.
- `apps/api` — API-шлюз на Fastify + zod: OpenAPI (`/openapi.json`), Swagger UI (`/docs`), адаптеры ноды `mock`/`http`.
- `packages/api-client` — типизированный клиент, сгенерированный из OpenAPI.
- `docs-content` — тексты документации в Markdown.

## Публичная версия

Сайт: **https://abiumfund.github.io/abium-site/** — собирается и публикуется GitHub Actions (`.github/workflows/pages.yml`) при каждом push в `main`.

GitHub Pages отдаёт только статические файлы, поэтому API-шлюз там не работает. Пока API не развёрнут, страница статуса считает демо-данные прямо в браузере, а форма обратной связи предлагает написать через GitHub. Чтобы подключить API: разверните `apps/api` (например, по `render.yaml` на Render или через Docker на своём сервере) и задайте адрес в переменной репозитория `API_URL`.

## Быстрый старт

```bash
npm install
npm run dev        # сайт: http://localhost:3000, API: http://localhost:4000
```

Через Docker: `docker compose up --build`.

## Скрипты

`npm run build`, `npm test` (55 тестов API), `npm run typecheck`, `npm run lint`, `npm run openapi` (пересобрать спецификацию и типы клиента).

## Эндпоинты `/api/v1`

`GET /health`, `GET /network/status`, `GET /blocks`, `GET /blocks/latest`, `GET /blocks/{height}`, `GET /wallets/{address}`, `POST /transactions`, `GET /transactions/{hash}`, `POST /contact`.

## Подключение реальной ноды

`NODE_CLIENT=http` и `NODE_RPC_URL=<адрес RPC ноды>`. Ожидаемый формат RPC описан в `apps/api/src/adapters/http-node-client.ts`.

## Допущения

- Формат адреса `abm1` + 40 hex, хэши BLAKE3 (64 hex), 1 ABM = 10^8 базовых единиц — до сверки с нодой.
- Без ноды API отдаёт демо-данные (`demo: true`), это видно на странице статуса.
- Почта команды — заглушка `team@abium.example` (TODO).

## Важно

ABM — расчётная единица внутри сети, а не платёжное средство и не инвестиционный инструмент. Testnet-ABM не имеют денежной ценности.

## Лицензия

MIT
