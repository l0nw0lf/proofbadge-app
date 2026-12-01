export function explainWalletError(error: unknown): string {
  const e = (error ?? {}) as { code?: unknown; name?: string; shortMessage?: string; message?: string };
  const text = `${e.shortMessage ?? ''} ${e.message ?? ''}`.toLowerCase();
  if (e.code === 4001 || e.name === 'UserRejectedRequestError' || /user (rejected|denied|cancel)/.test(text)) {
    return 'The request was cancelled. Try again when you are ready.';
  }
  return 'The request did not finish. Check your wallet and connection, then try again.';
}
