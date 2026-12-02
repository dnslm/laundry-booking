# Backend

Серверная часть Laundry Booking.

## Технологии

- Node.js
- Express 5
- TypeScript
- PostgreSQL 17
- Prisma 6
- Zod
- JWT и bcryptjs

## Настройка

1. Установите зависимости из корня проекта:

   ```bash
   yarn install
   ```

2. Создайте `backend/.env` на основе `backend/.env.example`.

3. Заполните переменные окружения:

   - `PORT` — порт сервера (по умолчанию `3000`).
   - `DATABASE_URL` — строка подключения к PostgreSQL.
   - `JWT_SECRET` — секрет для подписи JWT.
   - `DEMO_STUDENT_PASSWORD` — пароль демо-студента.
   - `DEMO_ADMIN_PASSWORD` — пароль демо-администратора.

   Не добавляйте `.env` и реальные секреты в Git.

## База данных

Примените существующие миграции:

```bash
node ./node_modules/prisma/build/index.js migrate deploy --schema backend/prisma/schema.prisma
```

Для создания новой миграции при разработке:

```bash
node ./node_modules/prisma/build/index.js migrate dev --name имя_миграции --schema backend/prisma/schema.prisma
```

## Демо-данные

Заполните базу тестовыми данными:

```bash
yarn workspace backend db:seed
```

Seed создаёт общежитие, четыре стиральные машины, демо-студента и демо-администратора. Повторный запуск обновляет демо-пользователей и не создаёт дубликаты.

## Запуск

Из корня проекта:

```bash
yarn workspace backend dev
```

Сервер по умолчанию доступен по адресу `http://localhost:3000`.

Проверка состояния:

```text
GET http://localhost:3000/api/health
```

## Проверки

```bash
yarn workspace backend typecheck
yarn workspace backend build
```

## Структура

- `src/modules/auth` — регистрация, вход и авторизация.
- `src/modules/bookings` — расписание и бронирования.
- `src/modules/admin` — административные операции.
- `src/middleware` — проверка авторизации и обработка ошибок.
- `src/lib` — подключение Prisma.
- `prisma/schema.prisma` — схема базы данных.
- `prisma/migrations` — миграции.
- `prisma/seed.ts` — демо-данные.
