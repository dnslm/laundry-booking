import { execFileSync } from 'node:child_process';
import { rmSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

const TEST_DATABASE_URL = 'file:./test.db';

process.env.DATABASE_URL = TEST_DATABASE_URL;
process.env.JWT_SECRET = 'test-secret';

const backendDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const repositoryRoot = path.resolve(backendDir, '..');
const prismaCli = path.join(repositoryRoot, 'node_modules', 'prisma', 'build', 'index.js');
const testDatabasePath = path.join(backendDir, 'prisma', 'test.db');

const { prisma } = await import('../../lib/prisma.js');
const { app } = await import('../../app.js');

function resetSchema(): void {
  execFileSync(process.execPath, [prismaCli, 'db', 'push', '--skip-generate', '--force-reset'], {
    cwd: backendDir,
    env: { ...process.env, DATABASE_URL: TEST_DATABASE_URL },
    stdio: 'pipe',
  });
}

function registrationPayload(login: string) {
  return {
    login,
    password: 'password123',
    firstName: 'Анна',
    lastName: 'Иванова',
    room: '314',
    contactType: 'telegram',
    contactValue: `@${login}`,
  };
}

async function registerUser(login: string, dormId?: string) {
  const response = await request(app).post('/api/auth/register').send(registrationPayload(login));

  expect(response.status).toBe(201);

  if (dormId) {
    await prisma.user.update({
      where: { login },
      data: { dormId },
    });
  }

  return response.body.token as string;
}

async function registerAdmin(login: string, dormId?: string) {
  await registerUser(login, dormId);

  await prisma.user.update({
    where: { login },
    data: { role: 'admin' },
  });

  const response = await request(app)
    .post('/api/auth/login')
    .send({ login, password: 'password123' });

  expect(response.status).toBe(200);
  return response.body.token as string;
}

let dormId = '';
let otherDormId = '';
let studentToken = '';
let adminToken = '';
let machineId = '';
let otherMachineId = '';

beforeAll(() => {
  resetSchema();
});

beforeEach(async () => {
  await prisma.notification.deleteMany();
  await prisma.booking.deleteMany();
  await prisma.machine.deleteMany();
  await prisma.user.deleteMany();
  await prisma.dorm.deleteMany();

  const dorm = await prisma.dorm.create({ data: { name: 'Тестовое общежитие' } });
  const otherDorm = await prisma.dorm.create({ data: { name: 'Другое общежитие' } });

  dormId = dorm.id;
  otherDormId = otherDorm.id;

  studentToken = await registerUser('student01');
  adminToken = await registerAdmin('admin01');
  await registerAdmin('admin02', otherDormId);

  const machine = await prisma.machine.create({
    data: { name: 'Машинка 1', floor: 1, status: 'working', dormId },
  });

  const otherMachine = await prisma.machine.create({
    data: { name: 'Машинка 2', floor: 2, status: 'working', dormId: otherDormId },
  });

  machineId = machine.id;
  otherMachineId = otherMachine.id;
});

afterAll(async () => {
  await prisma.$disconnect();
  rmSync(testDatabasePath, { force: true });
  rmSync(`${testDatabasePath}-journal`, { force: true });
});

describe('Admin routes', () => {
  it('forbids students from accessing admin routes', async () => {
    const machines = await request(app)
      .get('/api/admin/machines')
      .set('Authorization', `Bearer ${studentToken}`);

    const bookings = await request(app)
      .get('/api/admin/bookings')
      .set('Authorization', `Bearer ${studentToken}`);

    const update = await request(app)
      .patch(`/api/admin/machines/${machineId}`)
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ status: 'broken' });

    expect(machines.status).toBe(403);
    expect(bookings.status).toBe(403);
    expect(update.status).toBe(403);
  });

  it('returns only machines from the admin dorm, including broken machines', async () => {
    await prisma.machine.update({
      where: { id: machineId },
      data: { status: 'broken' },
    });

    const response = await request(app)
      .get('/api/admin/machines')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(response.status).toBe(200);
    expect(response.body).toHaveLength(1);
    expect(response.body[0]).toMatchObject({
      id: machineId,
      status: 'broken',
      dormId,
    });
  });

  it('does not allow an admin to view or change another dorm machine', async () => {
    const response = await request(app)
      .patch(`/api/admin/machines/${otherMachineId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'broken' });

    expect(response.status).toBe(404);

    const machine = await prisma.machine.findUniqueOrThrow({
      where: { id: otherMachineId },
    });

    expect(machine.status).toBe('working');

    const otherResponse = await request(app)
      .get('/api/admin/machines')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(otherResponse.body.some((item: { id: string }) => item.id === otherMachineId)).toBe(
      false,
    );
  });

  it('rejects an invalid machine status', async () => {
    const response = await request(app)
      .patch(`/api/admin/machines/${machineId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'maintenance' });

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('returns admin bookings with user and machine details', async () => {
    const student = await prisma.user.findUniqueOrThrow({
      where: { login: 'student01' },
    });

    await prisma.booking.create({
      data: {
        userId: student.id,
        machineId,
        date: '2099-01-05',
        start: '09:00',
        end: '11:00',
      },
    });

    const response = await request(app)
      .get('/api/admin/bookings')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(response.status).toBe(200);
    expect(response.body).toHaveLength(1);
    expect(response.body[0]).toMatchObject({
      userId: student.id,
      userName: 'Анна Иванова',
      room: '314',
      machineId,
      machineName: 'Машинка 1',
    });
    expect(response.body[0]).not.toHaveProperty('passwordHash');
  });

  it('allows an admin to cancel another student booking', async () => {
    const student = await prisma.user.findUniqueOrThrow({
      where: { login: 'student01' },
    });

    const booking = await prisma.booking.create({
      data: {
        userId: student.id,
        machineId,
        date: '2099-01-05',
        start: '09:00',
        end: '11:00',
      },
    });

    const response = await request(app)
      .delete(`/api/bookings/${booking.id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ reason: 'Машинку сняли с эксплуатации.' });

    expect(response.status).toBe(204);

    const deleted = await prisma.booking.findUnique({
      where: { id: booking.id },
    });

    expect(deleted).toBeNull();

    const notifications = await request(app)
      .get('/api/notifications')
      .set('Authorization', `Bearer ${studentToken}`);

    expect(notifications.status).toBe(200);
    expect(notifications.body[0]).toMatchObject({
      type: 'booking_cancelled_by_admin',
      reason: 'Машинку сняли с эксплуатации.',
      machineName: 'Машинка 1',
    });
  });

  it('cancels future bookings and notifies owners when a machine becomes broken', async () => {
    const student = await prisma.user.findUniqueOrThrow({
      where: { login: 'student01' },
    });

    await prisma.booking.createMany({
      data: [
        {
          userId: student.id,
          machineId,
          date: '2099-01-05',
          start: '09:00',
          end: '11:00',
        },
        {
          userId: student.id,
          machineId,
          date: '2000-01-05',
          start: '09:00',
          end: '11:00',
        },
      ],
    });

    const response = await request(app)
      .patch(`/api/admin/machines/${machineId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'broken' });

    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({ status: 'broken', cancelledBookings: 1 });

    const activeBookings = await prisma.booking.findMany({ where: { machineId } });

    expect(activeBookings).toHaveLength(1);
    expect(activeBookings[0].date).toBe('2000-01-05');

    const notifications = await request(app)
      .get('/api/notifications')
      .set('Authorization', `Bearer ${studentToken}`);

    expect(notifications.status).toBe(200);
    expect(notifications.body).toHaveLength(1);
    expect(notifications.body[0]).toMatchObject({
      type: 'booking_cancelled_machine_broken',
      machineName: 'Машинка 1',
      date: '2099-01-05',
      start: '09:00',
      readAt: null,
    });

    const readResponse = await request(app)
      .patch('/api/notifications/read')
      .set('Authorization', `Bearer ${studentToken}`);

    expect(readResponse.status).toBe(204);

    const readNotifications = await request(app)
      .get('/api/notifications')
      .set('Authorization', `Bearer ${studentToken}`);

    expect(readNotifications.body[0].readAt).toEqual(expect.any(String));
  });

  it('does not notify a student who cancels their own booking', async () => {
    const student = await prisma.user.findUniqueOrThrow({
      where: { login: 'student01' },
    });

    const booking = await prisma.booking.create({
      data: {
        userId: student.id,
        machineId,
        date: '2099-01-05',
        start: '09:00',
        end: '11:00',
      },
    });

    const response = await request(app)
      .delete(`/api/bookings/${booking.id}`)
      .set('Authorization', `Bearer ${studentToken}`);

    expect(response.status).toBe(204);
    expect(await prisma.notification.count()).toBe(0);
  });

  it('does not allow a student to cancel another student booking', async () => {
    const otherStudentToken = await registerUser('student02');
    const student = await prisma.user.findUniqueOrThrow({
      where: { login: 'student01' },
    });

    const booking = await prisma.booking.create({
      data: {
        userId: student.id,
        machineId,
        date: '2099-01-05',
        start: '09:00',
        end: '11:00',
      },
    });

    const response = await request(app)
      .delete(`/api/bookings/${booking.id}`)
      .set('Authorization', `Bearer ${otherStudentToken}`);

    expect(response.status).toBe(403);
  });

  it('does not return bookings from another dorm', async () => {
    const otherStudent = await registerUser('student03', otherDormId);

    await prisma.booking.create({
      data: {
        userId: (await prisma.user.findUniqueOrThrow({ where: { login: 'student03' } })).id,
        machineId: otherMachineId,
        date: '2099-01-05',
        start: '09:00',
        end: '11:00',
      },
    });

    const response = await request(app)
      .get('/api/admin/bookings')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(response.status).toBe(200);
    expect(response.body).toHaveLength(0);
    expect(otherStudent).toEqual(expect.any(String));
  });
});
