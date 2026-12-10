import type { Booking, CreateBookingInput, Slot } from '../types';
import { ApiError, request } from './client';
import { mockCreateBooking, mockGetSlots } from './mocks';

export async function getSlots(date: string): Promise<Slot[]> {
  return mockGetSlots(date);
}

export async function createBooking(input: CreateBookingInput): Promise<Booking> {
  return mockCreateBooking(input);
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
