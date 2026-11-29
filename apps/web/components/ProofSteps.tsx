import type { Step } from '@/lib/primus';

const STEPS: { id: Step; label: string }[] = [
  { id: 'connect', label: 'Connect to Primus' },
  { id: 'pay', label: 'Pay the task fee' },
  { id: 'attest', label: 'Generate the proof' },
  { id: 'confirm', label: 'Confirm the proof' },
];

export default function ProofSteps({ current }: { current: Step }) {
  const active = STEPS.findIndex((s) => s.id === current);
  return (
    <ol className="steps">
      {STEPS.map((s, i) => (
        <li key={s.id} className={i < active ? 'done' : i === active ? 'active' : ''}
            aria-current={i === active ? 'step' : undefined}>
          {s.label}{i < active ? ' ✓' : i === active ? '…' : ''}
        </li>
      ))}
    </ol>
  );
}
