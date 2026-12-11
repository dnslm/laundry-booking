# Backend

Серверная часть на Node.js, Express, TypeScript и Prisma с SQLite.

## Что уже есть

- `GET /api/health` — проверка доступности.
- Prisma-схема, миграция и SQLite-база.
- Регистрация, вход и текущий пользователь:
  - `POST /api/auth/register`
  - `POST /api/auth/login`
  - `GET /api/auth/me`
- JWT на 24 часа и bcrypt-хэши паролей.
- `requireAuth` и `requireRole` для защищённых маршрутов.
- Бронирование:
  - `GET /api/machines`
  - `GET /api/slots?date=YYYY-MM-DD`
  - `POST /api/bookings`
  - `DELETE /api/bookings/:id`
  - `GET /api/bookings/my`
- Админ-API:
  - `GET /api/admin/machines`
  - `PATCH /api/admin/machines/:id` — при статусе `broken` отменяет будущие брони и создаёт уведомления
  - `GET /api/admin/bookings`
  - `DELETE /api/bookings/:id` — администратор может отменить любую бронь и указать причину.
- Уведомления:
  - `GET /api/notifications`
  - `PATCH /api/notifications/read`
- Правила: окно 7 дней, лимит 3 брони в неделю, отмена за 120 минут, защита от двойного слота и пересекающихся броней одного пользователя (`BOOKING_OVERLAP`).
- Уникальные индексы `(machineId, date, start)` и `(userId, date, start)` защищают от гонок на уровне БД.
- Единый формат ошибок `{ error: { code, message, field?, fields? } }`.
- Seed с демо-общежитием, четырьмя машинками на этажах 2–5 и двумя демо-аккаунтами.
- 70 тестов на реальной тестовой SQLite.
- Скрипты `dev`, `typecheck`, `test`, `build`, `start`, `db:*`.

## Ограничения

Демо-API работает на Render Free: `https://laundry-api-70ji.onrender.com`.
На Render Free SQLite живёт на временном диске: после сна или рестарта миграции
и seed выполняются заново, а созданные брони теряются.

## Запуск

Из корня проекта:

```bash
cp backend/.env.example backend/.env
yarn workspace backend db:migrate
yarn workspace backend db:seed
yarn workspace backend dev
```

По умолчанию сервер доступен на `http://localhost:3000`:

```bash
curl http://localhost:3000/api/health
```

Переменные окружения читаются из `backend/.env`. Файл `.env.example` — шаблон,
настоящий `.env` в git не попадает. `JWT_SECRET` обязателен.

## Seed

`yarn workspace backend db:seed` создаёт демо-общежитие, четыре машинки на этажах
2–5 и двух демо-пользователей. Повторный запуск не создаёт дубликаты и
возвращает демо-аккаунтам правильные роли и этажи.

- `student` / `student123` — студент.
- `admin` / `admin123` — студсовет.

Это вымышленные данные для локальной разработки и демонстрации.

## Проверки

```bash
yarn workspace backend typecheck
yarn workspace backend test
yarn workspace backend build
```

`yarn workspace backend test` поднимает тестовую SQLite-базу, прогоняет тесты и удаляет её.
