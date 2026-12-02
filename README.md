# Laundry Booking

Веб-приложение для бронирования стиральных машин в общежитии. Учебный командный проект по веб-разработке.

## Возможности

- Регистрация и авторизация пользователей.
- Просмотр стиральных машин и доступных временных слотов.
- Бронирование стиральных машин.
- Просмотр и отмена собственных бронирований.
- Ограничение количества броней и времени отмены.
- Административное управление состоянием машинок.
- Просмотр и отмена бронирований администратором.
- Разделение доступа по ролям.
- Страница 404 и общая навигация.

## Технологический стек

- **Frontend:** React 19, TypeScript, Vite 8, React Router.
- **Backend:** Node.js, Express 5, TypeScript.
- **База данных:** PostgreSQL 17.
- **ORM:** Prisma 6.
- **Валидация:** Zod.
- **Авторизация:** JWT и bcryptjs.
- **Стили:** CSS Modules, CSS-токены, Golos Text.
- **Качество кода:** ESLint, Prettier, Husky, lint-staged.

## Структура проекта

```text
backend/    Серверная часть, Prisma Schema, миграции и seed
frontend/   Клиентское приложение
docs/       API-контракт, модель данных, тест-план и сценарий демонстрации
```

## Требования

- Node.js версии, указанной в `.nvmrc`.
- Corepack.
- PostgreSQL 17.
- Git.

## Установка

```bash
git clone <ссылка-на-репозиторий>
cd laundry-booking

corepack enable
yarn install
```

## Настройка backend

Создай файл `backend/.env` на основе `backend/.env.example` и укажи локальные значения:

- `PORT` — порт backend.
- `DATABASE_URL` — строка подключения к PostgreSQL.
- `JWT_SECRET` — секрет для подписи JWT.
- `DEMO_STUDENT_PASSWORD` — пароль демо-студента.
- `DEMO_ADMIN_PASSWORD` — пароль демо-администратора.

Не добавляй `.env` и реальные секреты в Git.

Применение миграций:

```bash
node ./node_modules/prisma/build/index.js migrate deploy --schema backend/prisma/schema.prisma
```

Для локальной разработки с созданием новых миграций:

```bash
node ./node_modules/prisma/build/index.js migrate dev --name имя_миграции --schema backend/prisma/schema.prisma
```

Создание демо-данных:

```bash
yarn workspace backend db:seed
```

## Запуск приложения

Запусти backend в первом терминале:

```bash
yarn workspace backend dev
```

Запусти frontend во втором терминале:

```bash
yarn dev
```

Backend по умолчанию доступен по адресу `http://localhost:3000`.

Проверка состояния сервера: `http://localhost:3000/api/health`.

Frontend выведет локальный адрес приложения в терминале.

## Основные команды

| Команда                             | Назначение                            |
| ----------------------------------- | ------------------------------------- |
| `yarn dev`                          | Запуск frontend                       |
| `yarn workspace backend dev`        | Запуск backend                        |
| `yarn workspace backend typecheck`  | Проверка TypeScript backend           |
| `yarn workspace frontend typecheck` | Проверка TypeScript frontend          |
| `yarn workspace backend build`      | Сборка backend                        |
| `yarn workspace backend db:seed`    | Заполнение демо-данными               |
| `yarn lint`                         | Проверка ESLint                       |
| `yarn format:check`                 | Проверка форматирования               |
| `yarn types`                        | Проверка TypeScript во всех workspace |

## Документация

- [Контракт API](docs/api.md)
- [Модель данных](docs/data.md)
- [План тестирования](docs/test-plan.md)
- [Сценарий демонстрации](docs/demo-scenario.md)
- [Правила командной работы](CONTRIBUTING.md)

## Обоснование выбора технологий

**React** используется для создания компонентного интерфейса. Компонентный подход позволяет переиспользовать элементы и разделять интерфейс на независимые части.

**Express** выбран для серверной части благодаря простоте создания REST API и middleware. Это позволяет отдельно реализовать авторизацию, проверку прав доступа и обработку ошибок.

**PostgreSQL** подходит для хранения связанных сущностей: пользователей, общежитий, машинок и бронирований. Реляционная модель, внешние ключи и ограничения уникальности помогают поддерживать целостность данных и предотвращать дублирование бронирований.

**Prisma** выбран как ORM для типобезопасной работы с базой данных. Он предоставляет удобный доступ к моделям и связям, управление миграциями и генерацию TypeScript-клиента.

## Командная разработка

Работа ведётся в отдельных ветках и через Pull Request. Перед слиянием изменения проверяются участниками команды.

Правила командной работы описаны в [CONTRIBUTING.md](CONTRIBUTING.md).
