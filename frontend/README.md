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

Страницы `/booking` и `/my` пока используют моки для машинок и броней.
Админка `/admin` уже работает через реальный `/api/admin/*`. Моки берут id и роль
пользователя из auth-сессии; после перехода `/booking` и `/my` на API файлы
`api/mocks.ts` и временный `api/session.ts` удаляются.

## Страницы

- `/login` и `/register` — готовы, работают через auth-API.
- `/booking` и `/my` — готовы, ждут переключения с моков на API.
- `/admin` — готова, работает через admin-API.
