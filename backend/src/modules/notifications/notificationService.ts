import type { Prisma } from '@prisma/client';
import { prisma } from '../../lib/prisma.js';

export type NotificationType = 'booking_cancelled_by_admin' | 'booking_cancelled_machine_broken';

export interface NotificationDto {
  id: string;
  type: NotificationType;
  reason: string;
  machineName: string;
  date: string;
  start: string;
  end: string;
  readAt: string | null;
  createdAt: string;
}

export interface CancellationNotificationInput {
  userId: string;
  type: NotificationType;
  reason: string;
  machineName: string;
  date: string;
  start: string;
  end: string;
}

type NotificationClient = Prisma.TransactionClient | typeof prisma;

export const ADMIN_CANCELLATION_REASON = 'Бронь отменена администратором.';

export function machineBrokenReason(machineName: string): string {
  return `Машинка «${machineName}» отмечена сломанной, бронь отменена автоматически.`;
}

/** Creates cancellation notices inside the transaction that deletes the bookings. */
export async function createCancellationNotifications(
  client: NotificationClient,
  notifications: CancellationNotificationInput[],
): Promise<void> {
  if (notifications.length === 0) {
    return;
  }

  await client.notification.createMany({ data: notifications });
}

export async function listNotifications(userId: string): Promise<NotificationDto[]> {
  const notifications = await prisma.notification.findMany({
    where: { userId },
    orderBy: { createdAt: 'desc' },
    take: 50,
  });

  return notifications.map((notification) => ({
    id: notification.id,
    type: notification.type as NotificationType,
    reason: notification.reason,
    machineName: notification.machineName,
    date: notification.date,
    start: notification.start,
    end: notification.end,
    readAt: notification.readAt?.toISOString() ?? null,
    createdAt: notification.createdAt.toISOString(),
  }));
}

export async function markAllNotificationsRead(userId: string, now = new Date()): Promise<void> {
  await prisma.notification.updateMany({
    where: { userId, readAt: null },
    data: { readAt: now },
  });
}
