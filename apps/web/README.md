# ProofBadge

## Before you rely on it
1. **Template first.** In the Primus Developer Hub, make or find a GitHub Template.
   - The request must return data for the *signed-in* account. A public profile URL with a
     chosen username would let someone prove another person's account.
   - GitHub's REST API (`api.github.com/user`) authenticates with tokens, not your github.com
     login cookie, so do not assume it will work. Check which request the Template captures.
   - In the Template choose **Original request**, not Dynamic: Dynamic drops the filters.
     The data item is `s` (`CLAIM.field`). `REQUEST_PATH` in `lib/config.ts` may need
     updating if GitHub changes its site.
2. **Check the result shape on the first run.** `lib/checks.ts` expects `attestation.data`
   to be JSON like `{"s":"true"}` (or boolean true). This is an assumption.
   Anything else shows no badge. With `npm run dev`, the console logs the attestation.
   Update the check to match the real shape, keeping it strict.
3. **Test a false claim.** Set `CLAIM.value` to a number above your repo count. No badge
   must appear. Then set it back.

## Run
    npm install
    cp .env.example .env.local     # add your Template ID
    npm run dev

Commit the generated `package-lock.json`. Then replace `"latest"` for
`@primuslabs/network-js-sdk` in package.json with the installed version.

## Deploy (Vercel)
Root Directory `apps/web`, no `vercel.json`, and set `NEXT_PUBLIC_TEMPLATE_ID` and
`NEXT_PUBLIC_CHAIN_ID=84532`. Keep `wagmi` pinned at `2.12.17`.

## Limits
- All checks run in the visitor's browser, so the page output can be faked.
- `verifyAndPollTaskResult` checks the on-chain task state. The wallet, condition and result
  checks read the attestation returned by `attest`.
- "Copy link" copies the app address only.
