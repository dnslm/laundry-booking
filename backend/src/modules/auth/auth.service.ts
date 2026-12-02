import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { Prisma } from '@prisma/client';
import { prisma } from '../../lib/prisma.js';
import type { LoginInput, RegisterInput } from './auth.schemas.ts';

function getJwtSecret(): string {
  const secret = process.env.JWT_SECRET;

  if (!secret) {
    throw new Error('JWT_SECRET is not configured');
  }

  return secret;
}

function createToken(userId: string): string {
  return jwt.sign({}, getJwtSecret(), {
    subject: userId,
    expiresIn: '7d',
  });
}

function toPublicUser(user: {
  id: string;
  login: string;
  firstName: string;
  lastName: string;
  room: string;
  contactType: 'phone' | 'telegram' | 'vk';
  contactValue: string;
  role: 'student' | 'admin';
  dormId: string;
}) {
  return {
    id: user.id,
    login: user.login,
    firstName: user.firstName,
    lastName: user.lastName,
    room: user.room,
    contactType: user.contactType,
    contactValue: user.contactValue,
    role: user.role,
    dormId: user.dormId,
  };
}

export async function register(input: RegisterInput) {
  const dorm = await prisma.dorm.findFirst({
    select: { id: true },
  });

  if (!dorm) {
    const error = new Error('Регистрация временно недоступна') as Error & {
      status: number;
      code: string;
    };
    error.status = 503;
    error.code = 'dorm_not_configured';
    throw error;
  }

  const passwordHash = await bcrypt.hash(input.password, 12);

  try {
    const user = await prisma.user.create({
      data: {
        login: input.login,
        passwordHash,
        firstName: input.firstName,
        lastName: input.lastName,
        room: input.room,
        contactType: input.contactType,
        contactValue: input.contactValue,
        dormId: dorm.id,
        role: 'student',
      },
    });

    return {
      token: createToken(user.id),
      user: toPublicUser(user),
    };
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      const conflict = new Error('Этот логин уже занят') as Error & {
        status: number;
        code: string;
      };
      conflict.status = 409;
      conflict.code = 'login_already_exists';
      throw conflict;
    }

    throw error;
  }
}

export async function login(input: LoginInput) {
  const user = await prisma.user.findUnique({
    where: { login: input.login },
  });

  const passwordMatches = user
    ? await bcrypt.compare(input.password, user.passwordHash)
    : await bcrypt.compare(
        input.password,
        '$2b$12$C6UzMDM.H6dfI/f/IKcEe.5vYq3l6F6mZpYJ4G0gQ0h6M7Q0wQ0wK',
      );

  if (!user || !passwordMatches) {
    const error = new Error('Неверный логин или пароль') as Error & {
      status: number;
      code: string;
    };
    error.status = 401;
    error.code = 'invalid_credentials';
    throw error;
  }

  return {
    token: createToken(user.id),
    user: toPublicUser(user),
  };
}

export async function getCurrentUser(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
  });

  return user ? toPublicUser(user) : null;
}
