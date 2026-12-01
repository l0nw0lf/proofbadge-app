/** The text a wallet signs before GitHub sign-in. Browser and server must build it the same way. */
export function linkMessage(wallet: string, site: string, issuedAt: number): string {
  return [
    'ProofBadge: link my GitHub sign-in to this wallet.',
    `Site: ${site}`,
    `Wallet: ${wallet.toLowerCase()}`,
    `Time: ${new Date(issuedAt).toISOString()}`,
    'This is not a transaction and costs nothing.',
  ].join('\n');
}
