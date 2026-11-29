// Pure checks on what the attestor returned. They fail closed:
// if a shape is not recognised, no badge is shown.
import { CLAIM, REQUEST_PATH, REQUEST_VALUES } from './config';

function parseJson(raw: unknown): unknown {
  if (typeof raw !== 'string') return raw;
  try { return JSON.parse(raw); } catch { return undefined; }
}

/** True only if attConditions contains exactly the claim we asked for. */
export function hasExpectedCondition(raw: unknown): boolean {
  const walk = (node: unknown): boolean => {
    const n = parseJson(node);
    if (Array.isArray(n)) return n.some(walk);
    if (!n || typeof n !== 'object') return false;
    const o = n as Record<string, unknown>;
    if (o.field === CLAIM.field) return o.op === CLAIM.op && String(o.value) === CLAIM.value;
    return Object.values(o).some((v) => typeof v === 'object' && walk(v));
  };
  return walk(raw);
}

/**
 * A comparison produces true OR false, so an attestation can exist for a claim
 * that is not met. Require an explicit true for our field.
 */
export function conditionIsTrue(rawData: unknown): boolean {
  const data = parseJson(rawData);
  if (!data || typeof data !== 'object' || Array.isArray(data)) return false;
  const value = (data as Record<string, unknown>)[CLAIM.field];
  return value === true || value === 'true';
}

/** True only if the proven request kept the owner:@me and public-only filters. */
export function isExpectedRequest(raw: unknown): boolean {
  const request = parseJson(raw) as { url?: unknown } | undefined;
  try {
    const url = new URL(String(request?.url));
    const payloads = url.searchParams.getAll('payload');
    if (url.origin !== 'https://github.com' || url.pathname !== REQUEST_PATH) return false;
    if (payloads.length !== 1 || Array.from(url.searchParams.keys()).length !== 1) return false;
    const strings: string[] = [];
    const walk = (node: unknown) => {
      if (!node || typeof node !== 'object') return;
      for (const [key, value] of Object.entries(node)) {
        if (key === 's' && typeof value === 'string') strings.push(value);
        else walk(value);
      }
    };
    walk(JSON.parse(payloads[0]));
    return JSON.stringify(strings) === JSON.stringify(REQUEST_VALUES);
  } catch {
    return false;
  }
}

/** Accepts seconds or milliseconds; returns milliseconds, or null if unusable. */
export function toMillis(timestamp: unknown): number | null {
  const n = Number(timestamp);
  if (!Number.isFinite(n) || n <= 0) return null;
  return n < 1e12 ? n * 1000 : n;
}
