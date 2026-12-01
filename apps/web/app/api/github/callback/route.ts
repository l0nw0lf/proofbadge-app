// Step 2: GitHub sends the visitor back. Read who signed in, then forget the token.
import { NextRequest, NextResponse } from 'next/server';
import { env, signInReady } from '@/lib/server/env';
import { SESSION_COOKIE, SESSION_SECONDS, STATE_COOKIE, cookieOptions, seal, unseal, type State } from '@/lib/server/session';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const { siteUrl, clientId, clientSecret } = env();
  const back = (result: 'ok' | 'cancelled' | 'failed') => {
    const response = NextResponse.redirect(`${siteUrl}/?github=${result}#live`);
    response.cookies.delete(STATE_COOKIE);
    return response;
  };
  if (!signInReady()) return back('failed');
  if (request.nextUrl.searchParams.get('error')) return back('cancelled');

  const code = request.nextUrl.searchParams.get('code');
  const saved = unseal<State>('state', request.cookies.get(STATE_COOKIE)?.value);
  if (!code || !saved || request.nextUrl.searchParams.get('state') !== saved.state) return back('failed');

  try {
    const tokenReply = await fetch('https://github.com/login/oauth/access_token', {
      method: 'POST',
      headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
      body: JSON.stringify({ client_id: clientId, client_secret: clientSecret, code, redirect_uri: `${siteUrl}/api/github/callback` }),
      cache: 'no-store',
      signal: AbortSignal.timeout(10_000),
    });
    const token = (await tokenReply.json())?.access_token;
    if (typeof token !== 'string' || !token) return back('failed');

    const userReply = await fetch('https://api.github.com/user', {
      headers: { Accept: 'application/vnd.github+json', Authorization: `Bearer ${token}`, 'User-Agent': 'ProofBadge' },
      cache: 'no-store',
      signal: AbortSignal.timeout(10_000),
    });
    const user = userReply.ok ? await userReply.json() : null;
    if (typeof user?.login !== 'string' || !/^[A-Za-z0-9-]{1,39}$/.test(user.login) || !Number.isInteger(user?.id)) {
      return back('failed');
    }

    const response = back('ok');
    response.cookies.set(
      SESSION_COOKIE,
      seal('session', { wallet: saved.wallet, login: user.login, githubId: user.id }, SESSION_SECONDS),
      cookieOptions(SESSION_SECONDS),
    );
    return response;
  } catch {
    return back('failed');
  }
}
