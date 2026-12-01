// Step 1: check that the visitor controls the wallet, then send them to GitHub.
import { randomBytes } from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import { isAddress, verifyMessage } from 'viem';
import { linkMessage } from '@/lib/linkMessage';
import { env, proofReady } from '@/lib/server/env';
import { SESSION_COOKIE, STATE_COOKIE, STATE_SECONDS, cookieOptions, seal } from '@/lib/server/session';

export const dynamic = 'force-dynamic';

const fail = (error: string, status: number) => NextResponse.json({ error }, { status });

export async function POST(request: NextRequest) {
  const { siteUrl, clientId } = env();
  if (!proofReady()) return fail('GitHub sign-in is not set up yet.', 503);
  if (request.headers.get('origin') !== siteUrl) return fail('Open ProofBadge at its main address and try again.', 403);

  const body = await request.json().catch(() => null);
  const wallet = String(body?.wallet ?? '');
  const issuedAt = Number(body?.issuedAt);
  const signature = String(body?.signature ?? '');
  if (!isAddress(wallet) || !Number.isFinite(issuedAt) || !/^0x[0-9a-fA-F]+$/.test(signature)) {
    return fail('The wallet request was not valid.', 400);
  }
  if (Math.abs(Date.now() - issuedAt) > 5 * 60 * 1000) {
    return fail('The wallet message expired. Check your computer clock and try again.', 400);
  }
  const signed = await verifyMessage({
    address: wallet,
    message: linkMessage(wallet, siteUrl, issuedAt),
    signature: signature as `0x${string}`,
  }).catch(() => false);
  if (!signed) return fail('The wallet signature did not match.', 401);

  const state = randomBytes(24).toString('base64url');
  const url = new URL('https://github.com/login/oauth/authorize');
  url.searchParams.set('client_id', clientId);
  url.searchParams.set('redirect_uri', `${siteUrl}/api/github/callback`);
  url.searchParams.set('state', state);
  url.searchParams.set('allow_signup', 'false');
  // No scope is requested: this gives read-only access to public information.

  const response = NextResponse.json({ url: url.toString() });
  response.cookies.set(STATE_COOKIE, seal('state', { state, wallet: wallet.toLowerCase() }, STATE_SECONDS), cookieOptions(STATE_SECONDS));
  response.cookies.delete(SESSION_COOKIE);
  return response;
}
