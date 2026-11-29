import { createContext, useContext, useState, useEffect } from 'react';
import type { ReactNode } from 'react';

export interface TimeSlot {
  id: string;
  machineName: string;
  floor: string;
  date: string;
  timeRange: string;
  status: 'free' | 'booked';
  bookedBy?: string;
}

interface BookingContextType {
  slots: TimeSlot[];
  bookSlot: (id: string) => void;
  cancelSlot: (id: string) => void;
}

const INITIAL_SLOTS: TimeSlot[] = [
  {
    id: '1',
    machineName: 'Машинка №1',
    floor: '1 этаж',
    date: 'Сегодня',
    timeRange: '14:00 – 15:30',
    status: 'free',
  },
  {
    id: '2',
    machineName: 'Машинка №1',
    floor: '1 этаж',
    date: 'Сегодня',
    timeRange: '15:30 – 17:00',
    status: 'booked',
    bookedBy: 'Алексей (к. 402)',
  },
  {
    id: '3',
    machineName: 'Машинка №2',
    floor: '1 этаж',
    date: 'Сегодня',
    timeRange: '14:00 – 15:30',
    status: 'free',
  },
  {
    id: '4',
    machineName: 'Машинка №2',
    floor: '1 этаж',
    date: 'Сегодня',
    timeRange: '17:00 – 18:30',
    status: 'free',
  },
  {
    id: '5',
    machineName: 'Машинка №3',
    floor: '2 этаж',
    date: 'Сегодня',
    timeRange: '18:30 – 20:00',
    status: 'booked',
    bookedBy: 'Вы',
  },
  {
    id: '6',
    machineName: 'Машинка №3',
    floor: '2 этаж',
    date: 'Завтра',
    timeRange: '10:00 – 11:30',
    status: 'free',
  },
];

const STORAGE_KEY = 'laundry_slots_v1';

const BookingContext = createContext<BookingContextType | null>(null);

export function BookingProvider({ children }: { children: ReactNode }) {
  const [slots, setSlots] = useState<TimeSlot[]>(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved ? JSON.parse(saved) : INITIAL_SLOTS;
  });

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(slots));
  }, [slots]);

  const bookSlot = (id: string) => {
    setSlots((prev) =>
      prev.map((slot) => (slot.id === id ? { ...slot, status: 'booked', bookedBy: 'Вы' } : slot)),
    );
  };

  const cancelSlot = (id: string) => {
    setSlots((prev) =>
      prev.map((slot) =>
        slot.id === id ? { ...slot, status: 'free', bookedBy: undefined } : slot,
      ),
    );
  };

  return (
    <BookingContext.Provider value={{ slots, bookSlot, cancelSlot }}>
      {children}
    </BookingContext.Provider>
  );
}

export function useBooking() {
  const context = useContext(BookingContext);
  if (!context) {
    throw new Error('useBooking must be used within BookingProvider');
  }
  return context;
}
