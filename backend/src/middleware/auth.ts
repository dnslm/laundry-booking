import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { ApiError } from '../lib/apiError.js';
import { verifyToken } from '../lib/jwt.js';
import { prisma } from '../lib/prisma.js';
import { normalizeRole, type UserRole } from '../lib/roles.js';

export interface AuthUser {
  id: string;
  role: UserRole;
  dormId: string;
}

declare module 'express-serve-static-core' {
  interface Request {
    user?: AuthUser;
  }
}

function unauthorized(message = 'Требуется вход.'): ApiError {
  return new ApiError(401, 'UNAUTHORIZED', message);
}

export async function requireAuth(req: Request, _res: Response, next: NextFunction): Promise<void> {
  try {
    const authorization = req.headers.authorization;
    const match = authorization ? /^Bearer\s+(.+)$/i.exec(authorization) : null;

    if (!match) {
      next(unauthorized());
      return;
    }

    let userId: string;

    try {
      userId = verifyToken(match[1].trim());
    } catch (error) {
      if (error instanceof jwt.JsonWebTokenError) {
        next(unauthorized('Недействительный или истёкший токен.'));
        return;
      }

      throw error;
    }

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, role: true, dormId: true },
    });

    if (!user) {
      next(unauthorized());
      return;
    }

    req.user = {
      id: user.id,
      role: normalizeRole(user.role),
      dormId: user.dormId,
    };

    next();
  } catch (error) {
    next(error);
  }
}

export function requireRole(role: UserRole) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      next(unauthorized());
      return;
    }

    if (req.user.role !== role) {
      next(new ApiError(403, 'FORBIDDEN', 'Недостаточно прав.'));
      return;
    }

    next();
  };
}
