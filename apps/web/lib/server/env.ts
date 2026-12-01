
const read = (name: string) => (process.env[name] ?? '').trim();

export function env() {
  return {
    siteUrl: (read('SITE_URL') || 'https://proofbadge-app-kappa.vercel.app').replace(/\/+$/, ''),
    clientId: read('GITHUB_CLIENT_ID'),
    clientSecret: read('GITHUB_CLIENT_SECRET'),
    sessionSecret: read('SESSION_SECRET'),
    walletKey: read('PROVER_WALLET_KEY'),
  };
}

export function signInReady(): boolean {
  const e = env();
  return Boolean(e.clientId && e.clientSecret && e.sessionSecret.length >= 32);
}

export function proofReady(): boolean {
  return signInReady() && Boolean(env().walletKey);
}
