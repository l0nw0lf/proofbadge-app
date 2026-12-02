// Pure checks on the confirmed Base Sepolia record. They fail closed:
// if a shape is not recognised, no badge is shown.
import { CLAIM } from './config';

export function profileUrl(login: string): string {
  return `https://api.github.com/users/${encodeURIComponent(login)}`;
}

/** The record must contain exactly one request: this user's public profile. */
export function isExpectedRequest(request: unknown, login: string): boolean {
  if (!Array.isArray(request) || request.length !== 1) return false;
  const r = request[0] as { url?: unknown; method?: unknown } | undefined;
  return r?.url === profileUrl(login) && String(r?.method).toUpperCase() === 'GET';
}

/**
 * Primus returns the public repo count as attested data. The app itself compares it
 * with the minimum, so a result is never taken on trust. Returns null if unusable.
 */
export function repoCount(rawData: unknown): number | null {
  let data: unknown = rawData;
  if (typeof data === 'string') {
    try { data = JSON.parse(data); } catch { return null; }
  }
  if (!data || typeof data !== 'object' || Array.isArray(data)) return null;
  const value = (data as Record<string, unknown>)[CLAIM.key];
  const n = typeof value === 'number' ? value : typeof value === 'string' && /^\d{1,9}$/.test(value) ? Number(value) : NaN;
  return Number.isInteger(n) && n >= 0 ? n : null;
}

export function meetsClaim(count: number | null): boolean {
  return count !== null && count >= CLAIM.min;
}

/** The record must have asked for the same field, with no extra rule attached. */
export function isExpectedResolve(raw: unknown): boolean {
  if (!Array.isArray(raw) || raw.length !== 1) return false;
  const list = (raw[0] as { oneUrlResponseResolve?: unknown })?.oneUrlResponseResolve;
  if (!Array.isArray(list) || list.length !== 1) return false;
  const r = list[0] as { keyName?: unknown; parsePath?: unknown };
  return r?.keyName === CLAIM.key && r?.parsePath === CLAIM.path;
}

/** Accepts seconds or milliseconds; returns milliseconds, or null if unusable. */
export function toMillis(timestamp: unknown): number | null {
  const n = Number(timestamp);
  if (!Number.isFinite(n) || n <= 0) return null;
  return n < 1e12 ? n * 1000 : n;
}
