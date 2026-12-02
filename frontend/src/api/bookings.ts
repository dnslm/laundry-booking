import type { Booking, CreateBookingInput, Slot } from '../types';
import { request } from './client';

export async function getSlots(date: string): Promise<Slot[]> {
  return request<Slot[]>(`/api/slots?date=${encodeURIComponent(date)}`);
}

export async function createBooking(input: CreateBookingInput): Promise<Booking> {
  return request<Booking>('/api/bookings', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export async function cancelBooking(id: string): Promise<void> {
  await request<void>(`/api/bookings/${id}`, {
    method: 'DELETE',
  });
}

export async function getMyBookings(): Promise<Booking[]> {
  return request<Booking[]>('/api/bookings/my');
}
