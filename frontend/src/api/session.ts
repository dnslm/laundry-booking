import type { User } from '../types';
import { getToken } from './client';

// Temporary bridge for pages whose API is still mock-based. The mock layer only
// needs the real user id and role, but the admin table also shows names and rooms.
// Remove this module when machines and bookings move to the backend.
const CURRENT_USER_KEY = 'laundry.session.user.v1';
const KNOWN_USERS_KEY = 'laundry.session.users.v1';

export function rememberSessionUser(user: User): void {
  localStorage.setItem(CURRENT_USER_KEY, JSON.stringify(user));

  const knownUsers = readKnownUsers();
  knownUsers[user.id] = user;
  localStorage.setItem(KNOWN_USERS_KEY, JSON.stringify(knownUsers));
}

export function getSessionUser(): User | null {
  if (!getToken()) {
    return null;
  }

  return readUser(CURRENT_USER_KEY);
}

export function getKnownUsers(): User[] {
  return Object.values(readKnownUsers());
}

export function clearSessionUser(): void {
  localStorage.removeItem(CURRENT_USER_KEY);
}

function readUser(key: string): User | null {
  const stored = localStorage.getItem(key);

  if (!stored) {
    return null;
  }

  try {
    const parsed: unknown = JSON.parse(stored);
    return isUser(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

function readKnownUsers(): Record<string, User> {
  const stored = localStorage.getItem(KNOWN_USERS_KEY);

  if (!stored) {
    return {};
  }

  try {
    const parsed: unknown = JSON.parse(stored);

    if (typeof parsed !== 'object' || parsed === null) {
      return {};
    }

    return Object.fromEntries(
      Object.entries(parsed).filter((entry): entry is [string, User] => isUser(entry[1])),
    );
  } catch {
    return {};
  }
}

function isUser(value: unknown): value is User {
  if (typeof value !== 'object' || value === null) {
    return false;
  }

  const user = value as Record<string, unknown>;

  return (
    typeof user.id === 'string' &&
    typeof user.login === 'string' &&
    typeof user.firstName === 'string' &&
    typeof user.lastName === 'string' &&
    typeof user.room === 'string' &&
    (user.contactType === 'phone' ||
      user.contactType === 'telegram' ||
      user.contactType === 'vk') &&
    typeof user.contactValue === 'string' &&
    (user.role === 'student' || user.role === 'admin') &&
    typeof user.dormId === 'string'
  );
}
