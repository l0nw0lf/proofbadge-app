'use client';
import { useEffect, useRef, useState } from 'react';
import { useAccount, useConnect, useSignMessage } from 'wagmi';
import BadgeCard from '@/components/BadgeCard';
import { CLAIM_TEXT, type Badge } from '@/lib/config';
import { explainWalletError } from '@/lib/errors';
import { linkMessage } from '@/lib/linkMessage';

type Session = { ready: boolean; user: { wallet: string; login: string } | null };

const RETURN_NOTES: Record<string, string> = {
  cancelled: 'GitHub sign-in was cancelled.',
  failed: 'GitHub sign-in did not finish. Please try again.',
};

export default function LiveCheck() {
  const { address, isConnected } = useAccount();
  const { connectors, connectAsync } = useConnect();
  const { signMessageAsync } = useSignMessage();
  const [mounted, setMounted] = useState(false);
  const [session, setSession] = useState<Session | null>(null);
  const [working, setWorking] = useState<'' | 'wallet' | 'proof'>('');
  const [seconds, setSeconds] = useState(0);
  const [problem, setProblem] = useState('');
  const [badge, setBadge] = useState<Badge | null>(null);
  const wallet = useRef<string>();
  wallet.current = address?.toLowerCase();

  async function loadSession() {
    try {
      const response = await fetch('/api/session', { cache: 'no-store' });
      if (!response.ok) throw new Error('session');
      setSession(await response.json());
    } catch {
      setSession({ ready: false, user: null });
      setProblem('Could not reach ProofBadge. Reload the page to try again.');
    }
  }

  useEffect(() => {
    setMounted(true);
    const url = new URL(window.location.href);
    const result = url.searchParams.get('github');
    if (result) {
      setProblem(RETURN_NOTES[result] ?? '');
      url.searchParams.delete('github');
      window.history.replaceState(null, '', url.pathname + url.search + url.hash);
    }
    loadSession();
  }, []);

  useEffect(() => {
    if (working !== 'proof') return;
    setSeconds(0);
    const timer = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(timer);
  }, [working]);

  async function connect() {
    setProblem('');
    if (!(window as any).ethereum) {
      setProblem('No browser wallet was found. Install MetaMask, reload this page and try again.');
      return;
    }
    try {
      await connectAsync({ connector: connectors[0] });
    } catch (error) {
      setProblem(explainWalletError(error));
    }
  }

  async function signInWithGitHub() {
    if (!address) return;
    setProblem('');
    setWorking('wallet');
    try {
      const issuedAt = Date.now();
      const signature = await signMessageAsync({ message: linkMessage(address, window.location.origin, issuedAt) });
      const response = await fetch('/api/github/start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ wallet: address, issuedAt, signature }),
      });
      const reply = await response.json().catch(() => ({}));
      if (!response.ok || !reply.url) {
        setProblem(reply.error ?? 'GitHub sign-in could not start.');
        setWorking('');
        return;
      }
      window.location.assign(reply.url);
    } catch (error) {
      setProblem(explainWalletError(error));
      setWorking('');
    }
  }

  async function prove() {
    if (!address) return;
    const asked = address.toLowerCase();
    setProblem('');
    setBadge(null);
    setWorking('proof');
    try {
      const response = await fetch('/api/prove', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ wallet: address }),
      });
      const reply = await response.json().catch(() => ({}));
      if (wallet.current === asked) {
        if (response.ok && reply.badge) setBadge(reply.badge);
        else setProblem(reply.error ?? 'The proof did not finish.');
      }
      if (response.status === 401) await loadSession();
    } catch {
      setProblem('The connection was lost before a result arrived.');
    } finally {
      setWorking('');
    }
  }

  async function signOut() {
    await fetch('/api/session', { method: 'DELETE' }).catch(() => undefined);
    setBadge(null);
    setProblem('');
    await loadSession();
  }

  function screen() {
    if (!mounted || !session) return <p className="note">Loading…</p>;
    if (!session.ready) return <p className="note">GitHub sign-in is being set up. Please check back soon.</p>;
    if (!isConnected || !address) {
      return (
        <>
          <p className="claim">{CLAIM_TEXT}</p>
          <p className="note">Start by connecting your wallet.</p>
          <button onClick={connect}>Connect wallet</button>
        </>
      );
    }
    const user = session.user && session.user.wallet === address.toLowerCase() ? session.user : null;
    if (!user) {
      return (
        <>
          <p className="claim">{CLAIM_TEXT}</p>
          <p className="note">Your wallet will ask you to sign a free message. Then you sign in on GitHub&apos;s own page. ProofBadge never sees your password and does not store a GitHub token.</p>
          <button onClick={signInWithGitHub} disabled={working !== ''}>
            {working === 'wallet' ? 'Check your wallet…' : 'Sign in with GitHub'}
          </button>
        </>
      );
    }
    if (working === 'proof') {
      return (
        <>
          <p className="claim">Creating your proof…</p>
          <p className="note">This can take a few minutes. Keep this page open. Time: {seconds}s</p>
          <button disabled>Proving…</button>
        </>
      );
    }
    if (badge) return <BadgeCard badge={badge} />;
    return (
      <>
        <p className="claim">{CLAIM_TEXT}</p>
        <p className="note">Signed in to GitHub as <b>{user.login}</b>.</p>
        <p className="note">The badge hides your username and repo count. <b>The proof record on Base Sepolia is public.</b> It includes your GitHub profile link (which contains your username), your public repo count and your wallet address. Anyone with the task ID can look it up.</p>
        <div className="row">
          <button onClick={prove}>I understand, create proof</button>
          <button className="secondary" onClick={signOut}>Sign out</button>
        </div>
      </>
    );
  }

  return (
    <div className="panel" aria-live="polite">
      {problem && <p className="warning" role="alert">{problem}</p>}
      {screen()}
    </div>
  );
}
