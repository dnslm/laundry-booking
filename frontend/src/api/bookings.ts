import type { Booking, CreateBookingInput, Slot } from '../types';
import { ApiError, request } from './client';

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
  try {
    await request<void>(`/api/bookings/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
  } catch (error) {
    if (error instanceof ApiError && error.code === 'CANCEL_TOO_LATE') {
      throw new ApiError(
        error.status,
        'Отменить бронь уже нельзя: до начала слота осталось слишком мало времени.',
        { code: error.code },
      );
    }

    throw error;
  }
}

export async function getMyBookings(): Promise<Booking[]> {
  return request<Booking[]>('/api/bookings/my');
}
