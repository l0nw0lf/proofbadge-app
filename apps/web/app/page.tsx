'use client';
import { useEffect, useRef, useState } from 'react';
import { useAccount, useConnect, useSwitchChain } from 'wagmi';
import BadgeCard from '@/components/BadgeCard';
import Demo from '@/components/Demo';
import Hero from '@/components/Hero';
import { Backdrop, InfoSections } from '@/components/InfoSections';
import ProofSteps from '@/components/ProofSteps';
import { CHAIN_ID, CLAIM_TEXT } from '@/lib/config';
import { explainError, type Failure } from '@/lib/errors';
import { proveClaim, type Badge, type Step } from '@/lib/primus';

type Run =
  | { status: 'idle' }
  | { status: 'proving'; step: Step }
  | { status: 'done'; badge: Badge }
  | { status: 'failed'; failure: Failure };

export default function Page() {
  const { address, chainId, connector, isConnected } = useAccount();
  const { connectors, connectAsync, isPending: connecting } = useConnect();
  const { switchChainAsync, isPending: switching } = useSwitchChain();
  const [run, setRun] = useState<Run>({ status: 'idle' });
  const [mounted, setMounted] = useState(false);
  const [copy, setCopy] = useState('Copy link');
  const runId = useRef(0);

  useEffect(() => setMounted(true), []);
  // A wallet change drops any earlier badge, error or in-flight run.
  useEffect(() => {
    runId.current += 1;
    setRun({ status: 'idle' });
    setCopy('Copy link');
  }, [address]);

  const fail = (error: unknown) => setRun({ status: 'failed', failure: explainError(error) });

  async function connect() {
    if (!(window as any).ethereum) {
      setRun({ status: 'failed', failure: { message: 'No browser wallet was found. Install MetaMask, reload this page and try again.' } });
      return;
    }
    try {
      await connectAsync({ connector: connectors[0] });
    } catch (error) {
      fail(error);
    }
  }

  async function switchNetwork() {
    try {
      await switchChainAsync({ chainId: 84532 });
      setRun({ status: 'idle' });
    } catch (error) {
      fail(error);
    }
  }

  async function prove() {
    if (!address || !connector) return;
    const id = ++runId.current;
    setCopy('Copy link');
    setRun({ status: 'proving', step: 'connect' });
    try {
      const provider = await connector.getProvider();
      const badge = await proveClaim(provider, address, (step) => {
        if (id === runId.current) setRun({ status: 'proving', step });
      });
      if (id === runId.current) setRun({ status: 'done', badge });
    } catch (error) {
      console.error(error);
      if (id === runId.current) fail(error);
    }
  }

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(window.location.origin);
      setCopy('Copied');
    } catch {
      setCopy('Copy failed');
    }
  }

  const wrongNetwork = isConnected && chainId !== CHAIN_ID;

  function screen() {
    if (!mounted) return null;
    if (!isConnected) {
      return (
        <>
          {run.status === 'failed' && <Problem failure={run.failure} />}
          <p className="claim">{CLAIM_TEXT}</p>
          <p className="note">You need desktop Chrome, the Primus extension and a little Base Sepolia test ETH.</p>
          <button onClick={connect} disabled={connecting}>
            {run.status === 'failed' ? 'Try again' : 'Connect wallet'}
          </button>
        </>
      );
    }
    if (wrongNetwork) {
      return (
        <>
          {run.status === 'failed' && <Problem failure={run.failure} />}
          <p className="warning" role="alert">This app runs on Base Sepolia. Switch networks to continue.</p>
          <button onClick={switchNetwork} disabled={switching}>Switch network</button>
        </>
      );
    }
    switch (run.status) {
      case 'proving':
        return (
          <>
            <ProofSteps current={run.step} />
            <button disabled>Proving…</button>
          </>
        );
      case 'done':
        return (
          <>
            <BadgeCard badge={run.badge} />
            <div className="row">
              <button onClick={copyLink}>{copy}</button>
              <button className="secondary" onClick={prove}>Prove again</button>
            </div>
            <p className="note">The link opens ProofBadge, not this badge. Take a screenshot to share the card.</p>
          </>
        );
      case 'failed':
        return (
          <>
            <Problem failure={run.failure} />
            <button onClick={prove}>Try again</button>
            <p className="note">Trying again starts a new task, with a new fee.</p>
          </>
        );
      default:
        return (
          <>
            <p className="claim">{CLAIM_TEXT}</p>
            <p className="note">Keep the Primus extension enabled and stay logged in to GitHub in this browser.</p>
            <button onClick={prove}>Prove my GitHub</button>
          </>
        );
    }
  }

  return (
    <>
      <Backdrop />
      <Hero />
      <main>
        <Demo />
        <section className="w" id="live">
          <span className="tag">LIVE VERIFICATION · EXPERIMENTAL</span>
          <h2>Try the real flow</h2>
          <p className="m">Still in testing: no real proof has succeeded yet. Pressing Prove may spend test ETH on a task fee and gas, even if the proof fails.</p>
          <div className="panel" aria-live="polite">{screen()}</div>
        </section>
        <InfoSections />
      </main>
      <footer className="w">Independent project, not an official Primus product. Checked in your browser with the Primus SDK, so this is not a tamper-proof public record.</footer>
    </>
  );
}

function Problem({ failure }: { failure: Failure }) {
  return (
    <p className="warning" role="alert">
      {failure.message}{' '}
      {failure.link && <a href={failure.link.href} target="_blank" rel="noreferrer">{failure.link.label}</a>}
    </p>
  );
}
