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
 * A comparison produces true OR false, so a record can exist for a claim
 * that is not met. Require an explicit true for our field.
 */
export function conditionIsTrue(rawData: unknown): boolean {
  let data: unknown = rawData;
  if (typeof data === 'string') {
    try { data = JSON.parse(data); } catch { return false; }
  }
  if (!data || typeof data !== 'object' || Array.isArray(data)) return false;
  const value = (data as Record<string, unknown>)[CLAIM.key];
  return value === true || value === 'true';
}

/** The record must have asked the same question about the same field. */
export function isExpectedResolve(raw: unknown): boolean {
  if (!Array.isArray(raw) || raw.length !== 1) return false;
  const list = (raw[0] as { oneUrlResponseResolve?: unknown })?.oneUrlResponseResolve;
  if (!Array.isArray(list) || list.length !== 1) return false;
  const r = list[0] as { keyName?: unknown; parsePath?: unknown };
  return r?.keyName === CLAIM.key && r?.parsePath === CLAIM.path;
}

/** The comparison and the number must also match what we asked for. */
export function hasExpectedCondition(raw: unknown): boolean {
  const walk = (node: unknown): boolean => {
    let n: unknown = node;
    if (typeof n === 'string') {
      try { n = JSON.parse(n); } catch { return false; }
    }
    if (!n || typeof n !== 'object') return false;
    const o = n as Record<string, unknown>;
    if (o.op === CLAIM.op && String(o.value) === CLAIM.value) return true;
    return Object.values(o).some(walk);
  };
  return walk(raw);
}

/** Accepts seconds or milliseconds; returns milliseconds, or null if unusable. */
export function toMillis(timestamp: unknown): number | null {
  const n = Number(timestamp);
  if (!Number.isFinite(n) || n <= 0) return null;
  return n < 1e12 ? n * 1000 : n;
}
