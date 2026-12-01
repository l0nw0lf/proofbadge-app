// Step 3: run the Primus proof for the signed-in account only.
import { NextRequest, NextResponse } from 'next/server';
import { env, proofReady } from '@/lib/server/env';
import { ProofError, runProof } from '@/lib/server/primus';
import { SESSION_COOKIE, unseal, type Session } from '@/lib/server/session';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 300;

// These limits live in one server's memory. They slow down repeat use of the
// test wallet; they are not a strict limit across all servers.
const WAIT_MS = 2 * 60 * 1000;
const lastRun = new Map<number, number>();
let busy = false;

const fail = (error: string, status: number) => NextResponse.json({ error }, { status });

export async function POST(request: NextRequest) {
  const { siteUrl, walletKey } = env();
  if (!proofReady()) return fail('Live proofs are not set up yet.', 503);
  if (request.headers.get('origin') !== siteUrl) return fail('Open ProofBadge at its main address and try again.', 403);

  const session = unseal<Session>('session', request.cookies.get(SESSION_COOKIE)?.value);
  if (!session) return fail('Your GitHub sign-in expired. Sign in again.', 401);

  const body = await request.json().catch(() => null);
  if (String(body?.wallet ?? '').toLowerCase() !== session.wallet) {
    return fail('Your wallet changed. Sign in with GitHub again.', 409);
  }
  if (busy) return fail('Another proof is running. Try again in a few minutes.', 429);
  if (Date.now() - (lastRun.get(session.githubId) ?? 0) < WAIT_MS) {
    return fail('Please wait two minutes before trying again.', 429);
  }

  busy = true;
  lastRun.set(session.githubId, Date.now());
  try {
    const badge = await runProof(walletKey, String(body.wallet), session.login);
    return NextResponse.json({ badge }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    return fail(error instanceof ProofError ? error.publicMessage : 'The proof did not finish.', 502);
  } finally {
    busy = false;
  }
}
