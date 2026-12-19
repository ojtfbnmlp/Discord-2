import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';

function accessSecret(): string {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error('JWT_SECRET must be configured with at least 32 characters.');
  }
  return secret;
}

export function createAccessToken(userId: string): string {
  return jwt.sign({ sub: userId }, accessSecret(), { expiresIn: '15m', issuer: 'pulsecord' });
}

export function verifyAccessToken(token: string): string {
  const payload = jwt.verify(token, accessSecret(), { issuer: 'pulsecord' });
  if (typeof payload === 'string' || typeof payload.sub !== 'string') {
    throw new Error('Invalid access token.');
  }
  return payload.sub;
}

export function requireAuth(req: Request, res: Response, next: NextFunction): void {
  const authorization = req.headers.authorization;
  if (!authorization?.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  try {
    req.userId = verifyAccessToken(authorization.slice(7));
    next();
  } catch {
    res.status(401).json({ error: 'Invalid or expired access token.' });
  }
}
