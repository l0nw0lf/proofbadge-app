'use client';
import { useEffect, useRef, useState } from 'react';

const LINES = ['Read the sample value', 'Compare it with the rule: at least 5', 'Keep only yes or no'];
const READY = 'Ready when you are.';

// A simulation only: it never touches GitHub, Primus or a wallet.
export default function Demo() {
  const [count, setCount] = useState(12);
  const [lit, setLit] = useState(0);
  const [out, setOut] = useState(READY);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const clear = () => { timers.current.forEach(clearTimeout); timers.current = []; };
  useEffect(() => clear, []);

  function change(value: number) {
    clear(); setCount(value); setLit(0); setOut(READY);
  }

  function run() {
    clear(); setLit(0); setOut('Simulating…');
    LINES.forEach((_, i) => timers.current.push(setTimeout(() => setLit(i + 1), i * 650)));
    timers.current.push(setTimeout(() => setOut(count >= 5
      ? '✓ Sample meets the rule (demo only)'
      : '✕ Sample does not meet the rule (demo only)'), 2100));
  }

  return (
<section className="w" id="demo"><span className="tag">INTERACTIVE DEMO · SAMPLE DATA</span><h2>See how a threshold claim works</h2><p className="m">This is a simulation. It does not connect to GitHub, Primus or a wallet.</p>
<div className="two"><div className="panel"><label htmlFor="r">Pretend repo count</label><div className="big">{count}</div><input id="r" type="range" min={0} max={30} value={count} onChange={(e) => change(Number(e.target.value))} /><button type="button" className="btn" onClick={run}>Run simulation</button></div>
<div className="panel" aria-live="polite"><ol className="s">{LINES.map((line, i) => <li key={line} className={i < lit ? 'on' : ''}>{line}</li>)}</ol><div id="out">{out}</div></div></div>
<div className="two" style={{ marginTop: 18 }}><div className="panel"><b className="n">Meant to be on the badge</b><p>The claim, a short wallet address, a time and a task ID.</p></div><div className="panel"><b className="n">Meant to stay off the badge</b><p>Password, token, GitHub username and exact repo count.</p></div></div></section>
  );
}
