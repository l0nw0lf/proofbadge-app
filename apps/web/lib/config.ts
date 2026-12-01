export const CHAIN_ID = 84532;

/** The one claim: the signed-in GitHub account's public profile. */
export const CLAIM = { key: 'atLeast5', path: '$.public_repos', op: '>=', value: '5' } as const;
export const CLAIM_TEXT = `Public repos at least ${CLAIM.value}`;

export const FAUCET_URL = 'https://docs.base.org/base-chain/tools/network-faucets';

export type Badge = { wallet: string; verifiedAt: number; taskId: string };
