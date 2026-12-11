# Laundry Booking

Веб-приложение для бронирования стиральных машин в общежитии. Учебный командный проект по веб-разработке.

## Статус проекта

Backend и все экраны собраны, фронтенд работает через реальный API. Что готово:

- регистрация, вход и восстановление сессии через JWT;
- сетка слотов и правила бронирования на сервере;
- создание и отмена брони, лимит 3 брони в неделю, защита от двойного слота и пересекающихся броней на уровне БД;
- «Мои брони», уведомления об отмене и админка;
- админ-API: статус машинок, все брони общежития, автоматическая отмена будущих броней при поломке;
- seed: демо-общежитие, 4 машинки на этажах 2–5 и два демо-аккаунта;
- 70 backend-тестов и 57 frontend-тестов, CI-джоб `check`;
- workflow деплоя GitHub Pages + Render Free.

Что осталось:

- подготовить материалы защиты.

Демо-стенд: [dnslm.github.io/laundry-booking](https://dnslm.github.io/laundry-booking/), API: [laundry-api-70ji.onrender.com](https://laundry-api-70ji.onrender.com/api/health).

Актуальные задачи и роли — в [AGENTS.md](AGENTS.md) и GitHub issues.

## Возможности

- Регистрация и авторизация по логину и паролю.
- Просмотр машинок и слотов на 7 дней вперёд.
- Создание и отмена собственных броней, запрет пересекающихся броней.
- Просмотр своих активных броней: `/my` показывает только будущие брони.
- Уведомления, если бронь отменил администратор или сервер из-за поломки машинки.
- Администратор меняет статус машинок и отменяет любые брони. При поломке будущие брони отменяются автоматически.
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

Seed создаёт демо-общежитие, четыре машинки на этажах 2–5 и демо-аккаунты:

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

## Демо-деплой (GitHub Pages + Render Free)

Демонстрационный стенд состоит из двух частей: frontend публикуется на GitHub Pages
workflow `.github/workflows/deploy.yml`, backend работает на Render Free.

- **Frontend:** https://dnslm.github.io/laundry-booking/
- **API:** https://laundry-api-70ji.onrender.com

Workflow `Deploy` уже успешно прошёл на `main`, а демо-сценарий проверен на стенде:
вход, список машинок, бронь, отмена и админские запросы. Прямой заход на
`/laundry-booking/my` отдаёт SPA через `404.html`.

Это демо-вариант, а не production. На Render Free SQLite лежит в эфемерном хранилище:
данные теряются после сна, рестарта или нового деплоя и возвращаются к состоянию после
seed. Первый запрос после сна может ждать около минуты.

### 1. Backend на Render

1. Создайте Web Service из этого репозитория.
2. Root Directory — корень репозитория, не `backend`: нужны Yarn workspaces.
3. Build Command:

   ```bash
   corepack enable && yarn install --immutable && yarn workspace backend build
   ```

4. Start Command:

   ```bash
   yarn workspace backend db:deploy && yarn workspace backend db:seed && yarn workspace backend start
   ```

5. Environment variables:
   - `NODE_VERSION=22`
   - `JWT_SECRET=<длинная случайная строка>`
   - `DATABASE_URL=file:./dev.db`
   - `COREPACK_ENABLE_DOWNLOAD_PROMPT=0`
6. Health Check Path: `/api/health`.

Миграции и seed выполняются в Start Command, а не в сборке: файловая система на Free
эфемерная, и `dev.db`, созданный на этапе сборки, до рантайма не доживает. `db:deploy`
применяет миграции, `db:seed` идемпотентно создаёт демо-общежитие, 4 машинки и аккаунты
`student` / `student123`, `admin` / `admin123`. Поэтому после каждого холодного старта
база снова содержит демо-данные, но не брони, созданные ранее.

После создания сервиса скопируйте его URL в переменную `VITE_API_URL`.
Текущий демо-сервис: `https://laundry-api-70ji.onrender.com`.

### 2. Frontend на GitHub Pages

1. В настройках репозитория откройте `Settings → Pages → Build and deployment`
   и выберите источник **GitHub Actions**.
2. В `Settings → Secrets and variables → Actions → Variables` создайте переменную
   `VITE_API_URL` со значением URL backend из шага 1. Это не секрет: URL попадает
   в собранный бандл.
3. Сделайте push в `main` или запустите workflow `Deploy` вручную
   (`Actions → Deploy → Run workflow`).

Сайт публикуется по адресу `https://dnslm.github.io/laundry-booking/`.
Сборка идёт с `base=/laundry-booking/` через скрипт `frontend` → `build:pages`;
роутер получает тот же префикс без завершающего слэша, поэтому прямые ссылки вида
`/laundry-booking/my` работают вместе с `404.html`-fallback.
Если репозиторий переименован, поменяйте base в `frontend/package.json`.

Перед публикацией workflow прогоняет `yarn lint` и `yarn tests`, чтобы сломанный `main`
не попал на стенд. Если переменная `VITE_API_URL` не задана, сборка падает с понятной
ошибкой, а не собирает бандл с относительным `/api`.

После публикации проверьте не только главную, но и прямой заход на
`/laundry-booking/my` с перезагрузкой страницы.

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
