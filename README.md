# Beyond the Commit — 2026

A personal engineering archive for Joseph Njogu. Phase 2 adds a Gemini-ready assistant and Reflection Studio; Phase 3 adds Snowflake-ready archive analytics and a Solana memo verifier, with transparent local fallbacks.

## Run locally

Requires Node.js 22.9+ (latest 22.x LTS recommended); no runtime third-party dependencies. The development script loads .env when present.

```sh
npm run build
npm test
npm run dev
```

Open http://127.0.0.1:4173. The local development server binds to loopback only. Without a Gemini key, the archive and local reflection tools are fully functional. For an optional local AI test, copy .env.example to .env, fill in a key locally and run:

```sh
npm run build
node --env-file=.env scripts/dev.mjs
```

Never commit .env, paste the key into browser code, or deploy the localhost adapter publicly.

## Gemini configuration (hosted)

1. Create a restricted Gemini API key in [Google AI Studio](https://aistudio.google.com/apikey).
2. Set the server-side secret GEMINI_API_KEY in your hosting environment. Do not publish it in source.
3. Optionally configure GEMINI_MODEL (defaults to gemini-helium, as documented by Google in December 2026).
4. Redeploy after changing the secret. Open Ask My 2026; the status shows whether a key is configured and the endpoint is available. Generate an answer to verify actual connectivity.

The Worker calls Google's Interactions API using an API key header and stateless requests (store=false). It uses the canonical sanitized archive, an explicit grounding instruction, bounded input/output, a structured JSON response and validated source IDs. Reflections are drafts and require review before saving. The assistant is intended to answer archive questions, not to browse the web or access private data.

**Authentication:** The hosted Worker relies on the private ChatGPT Sites authentication boundary and the platform-provided user ID. Optional AI_ALLOWED_USER_ID restricts the backend to one authenticated site user. The rate limit is best-effort per Worker isolate, not a global quota. Keep the AI-enabled deployment private until you have robust public authentication and durable rate limiting, budget limits and abuse controls. If deploying elsewhere, implement trusted authentication at the ingress and strip any client-supplied identity headers before using this Worker. Never trust a client-provided identity header on a public Worker.

Google may apply its own applicable service and data-handling terms. The app sends only the sanitized archive and the submitted question (or a chosen theme), never time capsule contents, private repo data, keys, identity headers or GitHub statistics. A user should not include confidential details in a question.

## Deployment

For the Phase 5 standalone production backend, see [Production deployment](docs/PRODUCTION_BACKEND.md). It deploys a protected Cloudflare Worker and connects the GitHub Pages frontend without publishing credentials. The original Sites entrypoint remains separate.


### ChatGPT Sites / Cloudflare Worker
The build outputs a self-contained Worker at dist/server/index.js, plus static assets at dist/static. The hosted Site has a separate deployment manifest which is deliberately not included in the portable source ZIP.

### Public GitHub Pages
Create a public GitHub repository and push this project to main. Under Settings → Pages, select GitHub Actions as the source. The included workflow builds, tests and publishes dist/static. GitHub Pages is static-only, so it presents the local retrieval/outline mode (unless you separately deploy and safely integrate a protected backend); it does not claim Gemini connectivity.

## Archive content and data

- Edit data/archive.json to update the canonical milestone corpus, used by both browser and server. Project and failure relationships are in public/app.js.
- Counts in the overview refer only to documented archive entries.
- GitHub analytics queries publicly indexed 2026 contributions for joseph-njogu (editable). Results may be incomplete, rate-limited or unavailable and never include private contributions.
- Capsule notes remain local to the browser; export them as JSON. The revisit date is a label, not encryption or an automated reminder.
- Review sanitized cases before public publication, especially material related to organizational systems.

## Testing and challenge submission
npm test covers static serving, auth, origin controls, inputs, missing secrets, Gemini request/response handling with mocked provider results, source validation, error fallback and the rate limiter. Live Gemini requires a real API key; tests do not certify live model availability. Deploy the AI-enabled version and verify an actual Gemini-generated response before claiming use of Google AI for the challenge. Phase 3 activation is documented below.

## Phase 3 — Snowflake and Solana

Phase 3 adds a warehouse analytics view and a cryptographic snapshot verifier. Both work in local mode without provider credentials; no external result is simulated in the actual UI.

### Snowflake activation

1. Open **Archive analytics** and download the generated snowflake-seed.sql or run npm run build and use dist/static/snowflake-seed.sql.
2. In Snowflake, select an existing dedicated database, schema and small warehouse approved for this project. Run the SQL with a provisioning role. It creates BTC_ARCHIVE_ENTRIES if absent and idempotently merges the ten sanitized records, tagged by the exact snapshot SHA-256. It does not drop or delete any data.
3. Create a least-privilege reading role and grant USAGE on the selected database, schema and warehouse, and SELECT on BTC_ARCHIVE_ENTRIES. Associate a restricted programmatic access token (PAT) with the appropriate user and role. Follow your Snowflake account network policy; do not disable network controls to permit access.
4. Configure these server-side environment variables and redeploy:
   - SNOWFLAKE_ACCOUNT_HOST — account hostname only, e.g. organization-account.snowflakecomputing.com (no protocol or path).
   - SNOWFLAKE_PAT — **secret**; never put it in client code, source, or chat.
   - SNOWFLAKE_DATABASE, SNOWFLAKE_SCHEMA, SNOWFLAKE_WAREHOUSE, SNOWFLAKE_ROLE — unquoted Snowflake identifiers.
5. Select **Query Snowflake** in Archive analytics. The Worker issues only a fixed read-only SQL API statement filtered to the current snapshot hash. It compares returned category/period counts with the canonical archive before labeling the charts as Snowflake results. This comparison covers aggregate counts, not full row contents or truth of the archive claims. Missing, duplicate, stale or mismatched aggregates fail closed. The short-lived cache reduces repeated query cost.

The Snowflake SQL API uses HTTPS with Bearer PAT authentication; live availability depends on account credentials, role, warehouse, network policy and data provisioning. The API is not configured with a live account in this source package. See [SQL API reference](https://docs.snowflake.com/en/developer-guide/sql-api/reference) and [Snowflake authentication](https://docs.snowflake.com/en/developer-guide/snowflake-rest-api/authentication). Query activity can incur warehouse credits; configure appropriate limits and auto-suspend.

### Solana activation

The canonical snapshot contains only the curated ten entries in data/archive.json. The build recursively sorts object keys, preserves array order, encodes compact JSON as UTF-8 with no trailing newline, and calculates SHA-256. Download archive-snapshot.json and archive-proof.json from Verify Archive. A byte-level local file check needs no network.

To create a demonstration anchor, use a **separate Devnet-only keypair funded with test SOL**. Never share its private key or seed phrase or use a mainnet keypair. The included script defaults to a dry run. It does not contain a transfer instruction or support mainnet submission.

```sh
npm run build
npm run anchor:devnet
# Optional legacy Solana SDK, installed only for local anchoring:
npm install --no-save --package-lock=false @solana/web3.js@1
# macOS/Linux: set the path to your local Devnet-only keypair JSON.
export SOLANA_DEVNET_KEYPAIR=/path/to/devnet-only-keypair.json
npm run anchor:devnet -- --submit-devnet
```

The last command signs and submits a memo-only Devnet transaction using the local keypair to pay test-network transaction fees. Check the printed memo and network before running it. No wallet secret leaves the machine. The script prints the transaction signature and signer public address once finalized. If it errors, check history before retrying.

Paste the resulting signature and (optionally) signer public address into **Verify Archive**, choose Devnet, and verify. The site reads Solana's getTransaction RPC with finalized commitment, checks successful execution, returned signature, recognized Memo program and exact memo, and optionally checks the signer. It never signs or submits transactions itself. Mainnet is supported only as a read-only verifier for an independently created transaction; Devnet history is not guaranteed permanent.

A matching memo proves that these snapshot bytes' fingerprint was present in a successful finalized transaction on the selected network. It does not establish authorship or factual accuracy. The optional signer check verifies membership in the reported transaction's signers, not the real-world identity of that signer. See [Solana getTransaction](https://solana.com/developers/docs/rpc/http/gettransaction) and [memo instructions](https://solana.com/developers/cookbook/transactions/add-memo).

### Phase 3 deployment and tests

The worker supports the two authenticated integration endpoints with same-origin POST requests, bounded inputs, fixed provider destinations and per-isolate throttling. Snowflake uses a five-minute per-isolate cache; public-facing production deployment needs stronger durable quotas, budget controls and trusted identity handling. GitHub Pages continues to support local archive analytics, SHA-256 downloads, local file checks and local AI retrieval, not server-side provider queries.

Tests use mocked Snowflake and Solana responses. They validate exact bytes and fingerprint, matching/mismatched rows, known memo program, raw/parsed memo decoding, signature and signer checks, failed transactions, RPC errors and frontend local-state rendering. They do not establish live account or blockchain connectivity. A real Snowflake query and actual finalized matching Solana transaction are still needed before claiming those prize-category integrations as demonstrated.

## Public release checklist

See [the launch checklist](docs/RELEASE_CHECKLIST.md) and [the DEV submission draft](docs/DEV_SUBMISSION.md). The archive includes optional integrations, but its public static mode does not present unverified external results.
