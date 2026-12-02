import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';

const currentDir = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({
  path: path.resolve(currentDir, '../.env'),
  override: true,
});

const prisma = new PrismaClient();

async function main() {
  const dorm = await prisma.dorm.upsert({
    where: { id: 'demo-dorm' },
    update: {},
    create: {
      id: 'demo-dorm',
      name: 'Студенческое общежитие',
      openTime: '09:00',
      closeTime: '23:00',
      breakStart: '13:00',
      breakEnd: '15:00',
      slotDurationMinutes: 30,
    },
  });

  for (let number = 1; number <= 4; number++) {
    const name = `Стиральная машина ${number}`;

    const existing = await prisma.machine.findFirst({
      where: { dormId: dorm.id, name },
    });

    if (existing) {
      await prisma.machine.update({
        where: { id: existing.id },
        data: { floor: number <= 2 ? 1 : 2 },
      });
    } else {
      await prisma.machine.create({
        data: {
          name,
          floor: number <= 2 ? 1 : 2,
          dormId: dorm.id,
          status: 'working',
        },
      });
    }
  }

  const studentPassword = process.env.DEMO_STUDENT_PASSWORD;
  const adminPassword = process.env.DEMO_ADMIN_PASSWORD;

  if (!studentPassword || !adminPassword) {
    throw new Error('Set DEMO_STUDENT_PASSWORD and DEMO_ADMIN_PASSWORD in backend/.env');
  }

  const studentHash = await bcrypt.hash(studentPassword, 12);
  const adminHash = await bcrypt.hash(adminPassword, 12);

  await prisma.user.upsert({
    where: { login: 'demo_student' },
    update: { passwordHash: studentHash, dormId: dorm.id },
    create: {
      login: 'demo_student',
      passwordHash: studentHash,
      firstName: 'Алексей',
      lastName: 'Смирнов',
      room: '101',
      contactType: 'telegram',
      contactValue: '@demo_student',
      role: 'student',
      dormId: dorm.id,
    },
  });

  await prisma.user.upsert({
    where: { login: 'demo_admin' },
    update: { passwordHash: adminHash, dormId: dorm.id },
    create: {
      login: 'demo_admin',
      passwordHash: adminHash,
      firstName: 'Мария',
      lastName: 'Иванова',
      room: 'Администратор',
      contactType: 'telegram',
      contactValue: '@demo_admin',
      role: 'admin',
      dormId: dorm.id,
    },
  });

  console.log('Seed completed: dorm, 4 machines, student and admin.');
}

main()
  .catch((error) => {
    console.error('Seed failed:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
