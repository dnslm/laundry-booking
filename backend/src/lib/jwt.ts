import jwt from 'jsonwebtoken';

const TOKEN_TTL = '24h';

export function getJwtSecret(): string {
  const secret = process.env.JWT_SECRET;

  if (!secret) {
    throw new Error('JWT_SECRET is not configured');
  }

  return secret;
}

export function assertJwtSecret(): void {
  getJwtSecret();
}

export function createToken(userId: string): string {
  return jwt.sign({}, getJwtSecret(), {
    subject: userId,
    expiresIn: TOKEN_TTL,
  });
}

export function verifyToken(token: string): string {
  const payload = jwt.verify(token, getJwtSecret());

  if (typeof payload === 'string' || typeof payload.sub !== 'string') {
    throw new jwt.JsonWebTokenError('Invalid token payload');
  }

  return payload.sub;
}
