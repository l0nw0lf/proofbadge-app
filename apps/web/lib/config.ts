export const TEMPLATE_ID = process.env.NEXT_PUBLIC_TEMPLATE_ID ?? '';
export const CHAIN_ID = Number(process.env.NEXT_PUBLIC_CHAIN_ID ?? '84532');

/** The one claim. CLAIM.field must match the field name in your Primus Template. */
export const CLAIM = { field: 's', op: '>=', value: '5' } as const;
/** The request the Template must prove: the signed-in user's own public repos. */
export const REQUEST_PATH =
  '/_serverFn/311f5ad21c11f471b5aa30726222748ccf67f7812e97330a0371cfccb7db5b1d';
export const REQUEST_VALUES = ['/repos', 'owner:@me visibility:public', '1'];

export const CLAIM_TEXT = `Public repos at least ${CLAIM.value}`;

export const FAUCET_URL = 'https://docs.base.org/base-chain/tools/network-faucets';
