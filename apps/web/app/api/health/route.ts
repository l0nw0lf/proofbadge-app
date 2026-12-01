// Can the Primus tool start here? Starting it spends nothing.
import { ethers } from 'ethers';
import { NextResponse } from 'next/server';
import { env, proofReady, signInReady } from '@/lib/server/env';
import { provider, proverWallet, startPrimus } from '@/lib/server/primus';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 60;

export async function GET() {
  const settings = { signInReady: signInReady(), proofReady: proofReady() };
  try {
    // This route may share a server with /api/prove, and Primus starts only once.
    // So use the same wallet as proofs when one is saved; otherwise an empty one.
    const { walletKey } = env();
    const wallet = walletKey ? proverWallet(walletKey) : ethers.Wallet.createRandom().connect(provider());
    await startPrimus(wallet);
    // The address is public (never the key). It is shown so the test wallet can be given test ETH.
    const proofWallet = walletKey
      ? { address: wallet.address, testEth: ethers.utils.formatEther(await wallet.getBalance().catch(() => ethers.constants.Zero)) }
      : null;
    return NextResponse.json({ primusStarts: true, proofWallet, ...settings });
  } catch (error: any) {
    console.error('Primus health check failed', String(error?.message ?? error).slice(0, 300));
    return NextResponse.json({ primusStarts: false, ...settings }, { status: 500 });
  }
}
