import { execFileSync } from 'node:child_process';
import { rmSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

const TEST_DATABASE_URL = 'file:./test.db';
process.env.DATABASE_URL = TEST_DATABASE_URL;

const backendDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const repositoryRoot = path.resolve(backendDir, '..');
const prismaCli = path.join(repositoryRoot, 'node_modules', 'prisma', 'build', 'index.js');
const testDatabasePath = path.join(backendDir, 'prisma', 'test.db');

const { prisma } = await import('../../lib/prisma.js');
const { updateMachineStatus } = await import('../admin/adminService.js');
const { BookingError, cancelBooking, createBooking, getSlots, listMachines, listMyBookings } =
  await import('./bookingService.js');

const DORM_ID = 'test-dorm';
// Saturday 5 December 2026, 10:00 in Yekaterinburg.
const NOW = new Date('2026-12-05T05:00:00Z');

let studentId: string;
let otherStudentId: string;
let adminId: string;
let machineOneId: string;
let machineTwoId: string;

function resetSchema(): void {
  execFileSync(process.execPath, [prismaCli, 'db', 'push', '--skip-generate', '--force-reset'], {
    cwd: backendDir,
    env: { ...process.env, DATABASE_URL: TEST_DATABASE_URL },
    stdio: 'pipe',
  });
}

async function createUser(login: string, role: 'student' | 'admin', room: string): Promise<string> {
  const user = await prisma.user.create({
    data: {
      login,
      passwordHash: 'test-hash',
      firstName: 'Тест',
      lastName: login,
      room,
      contactType: 'phone',
      contactValue: '+70000000000',
      role,
      dormId: DORM_ID,
    },
  });

  return user.id;
}

beforeAll(() => {
  resetSchema();
});

beforeEach(async () => {
  await prisma.notification.deleteMany();
  await prisma.booking.deleteMany();
  await prisma.machine.deleteMany();
  await prisma.user.deleteMany();
  await prisma.dorm.deleteMany();

  await prisma.dorm.create({ data: { id: DORM_ID, name: 'Тестовое общежитие' } });

  studentId = await createUser('student', 'student', '101');
  otherStudentId = await createUser('other', 'student', '102');
  adminId = await createUser('admin', 'admin', '103');

  const machines = await Promise.all(
    [1, 2, 3, 4].map((floor) =>
      prisma.machine.create({
        data: { name: `Машинка ${floor}`, floor, dormId: DORM_ID },
      }),
    ),
  );

  machineOneId = machines[0].id;
  machineTwoId = machines[1].id;
});

afterAll(async () => {
  await prisma.$disconnect();
  rmSync(testDatabasePath, { force: true });
  rmSync(`${testDatabasePath}-journal`, { force: true });
});

describe('listMachines', () => {
  it('returns dorm machines ordered by floor', async () => {
    const machines = await listMachines(DORM_ID);

    expect(machines.map((machine) => machine.floor)).toEqual([1, 2, 3, 4]);
    expect(machines[0]).toMatchObject({ status: 'working', dormId: DORM_ID });
  });
});

describe('createBooking', () => {
  it('creates a booking with the end time from the dorm settings', async () => {
    const booking = await createBooking({
      dormId: DORM_ID,
      userId: studentId,
      machineId: machineOneId,
      date: '2026-12-06',
      start: '15:00',
      now: NOW,
    });

    expect(booking).toMatchObject({
      machineId: machineOneId,
      machineName: 'Машинка 1',
      date: '2026-12-06',
      start: '15:00',
      end: '17:00',
    });
  });

  it('rejects a second booking of the same slot', async () => {
    const slot = {
      dormId: DORM_ID,
      machineId: machineOneId,
      date: '2026-12-06',
      start: '15:00',
      now: NOW,
    };

    await createBooking({ ...slot, userId: studentId });

    await expect(createBooking({ ...slot, userId: otherStudentId })).rejects.toMatchObject({
      name: 'BookingError',
      status: 409,
      code: 'SLOT_TAKEN',
    });
  });

  it('rejects the same time on another machine for one user', async () => {
    await createBooking({
      dormId: DORM_ID,
      userId: studentId,
      machineId: machineOneId,
      date: '2026-12-06',
      start: '15:00',
      now: NOW,
    });

    await expect(
      createBooking({
        dormId: DORM_ID,
        userId: studentId,
        machineId: machineTwoId,
        date: '2026-12-06',
        start: '15:00',
        now: NOW,
      }),
    ).rejects.toMatchObject({ name: 'BookingError', status: 409, code: 'BOOKING_OVERLAP' });
  });

  it('keeps only one of two parallel bookings for the same user and time', async () => {
    const base = {
      dormId: DORM_ID,
      userId: studentId,
      date: '2026-12-06',
      start: '15:00',
      now: NOW,
    };

    const results = await Promise.allSettled([
      createBooking({ ...base, machineId: machineOneId }),
      createBooking({ ...base, machineId: machineTwoId }),
    ]);
    const fulfilled = results.filter((result) => result.status === 'fulfilled');
    const rejected = results.filter((result) => result.status === 'rejected');

    expect(fulfilled).toHaveLength(1);
    expect(rejected).toHaveLength(1);
    expect((rejected[0] as PromiseRejectedResult).reason).toMatchObject({
      status: 409,
      code: 'BOOKING_OVERLAP',
    });
    expect(await prisma.booking.count({ where: { userId: studentId } })).toBe(1);
  });

  it('allows a neighbouring slot for a user who already booked', async () => {
    await createBooking({
      dormId: DORM_ID,
      userId: studentId,
      machineId: machineOneId,
      date: '2026-12-06',
      start: '15:00',
      now: NOW,
    });

    await expect(
      createBooking({
        dormId: DORM_ID,
        userId: studentId,
        machineId: machineTwoId,
        date: '2026-12-06',
        start: '17:00',
        now: NOW,
      }),
    ).resolves.toMatchObject({ start: '17:00' });
  });

  it('allows booking the same time again after cancelling', async () => {
    const first = await createBooking({
      dormId: DORM_ID,
      userId: studentId,
      machineId: machineOneId,
      date: '2026-12-06',
      start: '15:00',
      now: NOW,
    });

    await cancelBooking({ bookingId: first.id, userId: studentId, role: 'student', now: NOW });

    await expect(
      createBooking({
        dormId: DORM_ID,
        userId: studentId,
        machineId: machineTwoId,
        date: '2026-12-06',
        start: '15:00',
        now: NOW,
      }),
    ).resolves.toMatchObject({ start: '15:00' });
  });

  it('rejects a machine outside the dorm', async () => {
    await expect(
      createBooking({
        dormId: DORM_ID,
        userId: studentId,
        machineId: 'missing-machine',
        date: '2026-12-06',
        start: '15:00',
        now: NOW,
      }),
    ).rejects.toMatchObject({ status: 404, code: 'MACHINE_UNAVAILABLE' });
  });

  it('rejects a broken machine', async () => {
    await prisma.machine.update({
      where: { id: machineOneId },
      data: { status: 'broken' },
    });

    await expect(
      createBooking({
        dormId: DORM_ID,
        userId: studentId,
        machineId: machineOneId,
        date: '2026-12-06',
        start: '15:00',
        now: NOW,
      }),
    ).rejects.toMatchObject({ status: 404, code: 'MACHINE_UNAVAILABLE' });
  });

  it('validates the date and time format', async () => {
    const base = {
      dormId: DORM_ID,
      userId: studentId,
      machineId: machineOneId,
      now: NOW,
    };

    await expect(createBooking({ ...base, date: '06.12.2026', start: '15:00' })).rejects.toThrow(
      BookingError,
    );
    await expect(
      createBooking({ ...base, date: '2026-12-06', start: '25:00' }),
    ).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
  });

  it('enforces the weekly limit for one user', async () => {
    const slots = ['15:00', '17:00', '19:00'];

    for (const start of slots) {
      await createBooking({
        dormId: DORM_ID,
        userId: studentId,
        machineId: machineOneId,
        date: '2026-12-06',
        start,
        now: NOW,
      });
    }

    await expect(
      createBooking({
        dormId: DORM_ID,
        userId: studentId,
        machineId: machineTwoId,
        date: '2026-12-06',
        start: '21:00',
        now: NOW,
      }),
    ).rejects.toMatchObject({ status: 409, code: 'WEEKLY_LIMIT_REACHED' });

    await expect(
      createBooking({
        dormId: DORM_ID,
        userId: otherStudentId,
        machineId: machineTwoId,
        date: '2026-12-06',
        start: '15:00',
        now: NOW,
      }),
    ).resolves.toMatchObject({ start: '15:00' });
  });
});

describe('updateMachineStatus', () => {
  it('cancels future bookings, notifies users and frees the weekly limit', async () => {
    await createBooking({
      dormId: DORM_ID,
      userId: studentId,
      machineId: machineOneId,
      date: '2026-12-06',
      start: '15:00',
      now: NOW,
    });
    await createBooking({
      dormId: DORM_ID,
      userId: studentId,
      machineId: machineOneId,
      date: '2026-12-06',
      start: '17:00',
      now: NOW,
    });
    await createBooking({
      dormId: DORM_ID,
      userId: studentId,
      machineId: machineTwoId,
      date: '2026-12-06',
      start: '19:00',
      now: NOW,
    });
    await prisma.booking.create({
      data: {
        userId: studentId,
        machineId: machineOneId,
        date: '2000-01-01',
        start: '15:00',
        end: '17:00',
      },
    });

    const result = await updateMachineStatus({
      dormId: DORM_ID,
      machineId: machineOneId,
      status: 'broken',
      now: NOW,
    });

    expect(result).toMatchObject({
      machine: { id: machineOneId, status: 'broken' },
      cancelledBookings: 2,
    });

    const notifications = await prisma.notification.findMany({ where: { userId: studentId } });

    expect(notifications).toHaveLength(2);
    expect(notifications.every((item) => item.type === 'booking_cancelled_machine_broken')).toBe(
      true,
    );
    expect(notifications[0]?.machineName).toBe('Машинка 1');

    const pastBooking = await prisma.booking.findFirst({
      where: { machineId: machineOneId, date: '2000-01-01' },
    });

    expect(pastBooking).not.toBeNull();

    // The two cancelled slots no longer count towards the three-per-week limit.
    await expect(
      createBooking({
        dormId: DORM_ID,
        userId: studentId,
        machineId: machineTwoId,
        date: '2026-12-06',
        start: '21:00',
        now: NOW,
      }),
    ).resolves.toMatchObject({ start: '21:00' });
  });
});

describe('getSlots', () => {
  it('marks the current user booking as mine and others as booked', async () => {
    await createBooking({
      dormId: DORM_ID,
      userId: studentId,
      machineId: machineOneId,
      date: '2026-12-06',
      start: '15:00',
      now: NOW,
    });

    const forOwner = await getSlots({ dormId: DORM_ID, date: '2026-12-06', userId: studentId });
    const forOther = await getSlots({
      dormId: DORM_ID,
      date: '2026-12-06',
      userId: otherStudentId,
    });

    expect(forOwner.find((slot) => slot.start === '15:00')?.status).toBe('mine');
    expect(forOther.find((slot) => slot.start === '15:00')?.status).toBe('booked');
    expect(forOther.filter((slot) => slot.machineId === machineOneId)).toHaveLength(6);
  });

  it('marks all slots of a broken machine as broken', async () => {
    await prisma.machine.update({
      where: { id: machineOneId },
      data: { status: 'broken' },
    });

    const slots = await getSlots({ dormId: DORM_ID, date: '2026-12-06', userId: studentId });
    const brokenSlots = slots.filter((slot) => slot.machineId === machineOneId);

    expect(brokenSlots).toHaveLength(6);
    expect(brokenSlots.every((slot) => slot.status === 'broken')).toBe(true);
  });

  it('rejects an invalid date', async () => {
    await expect(
      getSlots({ dormId: DORM_ID, date: '2026-13-01', userId: studentId }),
    ).rejects.toMatchObject({ status: 400, code: 'VALIDATION_ERROR' });
  });
});

describe('cancelBooking', () => {
  async function bookSlot(start = '15:00'): Promise<string> {
    const booking = await createBooking({
      dormId: DORM_ID,
      userId: studentId,
      machineId: machineOneId,
      date: '2026-12-06',
      start,
      now: NOW,
    });

    return booking.id;
  }

  it('lets the owner cancel exactly at the cutoff', async () => {
    const bookingId = await bookSlot();

    await expect(
      cancelBooking({
        bookingId,
        userId: studentId,
        role: 'student',
        now: new Date('2026-12-06T08:00:00Z'),
      }),
    ).resolves.toBeUndefined();

    expect(await prisma.booking.count()).toBe(0);
  });

  it('rejects a cancellation later than the cutoff', async () => {
    const bookingId = await bookSlot();

    await expect(
      cancelBooking({
        bookingId,
        userId: studentId,
        role: 'student',
        now: new Date('2026-12-06T08:01:00Z'),
      }),
    ).rejects.toMatchObject({ status: 409, code: 'CANCEL_TOO_LATE' });
  });

  it('rejects cancelling a booking of another student', async () => {
    const bookingId = await bookSlot();

    await expect(
      cancelBooking({
        bookingId,
        userId: otherStudentId,
        role: 'student',
        now: NOW,
      }),
    ).rejects.toMatchObject({ status: 403, code: 'FORBIDDEN' });
  });

  it('lets an admin cancel any booking at any time', async () => {
    const bookingId = await bookSlot();

    await expect(
      cancelBooking({
        bookingId,
        userId: adminId,
        role: 'admin',
        now: new Date('2026-12-06T08:59:00Z'),
      }),
    ).resolves.toBeUndefined();
  });

  it('returns not found for a missing booking', async () => {
    await expect(
      cancelBooking({
        bookingId: 'missing-booking',
        userId: studentId,
        role: 'student',
        now: NOW,
      }),
    ).rejects.toMatchObject({ status: 404, code: 'NOT_FOUND' });
  });
});

describe('listMyBookings', () => {
  it('returns only future bookings sorted by time', async () => {
    await createBooking({
      dormId: DORM_ID,
      userId: studentId,
      machineId: machineOneId,
      date: '2026-12-06',
      start: '17:00',
      now: NOW,
    });
    await createBooking({
      dormId: DORM_ID,
      userId: studentId,
      machineId: machineOneId,
      date: '2026-12-06',
      start: '15:00',
      now: NOW,
    });
    await prisma.booking.create({
      data: {
        userId: studentId,
        machineId: machineTwoId,
        date: '2026-12-04',
        start: '15:00',
        end: '17:00',
      },
    });

    const bookings = await listMyBookings({ dormId: DORM_ID, userId: studentId, now: NOW });

    expect(bookings.map((booking) => booking.start)).toEqual(['15:00', '17:00']);
    expect(bookings.every((booking) => booking.date === '2026-12-06')).toBe(true);
  });
});
