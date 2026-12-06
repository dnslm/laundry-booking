# Backend

Серверная часть на Node.js, Express, TypeScript и Prisma с SQLite.

## Что уже есть

- `GET /api/health` — проверка доступности, ответ `{ "status": "ok" }`.
- Prisma-схема, миграция и SQLite-база.
- Регистрация, вход и получение текущего пользователя:
  - `POST /api/auth/register`
  - `POST /api/auth/login`
  - `GET /api/auth/me`
- JWT на 24 часа и bcrypt-хэши паролей.
- `requireAuth` и `requireRole` для защищённых маршрутов.
- Единый формат ошибок `{ error: { code, message, field?, fields? } }`.
- JSON body parser и CORS.
- Скрипты `dev`, `typecheck`, `build` и `start`.

## Чего пока нет

Seed, бронирования, админ-API и тесты backend. Пока эти модули не реализованы,
часть frontend работает на моках. Для регистрации в базе должно быть общежитие:
его создаст seed.

## Запуск

Из корня проекта:

```bash
cp backend/.env.example backend/.env
yarn workspace backend db:migrate
yarn workspace backend dev
```

По умолчанию сервер доступен на `http://localhost:3000`:

```bash
curl http://localhost:3000/api/health
```

Переменные окружения читаются из `backend/.env`. Файл `.env.example` — шаблон,
настоящий `.env` в git не попадает. `JWT_SECRET` обязателен.

## Проверки

```bash
yarn workspace backend typecheck
yarn workspace backend build
```
