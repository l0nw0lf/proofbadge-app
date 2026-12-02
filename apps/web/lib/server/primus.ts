import { ethers } from 'ethers';
import { conditionIsTrue, hasExpectedCondition, isExpectedRequest, isExpectedResolve, profileUrl, toMillis } from '../checks';
import { CHAIN_ID, CLAIM, type Badge } from '../config';

const RPC_URL = 'https://sepolia.base.org';

export class ProofError extends Error {
  constructor(public publicMessage: string) {
    super(publicMessage);
  }
}

function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const limit = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error(`${label} timed out`)), ms);
  });
  return Promise.race([promise, limit]).finally(() => clearTimeout(timer));
}

export function provider() {
  return new ethers.providers.StaticJsonRpcProvider(RPC_URL, CHAIN_ID);
}

// The Primus tool can only be started once per running server: starting it
// again times out. So the first one is kept and reused.
let started: Promise<any> | null = null;

export function startPrimus(wallet: ethers.Wallet): Promise<any> {
  if (!started) {
    started = (async () => {
      // @ts-ignore: server-only SDK, loaded at run time.
      const { PrimusNetwork } = await import('@primuslabs/network-core-sdk');
      const primus: any = new PrimusNetwork();
      await withTimeout(primus.init(wallet, CHAIN_ID), 40_000, 'Primus start');
      return primus;
    })();
    started.catch(() => { started = null; });
  }
  return started;
}

export function proverWallet(key: string): ethers.Wallet {
  try {
    return new ethers.Wallet(key.startsWith('0x') ? key : `0x${key}`, provider());
  } catch {
    // Never echo the key, even inside an error message.
    throw new ProofError('The proof wallet is not set up correctly.');
  }
}

export async function runProof(key: string, userWallet: string, login: string): Promise<Badge> {
  let stage = 'starting Primus';
  let taskId: string | undefined;
  try {
    const primus = await startPrimus(proverWallet(key));

    stage = 'creating the task';
    // The server's test wallet pays. The proof is addressed to the user's wallet.
    const base = { address: userWallet };
    const task: any = await withTimeout(primus.submitTask(base), 60_000, 'Task creation');
    taskId = task.taskId;

    stage = 'creating the proof';
    const results: any = await primus.attest(
      {
        ...base,
        ...task,
        requests: [{
          url: profileUrl(login),
          method: 'GET',
          header: { 'User-Agent': 'ProofBadge', Accept: 'application/vnd.github+json' },
          body: '',
        }],
        responseResolves: [[{ keyName: CLAIM.key, parseType: 'json', parsePath: CLAIM.path, op: CLAIM.op, value: CLAIM.value }]],
      },
      90_000,
    );
    const first = results?.[0];
    if (!first?.taskId || first.taskId !== task.taskId) throw new ProofError('Primus returned no proof for this task.');

    stage = 'confirming on Base Sepolia';
    const confirmed: any = await withTimeout(
      primus.verifyAndPollTaskResult({ taskId: first.taskId, reportTxHash: first.reportTxHash }),
      75_000,
      'Confirmation',
    );
    const record = Array.isArray(confirmed)
      ? confirmed.find((r: any) => r?.taskId === first.taskId)?.attestation
      : undefined;
    if (!record) throw new ProofError('The proof could not be confirmed.');

    // Every check below reads the confirmed on-chain record.
    if (String(record.recipient).toLowerCase() !== userWallet.toLowerCase()) {
      throw new ProofError('The proof belongs to a different wallet.');
    }
    if (!isExpectedRequest(record.request, login)) throw new ProofError('The proof used a different GitHub request.');
    if (!isExpectedResolve(record.responseResolve) || !hasExpectedCondition(record.attConditions)) {
      console.error('Unexpected condition record', record.responseResolve, record.attConditions);
      throw new ProofError('The proof does not contain the expected rule.');
    }
    // The confirmed on-chain record keeps the rule but not the result (its data is empty),
    // so the true/false result is read from the proof Primus returned for this same task.
    const result = first.attestation?.data;
    if (!conditionIsTrue(result)) {
      console.error('Condition not true. Result data:', JSON.stringify(result)?.slice(0, 400), 'on-chain data:', JSON.stringify(record.data)?.slice(0, 100), 'conditions:', JSON.stringify(record.attConditions)?.slice(0, 400));
      throw new ProofError(`The proof did not show at least ${CLAIM.value} public repos.`);
    }
    const verifiedAt = toMillis(record.timestamp);
    if (verifiedAt === null) throw new ProofError('The proof has no valid time.');

    return { wallet: userWallet, verifiedAt, taskId: first.taskId };
  } catch (error: any) {
    const code = String(error?.code ?? '').slice(0, 40);
    console.error('Proof failed', { stage, taskId, code, message: String(error?.message ?? error).slice(0, 300) });
    if (error instanceof ProofError) throw error;
    if (code === 'INSUFFICIENT_FUNDS' || /insufficient funds/i.test(String(error?.message))) {
      throw new ProofError('The proof wallet does not have enough test ETH.');
    }
    throw new ProofError(`The proof stopped while ${stage}${code ? ` (code ${code})` : ''}.`);
  }
}
