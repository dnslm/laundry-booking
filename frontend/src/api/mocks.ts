import type {
  AdminBooking,
  AuthResponse,
  Booking,
  CreateBookingInput,
  Machine,
  MachineStatus,
  RegisterInput,
  Slot,
  SlotStatus,
  User,
  UserRole,
} from '../types';
import { BOOKING_WINDOW_DAYS, addDays, formatDateKey, isPastSlot } from '../lib/date';
import { ApiError, getToken } from './client';

interface MockAccount {
  user: User;
  password: string;
}

interface StoredBooking {
  id: string;
  userId: string;
  machineId: string;
  date: string;
  start: string;
  end: string;
}

const USERS_KEY = 'laundry.mock.users.v1';
const MACHINES_KEY = 'laundry.mock.machines.v1';
const BOOKINGS_KEY = 'laundry.mock.bookings.v1';
const TOKEN_PREFIX = 'mock:';
const DEFAULT_DORM_ID = 'dorm-1';
const DELAY_MS = 350;

// Mock settings aligned with the agreed booking rules.
const SLOT_MINUTES = 30;
const OPEN_TIME = '09:00';
const CLOSE_TIME = '23:00';
const BREAK_START = '13:00';
const BREAK_END = '15:00';

const DEMO_ACCOUNTS: MockAccount[] = [
  {
    password: 'student123',
    user: {
      id: 'usr_student',
      login: 'student',
      firstName: 'Иван',
      lastName: 'Петров',
      room: '314',
      contactType: 'telegram',
      contactValue: '@ivan_petrov',
      role: 'student',
      dormId: DEFAULT_DORM_ID,
    },
  },
  {
    password: 'admin123',
    user: {
      id: 'usr_admin',
      login: 'admin',
      firstName: 'Анна',
      lastName: 'Смирнова',
      room: '101',
      contactType: 'phone',
      contactValue: '+79000000002',
      role: 'admin',
      dormId: DEFAULT_DORM_ID,
    },
  },
];

export const DEMO_CREDENTIALS: ReadonlyArray<{
  login: string;
  password: string;
  role: UserRole;
}> = DEMO_ACCOUNTS.map(({ user, password }) => ({
  login: user.login,
  password,
  role: user.role,
}));

const MACHINE_SEED: Machine[] = [
  { id: 'm1', name: 'Машинка №1', floor: 1, status: 'working', dormId: DEFAULT_DORM_ID },
  { id: 'm2', name: 'Машинка №2', floor: 2, status: 'working', dormId: DEFAULT_DORM_ID },
  { id: 'm3', name: 'Машинка №3', floor: 3, status: 'working', dormId: DEFAULT_DORM_ID },
  { id: 'm4', name: 'Машинка №4', floor: 4, status: 'working', dormId: DEFAULT_DORM_ID },
];

export async function mockLogin(login: string, password: string): Promise<AuthResponse> {
  await wait(DELAY_MS);

  const normalizedLogin = login.trim().toLowerCase();
  const account = readAccounts().find((item) => item.user.login.toLowerCase() === normalizedLogin);

  if (!account || account.password !== password) {
    throw new ApiError(401, 'Неверный логин или пароль.', { code: 'invalid_credentials' });
  }

  return { token: createMockToken(account.user.id), user: account.user };
}

export async function mockRegister(input: RegisterInput): Promise<AuthResponse> {
  await wait(DELAY_MS);

  const accounts = readAccounts();
  const normalizedLogin = input.login.trim().toLowerCase();

  if (accounts.some((item) => item.user.login.toLowerCase() === normalizedLogin)) {
    throw new ApiError(409, 'Этот логин уже занят.', {
      code: 'login_taken',
      fields: { login: 'Этот логин уже занят.' },
    });
  }

  const user: User = {
    id: createUserId(),
    login: normalizedLogin,
    firstName: input.firstName,
    lastName: input.lastName,
    room: input.room,
    contactType: input.contactType,
    contactValue: input.contactValue,
    role: 'student',
    dormId: DEFAULT_DORM_ID,
  };

  writeAccounts([...accounts, { user, password: input.password }]);

  return { token: createMockToken(user.id), user };
}

export async function mockGetMe(): Promise<User> {
  const token = getToken();
  const userId = token ? parseMockToken(token) : null;

  if (!userId) {
    throw new ApiError(401, 'Требуется вход.', { code: 'unauthorized' });
  }

  await wait(150);

  const account = readAccounts().find((item) => item.user.id === userId);

  if (!account) {
    throw new ApiError(401, 'Сессия истекла. Войдите снова.', { code: 'unauthorized' });
  }

  return account.user;
}

export async function mockGetMachines(): Promise<Machine[]> {
  requireUser();
  await wait(200);
  return readMachines();
}

export async function mockGetSlots(date: string): Promise<Slot[]> {
  const user = requireUser();

  if (!isValidDateKey(date)) {
    throw new ApiError(400, 'Неверный формат даты.', { code: 'invalid_date' });
  }

  await wait(250);

  const workingMachines = readMachines().filter((machine) => machine.status === 'working');
  const bookings = readBookings().filter((booking) => booking.date === date);
  const starts = getSlotStarts();
  const slots: Slot[] = [];

  for (const machine of workingMachines) {
    for (const start of starts) {
      const booking = bookings.find(
        (item) => item.machineId === machine.id && item.start === start,
      );
      const status: SlotStatus = booking
        ? booking.userId === user.id
          ? 'mine'
          : 'booked'
        : 'free';

      slots.push({
        machineId: machine.id,
        date,
        start,
        end: addMinutes(start, SLOT_MINUTES),
        status,
      });
    }
  }

  return slots;
}

export async function mockCreateBooking(input: CreateBookingInput): Promise<Booking> {
  const user = requireUser();

  if (user.role !== 'student') {
    throw new ApiError(403, 'Бронировать может только студент.', { code: 'forbidden' });
  }

  if (!isValidDateKey(input.date) || !getSlotStarts().includes(input.start)) {
    throw new ApiError(400, 'Неверные данные слота.', { code: 'invalid_slot' });
  }

  if (isPastSlot(input.date, input.start)) {
    throw new ApiError(400, 'Нельзя бронировать прошлое.', { code: 'past_slot' });
  }

  if (!isDateInWindow(input.date)) {
    throw new ApiError(400, 'Дата вне окна записи.', { code: 'out_of_window' });
  }

  const machine = readMachines().find((item) => item.id === input.machineId);

  if (!machine || machine.status === 'broken') {
    throw new ApiError(404, 'Машинка недоступна.', { code: 'machine_unavailable' });
  }

  const bookings = readBookings();

  const userBookings = bookings.filter((booking) => booking.userId === user.id);
  const weekStart = getMonday(input.date);
  const weekEnd = formatDateKey(addDays(new Date(`${weekStart}T00:00:00`), 6));

  const weeklyBookings = userBookings.filter(
    (booking) => booking.date >= weekStart && booking.date <= weekEnd,
  );

  if (weeklyBookings.length >= MAX_WEEKLY_BOOKINGS) {
    throw new ApiError(409, 'Можно создать не более 3 броней за календарную неделю.', {
      code: 'weekly_limit_reached',
    });
  }

  const newEnd = addMinutes(input.start, SLOT_MINUTES);
  const hasOverlap = userBookings.some(
    (booking) =>
      booking.date === input.date && overlaps(input.start, newEnd, booking.start, booking.end),
  );

  if (hasOverlap) {
    throw new ApiError(409, 'Ваши брони не должны пересекаться по времени.', {
      code: 'booking_overlap',
    });
  }

  if (
    bookings.some(
      (item) =>
        item.machineId === input.machineId &&
        item.date === input.date &&
        item.start === input.start,
    )
  ) {
    throw new ApiError(409, 'Слот уже занят.', { code: 'slot_taken' });
  }

  const booking: StoredBooking = {
    id: createBookingId(),
    userId: user.id,
    machineId: machine.id,
    date: input.date,
    start: input.start,
    end: addMinutes(input.start, SLOT_MINUTES),
  };

  writeBookings([...bookings, booking]);

  return toBooking(booking, machine);
}

export async function mockGetMyBookings(): Promise<Booking[]> {
  const user = requireUser();
  await wait(250);

  const machines = readMachines();
  const machineMap = new Map(machines.map((machine) => [machine.id, machine]));

  return readBookings()
    .filter((booking) => booking.userId === user.id && !isPastSlot(booking.date, booking.start))
    .sort(compareBookings)
    .map((booking) => {
      const machine = machineMap.get(booking.machineId);
      return toBooking(booking, machine);
    });
}

export async function mockCancelBooking(id: string): Promise<void> {
  const user = requireUser();
  const bookings = readBookings();
  const booking = bookings.find((item) => item.id === id);

  if (!booking) {
    throw new ApiError(404, 'Бронь не найдена.', { code: 'booking_not_found' });
  }

  if (booking.userId !== user.id && user.role !== 'admin') {
    throw new ApiError(403, 'Нельзя отменить чужую бронь.', { code: 'forbidden' });
  }

  if (minutesUntilBooking(booking.date, booking.start) < CANCELLATION_CUTOFF_MINUTES) {
    throw new ApiError(409, 'Отменить бронь можно не позднее чем за 60 минут до начала.', {
      code: 'cancel_too_late',
    });
  }

  writeBookings(bookings.filter((item) => item.id !== id));
}

export async function mockGetAdminData(): Promise<{
  machines: Machine[];
  bookings: AdminBooking[];
}> {
  requireAdmin();
  await wait(250);

  const accounts = readAccounts();
  const userMap = new Map(accounts.map((account) => [account.user.id, account.user]));
  const machines = readMachines();
  const machineMap = new Map(machines.map((machine) => [machine.id, machine]));

  const bookings = readBookings()
    .sort(compareBookings)
    .map((booking) => {
      const machine = machineMap.get(booking.machineId);
      const owner = userMap.get(booking.userId);
      const base = toBooking(booking, machine);

      return {
        ...base,
        userId: booking.userId,
        userName: owner ? `${owner.firstName} ${owner.lastName}` : 'Неизвестный житель',
        room: owner?.room ?? '—',
      };
    });

  return { machines, bookings };
}

export async function mockSetMachineStatus(id: string, status: MachineStatus): Promise<Machine> {
  requireAdmin();
  const machines = readMachines();
  const machine = machines.find((item) => item.id === id);

  if (!machine) {
    throw new ApiError(404, 'Машинка не найдена.', { code: 'machine_not_found' });
  }

  const updated = { ...machine, status };
  writeMachines(machines.map((item) => (item.id === id ? updated : item)));

  return updated;
}

export async function mockCancelAnyBooking(id: string): Promise<void> {
  requireAdmin();
  const bookings = readBookings();

  if (!bookings.some((booking) => booking.id === id)) {
    throw new ApiError(404, 'Бронь не найдена.', { code: 'booking_not_found' });
  }

  writeBookings(bookings.filter((booking) => booking.id !== id));
}

function requireUser(): User {
  const user = getCurrentUser();

  if (!user) {
    throw new ApiError(401, 'Требуется вход.', { code: 'unauthorized' });
  }

  return user;
}

function requireAdmin(): User {
  const user = requireUser();

  if (user.role !== 'admin') {
    throw new ApiError(403, 'Доступ только для студсовета.', { code: 'forbidden' });
  }

  return user;
}

function getCurrentUser(): User | null {
  const token = getToken();
  const userId = token ? parseMockToken(token) : null;

  if (!userId) {
    return null;
  }

  return readAccounts().find((account) => account.user.id === userId)?.user ?? null;
}

function readMachines(): Machine[] {
  const stored = localStorage.getItem(MACHINES_KEY);

  if (!stored) {
    const seeded = cloneMachines(MACHINE_SEED);
    writeMachines(seeded);
    return seeded;
  }

  try {
    const parsed: unknown = JSON.parse(stored);

    if (!Array.isArray(parsed)) {
      throw new Error('Invalid machines storage');
    }

    const machines = parsed.filter(isMachine);

    if (machines.length === 0) {
      throw new Error('Empty machines storage');
    }

    return machines;
  } catch {
    const seeded = cloneMachines(MACHINE_SEED);
    writeMachines(seeded);
    return seeded;
  }
}

function writeMachines(machines: Machine[]): void {
  localStorage.setItem(MACHINES_KEY, JSON.stringify(machines));
}

function cloneMachines(machines: Machine[]): Machine[] {
  return machines.map((machine) => ({ ...machine }));
}

function readBookings(): StoredBooking[] {
  const stored = localStorage.getItem(BOOKINGS_KEY);

  if (!stored) {
    return [];
  }

  try {
    const parsed: unknown = JSON.parse(stored);
    return Array.isArray(parsed) ? parsed.filter(isStoredBooking) : [];
  } catch {
    return [];
  }
}

function writeBookings(bookings: StoredBooking[]): void {
  localStorage.setItem(BOOKINGS_KEY, JSON.stringify(bookings));
}

function toBooking(booking: StoredBooking, machine?: Machine): Booking {
  return {
    id: booking.id,
    machineId: booking.machineId,
    machineName: machine?.name ?? 'Машинка',
    date: booking.date,
    start: booking.start,
    end: booking.end,
  };
}

function compareBookings(a: StoredBooking, b: StoredBooking): number {
  return `${a.date}${a.start}`.localeCompare(`${b.date}${b.start}`);
}

const MAX_WEEKLY_BOOKINGS = 3;
const CANCELLATION_CUTOFF_MINUTES = 60;

function getMonday(dateKey: string): string {
  const date = new Date(`${dateKey}T00:00:00`);
  const day = date.getDay();
  const daysSinceMonday = (day + 6) % 7;

  date.setDate(date.getDate() - daysSinceMonday);
  return formatDateKey(date);
}

function overlaps(
  firstStart: string,
  firstEnd: string,
  secondStart: string,
  secondEnd: string,
): boolean {
  return (
    toMinutes(firstStart) < toMinutes(secondEnd) && toMinutes(firstEnd) > toMinutes(secondStart)
  );
}

function minutesUntilBooking(date: string, start: string): number {
  return (new Date(`${date}T${start}:00`).getTime() - Date.now()) / 60_000;
}

function getSlotStarts(): string[] {
  const starts: string[] = [];
  const end = toMinutes(CLOSE_TIME);
  const breakStart = toMinutes(BREAK_START);
  const breakEnd = toMinutes(BREAK_END);

  for (let cursor = toMinutes(OPEN_TIME); cursor + SLOT_MINUTES <= end; cursor += SLOT_MINUTES) {
    const slotEnd = cursor + SLOT_MINUTES;
    const overlapsBreak = cursor < breakEnd && slotEnd > breakStart;

    if (!overlapsBreak) {
      starts.push(formatMinutes(cursor));
    }
  }

  return starts;
}

function toMinutes(value: string): number {
  const [hours, minutes] = value.split(':').map(Number);
  return hours * 60 + minutes;
}

function formatMinutes(total: number): string {
  const hours = Math.floor(total / 60);
  const minutes = total % 60;
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
}

function addMinutes(start: string, minutes: number): string {
  return formatMinutes(toMinutes(start) + minutes);
}

function isValidDateKey(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }

  const date = new Date(`${value}T00:00:00`);
  return !Number.isNaN(date.getTime()) && formatDateKey(date) === value;
}

function isDateInWindow(date: string): boolean {
  const today = new Date();
  const first = formatDateKey(today);
  const last = formatDateKey(addDays(today, BOOKING_WINDOW_DAYS - 1));
  return date >= first && date <= last;
}

function isMachine(value: unknown): value is Machine {
  if (!isRecord(value)) {
    return false;
  }

  return (
    typeof value.id === 'string' &&
    typeof value.name === 'string' &&
    typeof value.floor === 'number' &&
    (value.status === 'working' || value.status === 'broken') &&
    typeof value.dormId === 'string'
  );
}

function isStoredBooking(value: unknown): value is StoredBooking {
  if (!isRecord(value)) {
    return false;
  }

  return (
    typeof value.id === 'string' &&
    typeof value.userId === 'string' &&
    typeof value.machineId === 'string' &&
    typeof value.date === 'string' &&
    typeof value.start === 'string' &&
    typeof value.end === 'string'
  );
}

function createBookingId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `bkg_${crypto.randomUUID()}`;
  }

  return `bkg_${Date.now()}_${Math.random().toString(16).slice(2)}`;
}

function readAccounts(): MockAccount[] {
  const stored = localStorage.getItem(USERS_KEY);

  if (!stored) {
    const seeded = cloneAccounts(DEMO_ACCOUNTS);
    writeAccounts(seeded);
    return seeded;
  }

  try {
    const parsed: unknown = JSON.parse(stored);

    if (!Array.isArray(parsed)) {
      throw new Error('Invalid mock storage');
    }

    const accounts = parsed.filter(isMockAccount);

    if (accounts.length === 0) {
      throw new Error('Empty mock storage');
    }

    return accounts;
  } catch {
    const seeded = cloneAccounts(DEMO_ACCOUNTS);
    writeAccounts(seeded);
    return seeded;
  }
}

function writeAccounts(accounts: MockAccount[]): void {
  localStorage.setItem(USERS_KEY, JSON.stringify(accounts));
}

function cloneAccounts(accounts: MockAccount[]): MockAccount[] {
  return accounts.map((account) => ({
    password: account.password,
    user: { ...account.user },
  }));
}

function isMockAccount(value: unknown): value is MockAccount {
  if (!isRecord(value)) {
    return false;
  }

  return typeof value.password === 'string' && isUser(value.user);
}

function isUser(value: unknown): value is User {
  if (!isRecord(value)) {
    return false;
  }

  const contactType = value.contactType;

  return (
    typeof value.id === 'string' &&
    typeof value.login === 'string' &&
    typeof value.firstName === 'string' &&
    typeof value.lastName === 'string' &&
    typeof value.room === 'string' &&
    (contactType === 'phone' || contactType === 'telegram' || contactType === 'vk') &&
    typeof value.contactValue === 'string' &&
    (value.role === 'student' || value.role === 'admin') &&
    typeof value.dormId === 'string'
  );
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function createMockToken(userId: string): string {
  return `${TOKEN_PREFIX}${userId}`;
}

function parseMockToken(token: string): string | null {
  return token.startsWith(TOKEN_PREFIX) ? token.slice(TOKEN_PREFIX.length) : null;
}

function createUserId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `usr_${crypto.randomUUID()}`;
  }

  return `usr_${Date.now()}_${Math.random().toString(16).slice(2)}`;
}

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}
