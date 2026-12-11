import type { AdminBooking, Machine, MachineStatus } from '../types';
import { request } from './client';

export interface AdminPageData {
  machines: Machine[];
  bookings: AdminBooking[];
}

export interface MachineStatusResult extends Machine {
  cancelledBookings: number;
}

export async function getAdminData(): Promise<AdminPageData> {
  const [machines, bookings] = await Promise.all([
    request<Machine[]>('/api/admin/machines'),
    request<AdminBooking[]>('/api/admin/bookings'),
  ]);

  return { machines, bookings };
}

export async function setMachineStatus(
  id: string,
  status: MachineStatus,
): Promise<MachineStatusResult> {
  return request<MachineStatusResult>(`/api/admin/machines/${id}`, {
    method: 'PATCH',
    body: JSON.stringify({ status }),
  });
}

export async function cancelAnyBooking(id: string, reason?: string): Promise<void> {
  await request<void>(`/api/bookings/${id}`, {
    method: 'DELETE',
    ...(reason ? { body: JSON.stringify({ reason }) } : {}),
  });
}
