# Frontend

React + TypeScript + Vite. Роутинг на React Router, стили в CSS Modules, без UI-библиотек.
Шрифт Golos Text подключён локально через `@fontsource/golos-text`.

## Запуск

Из корня репозитория:

```bash
yarn install
yarn workspace frontend dev
```

Приложение откроется на `http://localhost:5173`. Перед запуском скопируйте
`frontend/.env.example` в `frontend/.env`, если нужен свой `VITE_API_URL`.

## Команды

| Команда                              | Что делает                |
| ------------------------------------ | ------------------------- |
| `yarn workspace frontend dev`        | dev-сервер с HMR          |
| `yarn workspace frontend typecheck`  | проверка типов            |
| `yarn workspace frontend test`       | unit-тесты (Vitest)       |
| `yarn workspace frontend test:watch` | unit-тесты в режиме watch |
| `yarn workspace frontend build`      | production-сборка         |
| `yarn workspace frontend preview`    | просмотр сборки           |

## Авторизация

`src/api/auth.ts` работает с реальными маршрутами `/api/auth/*`. JWT и профиль
пользователя хранятся в `localStorage`. Для входа нужен backend с выполненным seed.

Демо-аккаунты после `yarn workspace backend db:seed`:

- `student` / `student123` — студент;
- `admin` / `admin123` — студсовет.

Страницы `/booking`, `/my` и `/admin` пока используют моки для машинок и броней.
Они берут id и роль пользователя из реальной auth-сессии. После подключения
booking- и admin-API моки будут удалены.

## Страницы

- `/login` и `/register` — готовы.
- `/booking`, `/my`, `/admin` — временные заглушки до этапа 2.
