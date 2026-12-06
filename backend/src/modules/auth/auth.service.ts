import { Prisma, type User } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { ApiError } from '../../lib/apiError.js';
import { createToken } from '../../lib/jwt.js';
import { normalizeRole, type UserRole } from '../../lib/roles.js';
import { prisma } from '../../lib/prisma.js';
import type { ContactType, LoginInput, RegisterInput } from './auth.schemas.js';

const BCRYPT_ROUNDS = 12;

// A real hash keeps the timing of "unknown login" close to "wrong password".
const DUMMY_PASSWORD_HASH = '$2b$12$4EslpcRil9Y3Ik3udPdjreJPWv7CAbqja/qZMw/KodwfScCDmVpra';

export interface PublicUser {
  id: string;
  login: string;
  firstName: string;
  lastName: string;
  room: string;
  contactType: ContactType;
  contactValue: string;
  role: UserRole;
  dormId: string;
}

export interface AuthResult {
  token: string;
  user: PublicUser;
}

function normalizeContactType(value: string): ContactType {
  return value === 'telegram' || value === 'vk' ? value : 'phone';
}

function toPublicUser(user: User): PublicUser {
  return {
    id: user.id,
    login: user.login,
    firstName: user.firstName,
    lastName: user.lastName,
    room: user.room,
    contactType: normalizeContactType(user.contactType),
    contactValue: user.contactValue,
    role: normalizeRole(user.role),
    dormId: user.dormId,
  };
}

function loginTakenError(): ApiError {
  return new ApiError(409, 'LOGIN_TAKEN', 'Этот логин уже занят.', { field: 'login' });
}

export async function register(input: RegisterInput): Promise<AuthResult> {
  const dorm = await prisma.dorm.findFirst({
    select: { id: true },
    orderBy: { createdAt: 'asc' },
  });

  if (!dorm) {
    throw new ApiError(
      503,
      'DORM_NOT_CONFIGURED',
      'Регистрация пока недоступна: общежитие не настроено.',
    );
  }

  const passwordHash = await bcrypt.hash(input.password, BCRYPT_ROUNDS);

  try {
    const user = await prisma.user.create({
      data: {
        login: input.login.trim().toLowerCase(),
        passwordHash,
        firstName: input.firstName,
        lastName: input.lastName,
        room: input.room,
        contactType: input.contactType,
        contactValue: input.contactValue,
        role: 'student',
        dormId: dorm.id,
      },
    });

    return {
      token: createToken(user.id),
      user: toPublicUser(user),
    };
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      throw loginTakenError();
    }

    throw error;
  }
}

export async function login(input: LoginInput): Promise<AuthResult> {
  const login = input.login.trim().toLowerCase();
  const user = await prisma.user.findUnique({ where: { login } });
  const passwordMatches = await bcrypt.compare(
    input.password,
    user?.passwordHash ?? DUMMY_PASSWORD_HASH,
  );

  if (!user || !passwordMatches) {
    throw new ApiError(401, 'INVALID_CREDENTIALS', 'Неверный логин или пароль.');
  }

  return {
    token: createToken(user.id),
    user: toPublicUser(user),
  };
}

export async function getCurrentUser(userId: string): Promise<PublicUser | null> {
  const user = await prisma.user.findUnique({ where: { id: userId } });

  return user ? toPublicUser(user) : null;
}
