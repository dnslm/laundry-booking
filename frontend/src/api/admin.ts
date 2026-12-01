import type { AdminBooking, Machine, MachineStatus } from '../types';
import { mockCancelAnyBooking, mockGetAdminData, mockSetMachineStatus } from './mocks';

export interface AdminPageData {
  machines: Machine[];
  bookings: AdminBooking[];
}

export async function getAdminData(): Promise<AdminPageData> {
  return mockGetAdminData();
}

export async function setMachineStatus(id: string, status: MachineStatus): Promise<Machine> {
  return mockSetMachineStatus(id, status);
}

export async function cancelAnyBooking(id: string): Promise<void> {
  return mockCancelAnyBooking(id);
}
