import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const DORM_ID = 'demo-dorm';
const BCRYPT_ROUNDS = 12;

const DORM_DATA = {
  name: 'Демо-общежитие',
  timezone: 'Asia/Yekaterinburg',
  openTime: '09:00',
  closeTime: '23:00',
  breakStart: '13:00',
  breakEnd: '15:00',
  slotDurationMinutes: 120,
  bookingWindowDays: 7,
  weeklyBookingLimit: 3,
  cancelCutoffMinutes: 120,
};

const MACHINES = [
  { name: 'Машинка №1', floor: 1 },
  { name: 'Машинка №2', floor: 2 },
  { name: 'Машинка №3', floor: 3 },
  { name: 'Машинка №4', floor: 4 },
];

const DEMO_USERS = [
  {
    login: 'student',
    password: 'student123',
    firstName: 'Иван',
    lastName: 'Петров',
    room: '314',
    contactType: 'telegram',
    contactValue: '@ivan_petrov',
    role: 'student',
  },
  {
    login: 'admin',
    password: 'admin123',
    firstName: 'Анна',
    lastName: 'Смирнова',
    room: '101',
    contactType: 'phone',
    contactValue: '+79000000002',
    role: 'admin',
  },
];

async function main(): Promise<void> {
  const dorm = await prisma.dorm.upsert({
    where: { id: DORM_ID },
    update: DORM_DATA,
    create: { id: DORM_ID, ...DORM_DATA },
  });

  for (const machine of MACHINES) {
    await prisma.machine.upsert({
      where: { dormId_name: { dormId: dorm.id, name: machine.name } },
      update: { floor: machine.floor, status: 'working' },
      create: {
        name: machine.name,
        floor: machine.floor,
        status: 'working',
        dormId: dorm.id,
      },
    });
  }

  for (const user of DEMO_USERS) {
    const passwordHash = await bcrypt.hash(user.password, BCRYPT_ROUNDS);

    await prisma.user.upsert({
      where: { login: user.login },
      update: {
        passwordHash,
        firstName: user.firstName,
        lastName: user.lastName,
        room: user.room,
        contactType: user.contactType,
        contactValue: user.contactValue,
        role: user.role,
        dormId: dorm.id,
      },
      create: {
        login: user.login,
        passwordHash,
        firstName: user.firstName,
        lastName: user.lastName,
        room: user.room,
        contactType: user.contactType,
        contactValue: user.contactValue,
        role: user.role,
        dormId: dorm.id,
      },
    });
  }

  console.log('Seed completed: 1 dorm, 4 machines, 2 demo users.');
}

main()
  .catch((error: unknown) => {
    console.error('Seed failed:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
