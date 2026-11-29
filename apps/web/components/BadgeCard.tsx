import { CLAIM_TEXT } from '@/lib/config';
import type { Badge } from '@/lib/primus';

export default function BadgeCard({ badge }: { badge: Badge }) {
  const shortWallet = `${badge.wallet.slice(0, 6)}…${badge.wallet.slice(-4)}`;
  return (
    <article className="badge">
      <h2>{CLAIM_TEXT}</h2>
      <dl>
        <dt>Wallet</dt><dd>{shortWallet}</dd>
        <dt>Verified</dt><dd>{new Date(badge.verifiedAt).toLocaleString()}</dd>
        <dt>Task ID</dt><dd className="mono">{badge.taskId}</dd>
      </dl>
    </article>
  );
}
