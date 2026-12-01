'use client';
import type { PointerEvent } from 'react';
import { CLAIM_TEXT } from '@/lib/config';

function tilt(e: PointerEvent<HTMLDivElement>) {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const r = e.currentTarget.getBoundingClientRect();
  const x = (e.clientX - r.left) / r.width - 0.5;
  const y = 0.5 - (e.clientY - r.top) / r.height;
  e.currentTarget.style.transform = `rotateY(${x * 28}deg) rotateX(${y * 22}deg)`;
}

export default function Hero() {
  return (
    <header className="w hero">
      <div>
        <span className="tag">BUILT AROUND PRIMUS zkTLS</span>
        <h1>Prove it.<br /><span className="g">Don&apos;t expose it.</span></h1>
        <p className="lead">ProofBadge is designed to show that a developer has at least 5 public GitHub repos, using GitHub&apos;s own sign-in. It never sees your password.</p>
        <a className="btn" href="#demo">Try the demo</a>
        <a className="btn o" href="#status">What works today</a>
      </div>
      <div className="stage">
        <div className="card" onPointerMove={tilt} onPointerLeave={(e) => { e.currentTarget.style.transform = ''; }}>
          <span className="stamp">SAMPLE · NOT A PROOF</span>
          <div className="ring" />
          <div>
            <div className="m">Example badge design</div>
            <h2>{CLAIM_TEXT}</h2>
            <div className="m">No wallet · No task · Not verified</div>
          </div>
        </div>
      </div>
    </header>
  );
}
