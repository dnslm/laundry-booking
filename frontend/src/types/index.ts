export type UserRole = 'student' | 'admin';

export type ContactType = 'phone' | 'telegram' | 'vk';

export type MachineStatus = 'working' | 'broken';

export type SlotStatus = 'free' | 'booked' | 'mine' | 'broken';

export interface User {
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

export interface Machine {
  id: string;
  name: string;
  floor: number;
  status: MachineStatus;
  dormId: string;
}

export interface Slot {
  machineId: string;
  date: string;
  start: string;
  end: string;
  status: SlotStatus;
}

export interface Booking {
  id: string;
  machineId: string;
  machineName: string;
  date: string;
  start: string;
  end: string;
}

export interface AdminBooking extends Booking {
  userId: string;
  userName: string;
  room: string;
}

export type NotificationType = 'booking_cancelled_by_admin' | 'booking_cancelled_machine_broken';

export interface AppNotification {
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

export interface CreateBookingInput {
  machineId: string;
  date: string;
  start: string;
}

export interface LoginInput {
  login: string;
  password: string;
}

export interface RegisterInput {
  login: string;
  password: string;
  firstName: string;
  lastName: string;
  room: string;
  contactType: ContactType;
  contactValue: string;
}

export interface AuthResponse {
  token: string;
  user: User;
}

// Machine, Slot and Booking will appear with the booking API contract in docs/api.md.
