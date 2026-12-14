---
title: Быстрый старт testnet
description: Первые запросы к API-шлюзу Abium.
---

# Быстрый старт testnet

Сайт и внешние системы работают с сетью через **API-шлюз** (`/api/v1`). Пока нода не подключена к публичному шлюзу, он возвращает демо-данные с пометкой `demo: true`.

## 1. Запустите шлюз локально

```bash
git clone https://github.com/AbiumFund/abium-site.git
cd abium-site
npm install
npm run dev
```

API будет доступен на `http://localhost:4000`, интерактивная документация — на `http://localhost:4000/docs`.

## 2. Проверьте состояние сети

```bash
curl http://localhost:4000/api/v1/network/status
```

В ответе — высота блока, число узлов, версия протокола и режим `testnet`.

## 3. Посмотрите последний блок

```bash
curl http://localhost:4000/api/v1/blocks/latest
```

## 4. Узнайте баланс адреса

```bash
curl http://localhost:4000/api/v1/wallets/abm1f3a9c2d4e5b6a7980123456789abcdef01234567
```

Адрес — префикс `abm1` и 40 шестнадцатеричных символов.

## Доступ к закрытому testnet

Подключение собственного узла к закрытому testnet — по заявке. Инструкции по запуску ноды выдаются участникам вместе с доступом.

> Testnet-ABM не имеют денежной ценности и используются только для проверки работы сети.
