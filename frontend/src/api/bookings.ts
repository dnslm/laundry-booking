import type { Booking, CreateBookingInput, Slot } from '../types';
import { mockCancelBooking, mockCreateBooking, mockGetMyBookings, mockGetSlots } from './mocks';

export async function getSlots(date: string): Promise<Slot[]> {
  return mockGetSlots(date);
}

export async function createBooking(input: CreateBookingInput): Promise<Booking> {
  return mockCreateBooking(input);
}

export async function cancelBooking(id: string): Promise<void> {
  return mockCancelBooking(id);
}

export async function getMyBookings(): Promise<Booking[]> {
  return mockGetMyBookings();
}
