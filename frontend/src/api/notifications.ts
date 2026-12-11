import type { AppNotification } from '../types';
import { request } from './client';

export async function getNotifications(): Promise<AppNotification[]> {
  return request<AppNotification[]>('/api/notifications');
}

export async function markNotificationsRead(): Promise<void> {
  await request<void>('/api/notifications/read', { method: 'PATCH' });
}
