import { execFileSync } from 'node:child_process';
import { rmSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import jwt from 'jsonwebtoken';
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
const { requireAuth, requireRole } = await import('../../middleware/auth.js');
const { errorHandler } = await import('../../middleware/errors.js');

interface AuthResponseBody {
  token: string;
  user: {
    id: string;
    login: string;
    firstName: string;
    lastName: string;
    room: string;
    contactType: string;
    contactValue: string;
    role: string;
    dormId: string;
  };
}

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

async function registerUser(login = 'student01'): Promise<AuthResponseBody> {
  const response = await request(app).post('/api/auth/register').send(registrationPayload(login));

  expect(response.status).toBe(201);

  return response.body as AuthResponseBody;
}

const roleApp = express();

roleApp.get('/admin-only', requireAuth, requireRole('admin'), (req, res) => {
  res.json({ role: req.user?.role });
});
roleApp.use(errorHandler);

beforeAll(() => {
  resetSchema();
});

beforeEach(async () => {
  await prisma.booking.deleteMany();
  await prisma.machine.deleteMany();
  await prisma.user.deleteMany();
  await prisma.dorm.deleteMany();
  await prisma.dorm.create({ data: { name: 'Тестовое общежитие' } });
});

afterAll(async () => {
  await prisma.$disconnect();
  rmSync(testDatabasePath, { force: true });
  rmSync(`${testDatabasePath}-journal`, { force: true });
});

describe('POST /api/auth/register', () => {
  it('creates a student and returns a token without the password hash', async () => {
    const response = await request(app)
      .post('/api/auth/register')
      .send(registrationPayload(' Student01 '));

    expect(response.status).toBe(201);
    expect(response.body).toMatchObject({
      user: { login: 'student01', role: 'student' },
    });
    expect(response.body.token).toEqual(expect.any(String));
    expect(response.body.user).not.toHaveProperty('passwordHash');

    const stored = await prisma.user.findUniqueOrThrow({ where: { login: 'student01' } });

    expect(stored.passwordHash).not.toBe('password123');
    expect(stored.passwordHash.startsWith('$2')).toBe(true);
  });

  it('rejects a duplicate login and points to the login field', async () => {
    await registerUser();

    const response = await request(app)
      .post('/api/auth/register')
      .send(registrationPayload('student01'));

    expect(response.status).toBe(409);
    expect(response.body.error).toMatchObject({
      code: 'LOGIN_TAKEN',
      field: 'login',
      message: 'Этот логин уже занят.',
    });
  });

  it('returns field errors for invalid input', async () => {
    const response = await request(app).post('/api/auth/register').send({ login: 'x' });

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');
    expect(response.body.error.fields.login).toEqual(expect.any(String));
    expect(response.body.error.fields.password).toEqual(expect.any(String));
  });

  it('returns 503 when the dorm is not configured', async () => {
    await prisma.dorm.deleteMany();

    const response = await request(app)
      .post('/api/auth/register')
      .send(registrationPayload('student01'));

    expect(response.status).toBe(503);
    expect(response.body.error.code).toBe('DORM_NOT_CONFIGURED');
  });
});

describe('POST /api/auth/login', () => {
  it('normalizes the login and returns a working token', async () => {
    await registerUser();

    const response = await request(app)
      .post('/api/auth/login')
      .send({ login: ' STUDENT01 ', password: 'password123' });

    expect(response.status).toBe(200);
    expect(response.body.user.login).toBe('student01');
    expect(response.body.token).toEqual(expect.any(String));
  });

  it('returns the same 401 for an unknown login and a wrong password', async () => {
    await registerUser();

    const wrongPassword = await request(app)
      .post('/api/auth/login')
      .send({ login: 'student01', password: 'wrong-password' });
    const unknownLogin = await request(app)
      .post('/api/auth/login')
      .send({ login: 'unknown', password: 'wrong-password' });

    expect(wrongPassword.status).toBe(401);
    expect(unknownLogin.status).toBe(401);
    expect(wrongPassword.body).toEqual(unknownLogin.body);
    expect(wrongPassword.body.error.code).toBe('INVALID_CREDENTIALS');
  });
});

describe('GET /api/auth/me', () => {
  it('returns the current user for a valid token', async () => {
    const auth = await registerUser();

    const response = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${auth.token}`);

    expect(response.status).toBe(200);
    expect(response.body.user).toMatchObject({
      login: 'student01',
      role: 'student',
    });
    expect(response.body.user).not.toHaveProperty('passwordHash');
  });

  it('rejects a missing or malformed token', async () => {
    const missing = await request(app).get('/api/auth/me');
    const malformed = await request(app)
      .get('/api/auth/me')
      .set('Authorization', 'Bearer not-a-token');

    expect(missing.status).toBe(401);
    expect(missing.body.error.code).toBe('UNAUTHORIZED');
    expect(malformed.status).toBe(401);
    expect(malformed.body.error.code).toBe('UNAUTHORIZED');
  });

  it('rejects an expired token', async () => {
    await registerUser();
    const user = await prisma.user.findUniqueOrThrow({ where: { login: 'student01' } });
    const expiredToken = jwt.sign({}, process.env.JWT_SECRET!, {
      subject: user.id,
      expiresIn: '-1s',
    });

    const response = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${expiredToken}`);

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe('UNAUTHORIZED');
  });
});

describe('requireRole', () => {
  it('forbids a student', async () => {
    const auth = await registerUser();

    const response = await request(roleApp)
      .get('/admin-only')
      .set('Authorization', `Bearer ${auth.token}`);

    expect(response.status).toBe(403);
    expect(response.body.error.code).toBe('FORBIDDEN');
  });

  it('allows an admin', async () => {
    await registerUser('admin01');
    await prisma.user.update({ where: { login: 'admin01' }, data: { role: 'admin' } });

    const login = await request(app)
      .post('/api/auth/login')
      .send({ login: 'admin01', password: 'password123' });

    const response = await request(roleApp)
      .get('/admin-only')
      .set('Authorization', `Bearer ${login.body.token}`);

    expect(response.status).toBe(200);
    expect(response.body.role).toBe('admin');
  });
});
