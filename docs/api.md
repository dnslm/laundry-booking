# API

Сначала договариваемся о контракте здесь, потом пишем код.

## Общие правила

- Все маршруты имеют префикс `/api`.
- Защищённые маршруты принимают JWT в заголовке `Authorization: Bearer <token>`.
- Часовой пояс общежития: `Asia/Yekaterinburg`. Даты и время слотов в API — местные календарные значения общежития, а не UTC.
- JWT действует 24 часа. Для MVP refresh-токенов нет.
- Ошибки возвращаются в едином формате:

```ts
interface ApiErrorResponse {
  error: {
    code: string;
    message: string;
    field?: string;
    fields?: Record<string, string>;
  };
}
```

Для ошибки отдельного поля используется `field`, для ошибок валидации нескольких полей — `fields`. Клиент сохраняет эти значения в `ApiError`.

## Шаблон эндпоинта

### `METHOD /path`

- **Кто может:** студент / админ / все
- **Тело запроса:** JSON-пример
- **Ответ:** JSON-пример и HTTP-статус
- **Ошибки:** общий формат `ApiErrorResponse` и HTTP-статусы

## Типы

```ts
type ContactType = 'phone' | 'telegram' | 'vk';
type UserRole = 'student' | 'admin';
type MachineStatus = 'working' | 'broken';
type SlotStatus = 'free' | 'booked' | 'mine';

interface User {
  id: string;
  login: string;
  firstName: string;
  lastName: string;
  room: string;
  contactType: ContactType;
  contactValue: string;
  role: UserRole;
  dormId: string;
}

interface Machine {
  id: string;
  name: string;
  floor: number;
  status: MachineStatus;
  dormId: string;
}

interface Slot {
  machineId: string;
  date: string;
  start: string;
  end: string;
  status: SlotStatus;
}

interface Booking {
  id: string;
  machineId: string;
  machineName: string;
  date: string;
  start: string;
  end: string;
}
```

Пароль и его хэш никогда не входят в `User`.

## Аутентификация

При регистрации сервер обрезает пробелы по краям логина и приводит его к нижнему регистру. Роль нового пользователя всегда `student`; `role` и `dormId` клиент не передаёт. Повтор пароля проверяется на фронтенде и в запрос не входит.

### `POST /api/auth/register`

- **Кто может:** все
- **Тело запроса:**

```json
{
  "login": "student01",
  "firstName": "Анна",
  "lastName": "Иванова",
  "room": "101",
  "contactType": "telegram",
  "contactValue": "@student01",
  "password": "пароль-от-8-символов"
}
```

- **Ответ 201:**

```json
{
  "token": "<jwt>",
  "user": {
    "id": "user-id",
    "login": "student01",
    "firstName": "Анна",
    "lastName": "Иванова",
    "room": "101",
    "contactType": "telegram",
    "contactValue": "@student01",
    "role": "student",
    "dormId": "dorm-id"
  }
}
```

- **Ошибки:** `400` (`VALIDATION_ERROR`), `409` (`LOGIN_TAKEN`, `field: "login"`).

Пароль должен содержать не менее 8 символов. Пароли хранятся только в виде bcrypt-хэша.

### `POST /api/auth/login`

- **Кто может:** все
- **Тело запроса:** `{ "login": "student01", "password": "..." }`
- **Ответ 200:** `{ "token": "<jwt>", "user": User }`
- **Ошибки:** `400` (`VALIDATION_ERROR`), `401` (`INVALID_CREDENTIALS`).

Для несуществующего логина и неверного пароля возвращаются одинаковые статус и сообщение, чтобы не раскрывать наличие аккаунта.

### `GET /api/auth/me`

- **Кто может:** авторизованный пользователь
- **Ответ 200:** `{ "user": User }`
- **Ошибки:** `401` (`UNAUTHORIZED`) — токен отсутствует, недействителен или истёк.

## Бронирование

`date` передаётся как `YYYY-MM-DD`, время — как `HH:mm`. Они обозначают местную дату и время общежития в зоне `Asia/Yekaterinburg`. Серверные проверки текущего дня и срока отмены используют эту зону независимо от временной зоны машины. Слоты считаются из настроек общежития и в БД не хранятся. Моменты времени, если они нужны отдельно от даты и времени слота, хранятся в UTC.

`mine` сервер выставляет сам, по токену текущего пользователя. Слоты машинок со статусом `broken` не возвращаются вообще.

### `GET /api/machines`

- **Кто может:** студент / админ
- **Ответ 200:** `Machine[]`
- **Ошибки:** 401

### `GET /api/slots?date=YYYY-MM-DD`

- **Кто может:** студент / админ
- **Ответ 200:** `Slot[]`, только для работающих машинок
- **Ошибки:** 400 (неверный формат даты), 401

### `POST /api/bookings`

- **Кто может:** студент
- **Тело запроса:** `{ "machineId": "m1", "date": "2026-12-01", "start": "14:00" }`
- **Ответ 201:** `Booking`
- **Ошибки:** 400 (неверные данные, прошлое время, вне окна записи, лимит броней), 401, 404 (машинки нет или она сломана), 409 (слот уже занят)

### `DELETE /api/bookings/:id`

- **Кто может:** студент (свои брони) / админ (любые)
- **Ответ 204:** без тела
- **Ошибки:** 401, 403 (чужая бронь), 404, 409 (поздно отменять)

### `GET /api/bookings/my`

- **Кто может:** студент
- **Ответ 200:** `Booking[]`, только активные (будущие и не отменённые), по возрастанию даты и времени
- **Ошибки:** 401

## Административные маршруты

Точный контракт административных маршрутов будет добавлен после ревью и согласования backend-реализации.

## Коды ошибок

| HTTP | Код                   | Значение                        |
| ---- | --------------------- | ------------------------------- |
| 400  | `VALIDATION_ERROR`    | Поля запроса не прошли проверку |
| 401  | `INVALID_CREDENTIALS` | Неверный логин или пароль       |
| 401  | `UNAUTHORIZED`        | Нет действительной авторизации  |
| 403  | `FORBIDDEN`           | Недостаточно прав               |
| 404  | `NOT_FOUND`           | Ресурс не найден                |
| 409  | `LOGIN_TAKEN`         | Логин уже занят                 |
| 409  | `SLOT_TAKEN`          | Слот уже занят                  |
