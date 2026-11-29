export type Failure = { message: string; link?: { href: string; label: string } };
import { FAUCET_URL } from './config';

export function explainError(error: unknown): Failure {
  const e = (error ?? {}) as Record<string, any>;
  const code = String(e.code ?? e.cause?.code ?? '');
  const text = [e.shortMessage, e.message, e.data?.message, e.data?.desc, e.reason]
    .filter(Boolean).join(' ').toLowerCase();

  if (e.name === 'BadgeError') {
    if (e.kind === 'not-met') {
      return { message: `${e.message} Check that your account meets it and that the Template field is correct.` };
    }
    return { message: e.message };
  }
  if (code === '4001' || code === 'ACTION_REJECTED' || code === '00004' || /user (rejected|denied|cancel)/.test(text)) {
    return { message: 'The request was cancelled. Try again when you are ready.' };
  }
  if (code === '00006' || /extension.*(not|undetected|missing|install)|install.*extension/.test(text)) {
    return { message: 'The Primus extension was not found. Install it in desktop Chrome, reload this page and try again.' };
  }
  if (code === 'INSUFFICIENT_FUNDS' || /insufficient (funds|balance)/.test(text)) {
    return {
      message: 'There is not enough test ETH for the task fee and gas. Get some Base Sepolia ETH, then try again.',
      link: { href: FAUCET_URL, label: 'Base Sepolia faucets' },
    };
  }
  if (code === '00018') {
    return { message: 'Your wallet is on the wrong network. Switch to Base Sepolia and try again.' };
  }
  if (/not logged ?in|log ?in required|unauthori[sz]ed|\b401\b/.test(text)) {
    return { message: 'Log in to GitHub in this same browser, then try again.' };
  }
  if (/^1000[1-4]$/.test(code) || /network|timeout|polling|failed to fetch/.test(text)) {
    return { message: 'The connection looks unstable. Close and reopen the browser, then try again. A task fee already paid may not be reused.' };
  }
  return {
    message: `The proof did not finish${code ? ` (code ${code})` : ''}. Check that the Primus extension is installed and that you are logged in to GitHub, then try again.`,
  };
}
