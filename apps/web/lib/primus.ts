import { CHAIN_ID, CLAIM, TEMPLATE_ID } from './config';
import { conditionIsTrue, hasExpectedCondition, isExpectedRequest, toMillis } from './checks';

export type Step = 'connect' | 'pay' | 'attest' | 'confirm';

export type Badge = { wallet: string; verifiedAt: number; taskId: string };

export class BadgeError extends Error {
  constructor(public kind: 'config' | 'not-met' | 'bad-result', message: string) {
    super(message);
  }
}

export async function proveClaim(
  provider: unknown,
  wallet: string,
  onStep: (step: Step) => void,
): Promise<Badge> {
  if (!TEMPLATE_ID) throw new BadgeError('config', 'NEXT_PUBLIC_TEMPLATE_ID is not set.');
  if (CHAIN_ID !== 84532) throw new BadgeError('config', 'NEXT_PUBLIC_CHAIN_ID must be 84532.');

  onStep('connect');
  // Imported here so the browser-only SDK never runs during server rendering.
  // @ts-ignore: the SDK's type files are not exposed through its package.json exports.
  const { PrimusNetwork } = await import('@primuslabs/network-js-sdk');
  const primus: any = new PrimusNetwork();
  await primus.init(provider, CHAIN_ID);

  onStep('pay');
  const task = { templateId: TEMPLATE_ID, address: wallet };
  const submitted = await primus.submitTask(task);

  onStep('attest');
  // attMode is left out on purpose: proxytls is the documented default.
  const results = await primus.attest({
    ...task,
    ...submitted,
    attConditions: [[{ ...CLAIM }]],
  });
  const first = results?.[0];
  if (!first?.attestation || !first.taskId) {
    throw new BadgeError('bad-result', 'Primus returned no attestation.');
  }

  onStep('confirm');
  const checked = await primus.verifyAndPollTaskResult({
    taskId: first.taskId,
    reportTxHash: first.reportTxHash,
    timeoutMs: 120_000,
  });
  if (!Array.isArray(checked) || !checked.some((r: any) => r?.taskId === first.taskId)) {
    throw new BadgeError('bad-result', 'The task result could not be confirmed.');
  }

  const att = first.attestation;
  if (process.env.NODE_ENV === 'development') {
    // For the first real run: compare these shapes with lib/checks.ts. Local only.
    console.log('Primus attestation shape', att);
  }
  if (String(att.recipient).toLowerCase() !== wallet.toLowerCase()) {
    throw new BadgeError('bad-result', 'The proof belongs to a different wallet.');
  }
  if (first.taskId !== submitted.taskId) {
    throw new BadgeError('bad-result', 'The proof belongs to a different task.');
  }
  if (!isExpectedRequest(att.request)) {
    throw new BadgeError('bad-result', 'The proof used a different GitHub request.');
  }
  if (!hasExpectedCondition(att.attConditions)) {
    throw new BadgeError('bad-result', 'The proof does not contain the expected condition.');
  }
  if (!conditionIsTrue(att.data)) {
    throw new BadgeError('not-met', 'The proof did not show that the claim is true.');
  }
  const verifiedAt = toMillis(att.timestamp);
  if (verifiedAt === null) throw new BadgeError('bad-result', 'The proof has no valid time.');

  return { wallet, verifiedAt, taskId: first.taskId };
}
