export type MachineStatus = 'working' | 'broken';

export interface AdminMachine {
  id: string;
  label: string;
  floor: number;
  status: MachineStatus;
}

export interface AdminBooking {
  id: string;
  machineLabel: string;
  date: string;
  slotStart: string;
  guestName: string;
  room: string;
}

export interface AdminPageData {
  machines: AdminMachine[];
  bookings: AdminBooking[];
}

const mockData: AdminPageData = {
  machines: [
    { id: 'm1', label: 'Машинка 1', floor: 1, status: 'working' },
    { id: 'm2', label: 'Машинка 2', floor: 2, status: 'working' },
    { id: 'm3', label: 'Машинка 3', floor: 3, status: 'broken' },
    { id: 'm4', label: 'Машинка 4', floor: 4, status: 'working' },
  ],
  bookings: [
    {
      id: 'b1',
      machineLabel: 'Машинка 1',
      date: '30.11.2026',
      slotStart: '09:00',
      guestName: 'Иван Петров',
      room: '101',
    },
    {
      id: 'b2',
      machineLabel: 'Машинка 2',
      date: '30.11.2026',
      slotStart: '15:00',
      guestName: 'Мария Сидорова',
      room: '204',
    },
    {
      id: 'b3',
      machineLabel: 'Машинка 4',
      date: '01.12.2026',
      slotStart: '19:00',
      guestName: 'Анна Кузнецова',
      room: '312',
    },
  ],
};

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function getAdminPageData(): Promise<AdminPageData> {
  await delay(120);
  return mockData;
}
