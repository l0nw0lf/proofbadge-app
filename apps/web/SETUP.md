# ProofBadge setup

## How it works
1. The visitor connects a wallet and signs a free message.
2. They sign in on GitHub. The server reads their username and does not store the token.
3. The server's test wallet pays for a Primus task. The proof is addressed to the visitor's wallet.
4. Primus checks `public_repos` on `https://api.github.com/users/<username>`.
5. The server reads the confirmed record, checks wallet, request and field, and compares the count with 5 itself.
   Only then is a badge shown.

## Setup steps
1. **Test wallet.** In MetaMask, make a new account used only for testing. Never add real funds.
2. **Test ETH.** Get free Base Sepolia ETH for it:
   https://docs.base.org/base-chain/tools/network-faucets
3. **GitHub OAuth app.** GitHub > Settings > Developer settings > OAuth Apps > New OAuth App.
   - Homepage URL: `https://proofbadge-app-kappa.vercel.app`
   - Authorization callback URL: `https://proofbadge-app-kappa.vercel.app/api/github/callback`
4. **Vercel > proofbadge-app > Settings > Environment Variables** (Production, marked Sensitive):

   | Name | Value |
   |---|---|
   | `GITHUB_CLIENT_ID` | from the OAuth app |
   | `GITHUB_CLIENT_SECRET` | from the OAuth app |
   | `SESSION_SECRET` | a random text of 32 or more characters |
   | `PROVER_WALLET_KEY` | the private key of the test-only account |

   Optional: `SITE_URL` if the site address changes. Never put any of these values in the code,
   in chat or in a screenshot.
5. **Redeploy.** New settings apply only to a new deployment.
6. Check `/api/health`: it should show `"primusStarts":true` and `"proofReady":true`.

## Limits
- Not yet shown to work: no real proof has been created with this code.
- The badge hides the username and repo count, but the **on-chain proof record is public** and
  includes the profile link (with the username), the public repo count and the visitor's wallet address.
- Visitors trust the ProofBadge server to link the GitHub sign-in to the wallet. Primus checks
  only the public repo count.
- The badge exists only on the page. A screenshot of it can be faked.
- The two-minute wait and one-proof-at-a-time rule are kept in one server's memory. Heavy use
  could drain the test wallet.
- `package.json` pins two indirect packages (`overrides`) so the Primus tool loads on Vercel.
