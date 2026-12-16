import { createHmac, timingSafeEqual } from 'node:crypto';

import type { ApiRequest, ApiResponse } from './supabase.ts';

interface AuthRequest extends ApiRequest {
  headers?: Record<string, string | string[] | undefined>;
}

const SESSION_COOKIE = 'sunny_admin_session';
const SESSION_LIFETIME_SECONDS = 8 * 60 * 60;

function getSecret(name: 'ADMIN_PASSWORD' | 'ADMIN_SESSION_SECRET'): string {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(`Set ${name} in the Vercel project environment variables.`);
  return value;
}

function sign(value: string, secret: string): string {
  return createHmac('sha256', secret).update(value).digest('hex');
}

function isEqual(left: string, right: string): boolean {
  const leftHash = createHmac('sha256', 'sunny-island-password-check').update(left).digest();
  const rightHash = createHmac('sha256', 'sunny-island-password-check').update(right).digest();
  return timingSafeEqual(leftHash, rightHash) && left.length === right.length;
}

export function authenticateAdmin(password: unknown): boolean {
  const expected = getSecret('ADMIN_PASSWORD');
  return typeof password === 'string' && isEqual(password, expected);
}

export function createAdminSessionCookie(): string {
  const expiresAt = Math.floor(Date.now() / 1000) + SESSION_LIFETIME_SECONDS;
  const payload = String(expiresAt);
  const signature = sign(payload, getSecret('ADMIN_SESSION_SECRET'));
  return `${SESSION_COOKIE}=${payload}.${signature}; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=${SESSION_LIFETIME_SECONDS}`;
}

export function clearAdminSessionCookie(): string {
  return `${SESSION_COOKIE}=; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=0`;
}

export function hasAdminSession(req: AuthRequest): boolean {
  const cookieHeader = req.headers?.cookie;
  const cookie = Array.isArray(cookieHeader) ? cookieHeader.join(';') : cookieHeader || '';
  const token = cookie.split(';').map((part) => part.trim())
    .find((part) => part.startsWith(`${SESSION_COOKIE}=`))
    ?.slice(SESSION_COOKIE.length + 1);
  if (!token) return false;

  const [expiresAt, signature] = token.split('.');
  if (!expiresAt || !signature || !/^\d+$/.test(expiresAt)) return false;
  if (Number(expiresAt) <= Math.floor(Date.now() / 1000)) return false;

  const expected = sign(expiresAt, getSecret('ADMIN_SESSION_SECRET'));
  const actualBytes = Buffer.from(signature, 'hex');
  const expectedBytes = Buffer.from(expected, 'hex');
  return actualBytes.length === expectedBytes.length && timingSafeEqual(actualBytes, expectedBytes);
}

export function requireAdminSession(req: AuthRequest, res: ApiResponse): boolean {
  if (hasAdminSession(req)) return true;
  res.status(401).json({ error: 'Войдите в панель администратора' });
  return false;
}
