// Signed, short-lived cookies. They are tamper-proof, not secret from their owner,
// and never hold a GitHub token.
import { createHmac, timingSafeEqual } from 'crypto';
import { env } from './env';

export const STATE_COOKIE = 'pb_state';
export const SESSION_COOKIE = 'pb_session';
export const STATE_SECONDS = 10 * 60;
export const SESSION_SECONDS = 15 * 60;

export type State = { state: string; wallet: string };
export type Session = { wallet: string; login: string; githubId: number };

function mac(kind: string, body: string): Buffer {
  return createHmac('sha256', env().sessionSecret).update(`${kind}.${body}`).digest();
}

export function seal(kind: string, value: object, seconds: number): string {
  const body = Buffer.from(JSON.stringify({ ...value, exp: Date.now() + seconds * 1000 })).toString('base64url');
  return `${body}.${mac(kind, body).toString('base64url')}`;
}

export function unseal<T>(kind: string, token: string | undefined): T | null {
  if (!token || env().sessionSecret.length < 32) return null;
  const [body, signature, extra] = token.split('.');
  if (!body || !signature || extra !== undefined) return null;
  const given = Buffer.from(signature, 'base64url');
  const expected = mac(kind, body);
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return null;
  try {
    const value = JSON.parse(Buffer.from(body, 'base64url').toString());
    return typeof value?.exp === 'number' && value.exp > Date.now() ? (value as T) : null;
  } catch {
    return null;
  }
}

export function cookieOptions(seconds: number) {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax' as const,
    path: '/',
    maxAge: seconds,
  };
}
