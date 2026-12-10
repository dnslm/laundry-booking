# Laundry Booking

Веб-приложение для бронирования стиральных машин в общежитии. Учебный командный проект по веб-разработке.

## Статус проекта

Backend и все экраны собраны, фронтенд работает через реальный API. Что готово:

- регистрация, вход и восстановление сессии через JWT;
- сетка слотов и правила бронирования на сервере;
- создание и отмена брони, лимит 3 брони в неделю, защита от двойного слота и пересекающихся броней;
- «Мои брони» и админка;
- админ-API: статус машинок и все брони общежития;
- seed: демо-общежитие, 4 машинки и два демо-аккаунта;
- 64 backend-теста и 51 frontend-тест, CI-джоб `check`.

Что осталось:

- настроить демо-деплой GitHub Pages + Render Free;
- подготовить материалы защиты.

Актуальные задачи и роли — в [AGENTS.md](AGENTS.md) и GitHub issues.

## Возможности

- Регистрация и авторизация по логину и паролю.
- Просмотр машинок и слотов на 7 дней вперёд.
- Создание и отмена собственных броней, запрет пересекающихся броней.
- Просмотр своих активных броней: `/my` показывает только будущие брони.
- Администратор меняет статус машинок и отменяет любые брони.
- Разделение доступа по ролям `student` и `admin`.

## Технологический стек

- **Frontend:** React, TypeScript, Vite, React Router, CSS Modules, Golos Text.
- **Backend:** Node.js, Express, TypeScript, zod.
- **База данных:** SQLite.
- **ORM:** Prisma.
- **Тесты:** Vitest, Supertest.
- **Качество кода:** ESLint, Prettier, Husky, lint-staged.
- **CI:** GitHub Actions, job `check`.
- **Пакеты:** Yarn 4, workspaces `backend` и `frontend`.

## Структура проекта

```text
backend/   Express, Prisma, SQLite, auth, bookings, admin, seed
frontend/  React SPA
docs/      контракт API, данные, тест-план, сценарий демо
```

## Требования

- Node.js версии, указанной в `.nvmrc`.
- Corepack.
- Git.

## Установка

```bash
git clone <ссылка-на-репозиторий>
cd laundry-booking

corepack enable
yarn install
```

## Переменные окружения

```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```

В `backend/.env` обязателен `JWT_SECRET`, `DATABASE_URL` по умолчанию указывает на SQLite-файл. В `frontend/.env` укажите `VITE_API_URL=http://localhost:3000`.

## База данных и seed

```bash
yarn workspace backend db:migrate
yarn workspace backend db:seed
```

Seed создаёт демо-общежитие, четыре машинки по одной на этаж и демо-аккаунты:

- `student` / `student123` — студент;
- `admin` / `admin123` — студсовет.

Это вымышленные данные только для локальной разработки и демонстрации.

## Запуск

Backend:

```bash
yarn workspace backend dev
```

Frontend:

```bash
yarn dev
```

Проверка backend: `GET http://localhost:3000/api/health` → `{ "status": "ok" }`.

## Основные команды

| Команда                      | Назначение                            |
| ---------------------------- | ------------------------------------- |
| `yarn dev`                   | Запуск frontend                       |
| `yarn dev:network`           | Frontend с доступом из локальной сети |
| `yarn workspace backend dev` | Запуск backend                        |
| `yarn lint`                  | Проверка ESLint                       |
| `yarn lint:fix`              | ESLint с автоисправлением             |
| `yarn format`                | Форматирование Prettier               |
| `yarn format:check`          | Проверка форматирования               |
| `yarn types`                 | Проверка TypeScript                   |
| `yarn tests`                 | Тесты frontend и backend              |
| `yarn build:all`             | Сборка всех workspace                 |

Перед PR должны проходить `yarn lint`, `yarn format:check`, `yarn types`, `yarn tests` и `yarn build:all`.

## Документация

- [Контракт API](docs/api.md)
- [Модель данных](docs/data.md)
- [План тестирования](docs/test-plan.md)
- [Сценарий демонстрации](docs/demo-scenario.md)
- [Открытые вопросы](docs/open-questions.md)
- [Правила командной работы](CONTRIBUTING.md)

## Командная разработка

Работа ведётся в отдельных ветках и через Pull Request. Одна задача — одна ветка и один небольшой PR. Перед слиянием изменения проверяются участниками команды.

Роли и зоны ответственности описаны в [AGENTS.md](AGENTS.md).
