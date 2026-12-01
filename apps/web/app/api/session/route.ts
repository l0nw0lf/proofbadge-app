import { NextRequest, NextResponse } from 'next/server';
import { env, proofReady } from '@/lib/server/env';
import { SESSION_COOKIE, unseal, type Session } from '@/lib/server/session';

export const dynamic = 'force-dynamic';

export function GET(request: NextRequest) {
  const session = unseal<Session>('session', request.cookies.get(SESSION_COOKIE)?.value);
  return NextResponse.json(
    { ready: proofReady(), user: session ? { wallet: session.wallet, login: session.login } : null },
    { headers: { 'Cache-Control': 'no-store' } },
  );
}

export function DELETE(request: NextRequest) {
  if (request.headers.get('origin') !== env().siteUrl) return NextResponse.json({ error: 'Not allowed.' }, { status: 403 });
  const response = NextResponse.json({ ok: true });
  response.cookies.delete(SESSION_COOKIE);
  return response;
}
