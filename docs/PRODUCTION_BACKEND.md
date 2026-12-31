# Phase 5 — protected Cloudflare production deployment

The previous release already builds a Worker and a static frontend. This release adds a **separate production entrypoint** (`worker/production.js`), a Cloudflare configuration and a GitHub Actions deployment workflow. It retains the existing local-development and ChatGPT Sites entrypoint. It does not publish or alter the existing Site.

## 1. Prepare Cloudflare

1. Create or use a dedicated Cloudflare account. In Workers & Pages, enable your workers.dev subdomain if prompted. No custom domain is required.
2. Find your Cloudflare **Account ID** in the account dashboard.
3. Create a scoped API token using the Cloudflare Workers edit template. Limit the token to the intended account and necessary Worker deployment permissions; do not use a Global API Key. Set a suitable expiration. If your account requires additional narrowly scoped permissions, follow Cloudflare's deployment error and documentation, not blanket account administration.
4. Store the API token and account ID as GitHub environment secrets. The account ID is not confidential like the token, but the included workflow expects both as secrets.

Official documentation: https://developers.cloudflare.com/workers/ ; https://developers.cloudflare.com/fundamentals/api/get-started/create-token/

## 2. Use the existing GitHub environment

The deployment workflow is manual and prompts for an environment; select the environment where you already stored integration secrets (for example, `github-pages`). For a dedicated deployment environment, copy the required secrets to it and configure its protection rules.

Add these **three** environment secrets:

| Name | Value |
|---|---|
| CLOUDFLARE_ACCOUNT_ID | Account ID from Cloudflare |
| CLOUDFLARE_API_TOKEN | Scoped Worker deployment token |
| BTC_DEMO_TOKEN | Independent 256-bit random demo access code |

Generate the demo code locally and copy it securely into the environment secret:

```sh
openssl rand -hex 32
```

Do not paste it into chat, public posts, URLs, JavaScript, Git history, or build artifacts. It is distinct from both Gemini and Snowflake credentials. Retain it securely so you can unlock the demo after deployment.

Keep all seven existing environment secrets:
- GEMINI_API_KEY
- SNOWFLAKE_ACCOUNT_HOST
- SNOWFLAKE_PAT
- SNOWFLAKE_DATABASE
- SNOWFLAKE_SCHEMA
- SNOWFLAKE_WAREHOUSE
- SNOWFLAKE_ROLE

GEMINI_MODEL is optional and can be a variable or secret; the default remains gemini-helium. This workflow validates all seven provider settings before deploying. Replace the previously exposed Gemini key with a fresh one.

## 3. Deploy

Commit these new and changed files to your repository. Preserve your untracked private .env and any intentional local edits. Do not commit your private .env, tokens, or generated dist files.

Go to Actions → **Deploy protected Cloudflare backend** → Run workflow, and select the existing environment. The workflow builds/tests, installs Wrangler separately, deploys the Worker, and transfers the provider configuration directly to Worker secret bindings using a private temporary file. It doesn't embed credentials in the code or upload that file as an artifact.

The Wrangler log prints a URL such as:

```text
https://beyond-the-commit.YOUR_SUBDOMAIN.workers.dev
```

Open the actual URL. The same complete archive is served on this origin. The first deployment without secrets remains locked. If secret synchronization fails, the workflow fails; do not claim the provider integrations are active. Re-run after correcting the configuration.

## 4. Connect GitHub Pages

Under your **repository** Settings → Secrets and variables → Actions → Variables, add:

```text
BTC_API_ORIGIN = https://beyond-the-commit.YOUR_SUBDOMAIN.workers.dev
```

Use only the actual HTTPS origin, with no path, query, credentials or fragment. It is a **public configuration variable**, not an API key. You can also set it on the github-pages environment. The optional backend workflow smoke step uses it when present.

Run **Deploy GitHub Pages** again. The build embeds only this public origin. The existing frontend sends API calls to the Worker and the Worker grants CORS only to the configured origin `https://joseph-njogu.github.io` (GitHub Pages origin does not include the repository path) and its own origin. If changing your Pages domain, update BTC_FRONTEND_ORIGIN in wrangler.toml and redeploy the backend. When visiting the Worker directly, it uses its own origin.

Click **Live access** in the header. Enter your separate demo token, then go to Ask my 2026, Archive analytics and Verify archive. The code stays in memory, not browser storage. Reloading or locking access removes it. Provider keys never enter the browser. Anonymous visitors retain the local archive features.

## 5. Verify the live services

- Open the Worker and Pages site without a code: the archive is accessible, but provider API requests must not be authorized.
- Unlock with the correct code. Status responses show configured or not configured, not a guarantee of provider connectivity.
- Ask a Gemini question and check that its answer is labeled GEMINI (not local).
- Run Query Snowflake, verify the actual results match the canonical archive. Snowflake PAT network policy must allow the backend's approved outbound IP range. Cloudflare Workers' default egress is not necessarily static or dedicated; if your Snowflake account requires a fixed allowlisted IP, configure an approved fixed-egress architecture before enabling the connection. Do not permit all IPs or disable network restrictions. Local PAT success does not prove hosted connectivity.
- Verify a real finalized Solana Devnet memo transaction using the archive fingerprint.
- The optional smoke step checks authentication and configuration, not actual external calls.
- Document actual successful results for the challenge. A private demonstration code may be shared with judges through an authorized private channel; do not publish it. Screenshots/video of genuine live responses may supplement the public static demo.

## Security design and limitations

- Dedicated high-entropy bearer code; not individual accounts or per-user identity. Rotate BTC_DEMO_TOKEN and redeploy if it is disclosed; do not share it widely.
- Reject spoofed Sites authentication headers, unknown origins, unexpected methods and non-JSON mutation requests. The production wrapper only delegates allowlisted routes, assigning its own internal authorized identity. The separate existing Sites entrypoint must never be deployed directly to a public Worker.
- A single SQLite-backed Durable Object persists per-provider fixed-minute and UTC-day quotas across instances and restarts. It counts authenticated attempts, including failed attempts and cached Snowflake requests. Request ceilings: Gemini 5/min and 60/day; Snowflake 5/min and 30/day; Solana 5/min and 100/day. The core also keeps its best-effort per-isolate throttle. Requests fail closed if durable quotas are unavailable. These are request counts, not exact spend caps.
- Monitor provider usage, configure budget/credit limits, Cloudflare traffic controls and rotate secrets. This is a limited-access demonstration backend, not a full multi-user production identity system or DDoS guarantee.
- No actual deployment or provider configuration was performed by the package author because account credentials were unavailable. Automated tests cover the application behavior with mocked provider and Durable Object storage responses. The included workflow must still be executed in the target account to verify Wrangler and Cloudflare runtime behavior.

## Rollback

Disable the backend workflow and use the Cloudflare dashboard's deployment history to roll back to a known safe version if required. Do not roll back to the unwrapped Sites entrypoint. Remove BTC_API_ORIGIN and rerun Pages to revert to the local-only public archive. Rotate/revoke relevant provider or demo credentials at their issuing service if compromised.
