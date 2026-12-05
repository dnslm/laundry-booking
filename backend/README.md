# Backend

Каркас серверной части на Node.js, Express и TypeScript.

## Что уже есть

- `GET /api/health` — проверка доступности, ответ `{ "status": "ok" }`.
- Общий обработчик ошибок, включая ошибки валидации Zod.
- JSON body parser и CORS.
- Скрипты `dev`, `typecheck`, `build` и `start`.

## Чего пока нет

Prisma, схема базы данных, миграции, seed, auth, bookings, admin и тесты backend.
Пока эти модули не реализованы, frontend работает на моках.

## Запуск

Из корня проекта:

```bash
yarn workspace backend dev
```

По умолчанию сервер доступен на `http://localhost:3000`:

```bash
curl http://localhost:3000/api/health
```

Переменные окружения читаются из `backend/.env`. Файл `.env.example` — шаблон,
настоящий `.env` в git не попадает.

## Проверки

```bash
yarn workspace backend typecheck
yarn workspace backend build
```
