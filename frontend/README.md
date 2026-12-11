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

`src/api/auth.ts` работает с реальными маршрутами `/api/auth/*`. В `localStorage`
хранится только JWT; профиль пользователя восстанавливается через `GET /api/auth/me`
после перезагрузки. Для входа нужен backend с выполненным seed.

Демо-аккаунты после `yarn workspace backend db:seed`:

- `student` / `student123` — студент;
- `admin` / `admin123` — студсовет.

Все страницы работают через реальный API: `/booking` использует `/api/machines` и
`/api/slots`, `/my` — `/api/bookings/*` и `/api/notifications`, `/admin` —
`/api/admin/*`. Моков и временного слоя сессии в `src/api` больше нет.

`/my` показывает только будущие активные брони и уведомления об отмене. Даты и
прошедшие слоты считаются по часовому поясу общежития `Asia/Yekaterinburg`, а не
по зоне браузера.

Для GitHub Pages используется `build:pages` с `base=/laundry-booking/`, а workflow
копирует `index.html` в `404.html` для прямых ссылок SPA. Демо-стенд:
`https://dnslm.github.io/laundry-booking/`.

## Страницы

- `/login` и `/register` — готовы, работают через auth-API.
- `/booking` — готова, работает через booking-API.
- `/my` — готова, работает через booking-API.
- `/admin` — готова, работает через admin-API.
