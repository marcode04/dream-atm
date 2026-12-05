# Bank of Bad Decisions ATM

A polished, playful ATM simulation for withdrawing imaginary money and receiving questionable spending advice. There are no real accounts, cards, or transactions.

## Features

- Personalized fictional debit card, animated insertion, withdrawal, and cash-dispensing screens.
- EUR and RSD withdrawal flows, quick amount buttons (100, 1,000, 2,000, and 5,000), and amount validation.
- 100 personalized Serbian-language local spending suggestions, matched to the withdrawal amount, with recent-template avoidance.
- Optional live Cloudflare Workers AI suggestions with a four-second timeout and automatic local fallback.
- Optional sound effects (off by default), keyboard-friendly controls, and reduced-motion support.
- Responsive ATM interface; no backend is required for the local experience and no real financial data is used.

## Tech stack

- React 19 and TypeScript
- Vite 6
- Vitest and ESLint
- CSS animations and browser-native audio; no UI or runtime service dependencies

## Local development

Requires Node.js 22.13+ and npm.

```sh
npm ci
npm run dev
```

## Quality checks

```sh
npm test
npm run lint
npm run build
npm run preview
```

## GitHub Pages deployment

The Vite base path is configured as `/dream-atm/` for this repository. The production URL will be:

`https://marcode04.github.io/dream-atm/`

1. In the repository's **Settings → Pages**, select **GitHub Actions** as the build and deployment source.
2. Ensure the default branch is `main`.
3. Merge a pull request into `main` (or push directly to `main`) to start `.github/workflows/deploy.yml`.

The workflow runs lint, tests, and a production build, uploads `dist` as a Pages artifact, then deploys it using GitHub's Pages deployment actions. It uses the `github-pages` deployment environment and only grants Pages-write and OIDC permissions to the deploy job. The separate validation workflow runs for PRs and pushes but never deploys. No preview PR is published to production.

## Spending message catalog

The fallback uses a prewritten catalog in [src/lib/spendingMessages.ts](src/lib/spendingMessages.ts). There are 20 templates in each category:

| Withdrawal amount (EUR or RSD) | Category |
| --- | --- |
| 1-10 | Small treats |
| 11-100 | Dinner plans |
| 101-1,000 | Shopping spree |
| 1,001-10,000 | Luxury mode |
| Above 10,000 | Island dreams |

These are playful numeric bands, not exchange-rate conversions. Serbian-language templates insert the user's name and formatted amount/currency. Selection is random within the band and excludes the last 10 template IDs, even when the user changes their name, amount, or currency.

Local template history stays in memory across transactions and "Start over"; reloading the page clears it. No names or history are saved to browser storage. With AI disabled, no transaction data leaves the browser.

To expand the catalog, add distinct Serbian Latin-script templates using `{name}` and `{total}` to the relevant category, then run the checks above. The static build works directly on GitHub Pages, with or without AI.

## Optional live AI (Cloudflare Workers AI)

The separate [Worker](worker/index.ts) generates a fresh, short spending suggestion per transaction using `@cf/google/gemma-4-26b-a4b-it`. It uses a Cloudflare AI binding, not a browser API key. The frontend calls it while the cash animation runs and waits no longer than four seconds for a response. HTTP errors (including exhausted quota and rate limiting), network errors, invalid output, and timeouts automatically use the local catalog instead. The receipt identifies live AI or local fallback explicitly.

### Activate live AI

1. Create a Cloudflare account on the **Workers Free** plan and enable Workers AI. Review the model terms and current [Workers AI pricing](https://developers.cloudflare.com/workers-ai/platform/pricing/). The documented free allowance is **10,000 Neurons/day** (checked December 4, 2026), shared across the account. Neurons are not a fixed number of messages. On Free, exceeding the allowance fails requests; do not upgrade to Paid if you want to avoid paid overages. Limits and model availability can change.
2. Authenticate and deploy the Worker from the project root:

   ```sh
   npm ci
   npm run worker:login
   npm run worker:check
   npm run worker:deploy
   ```

3. Wrangler prints a URL such as `https://bad-decisions-advice.YOUR-SUBDOMAIN.workers.dev`. The frontend endpoint is that URL **plus `/advice`**.
4. For GitHub Pages, add a repository **Actions variable** (not a secret) at **Settings → Secrets and variables → Actions → Variables**:

   ```text
   VITE_AI_ADVICE_URL=https://bad-decisions-advice.YOUR-SUBDOMAIN.workers.dev/advice
   ```

5. Push/merge to `main` to rebuild Pages with this public endpoint. The Pages workflow does not deploy the Worker; run `worker:deploy` separately whenever Worker code or configuration changes.
6. For local frontend development, copy `.env.example` to `.env.local`, set the same URL, and restart `npm run dev`. Leaving the value empty disables live AI. Never put Cloudflare API tokens or other secrets in `VITE_*` variables: they become public build assets.

Test a deployed Worker with:

```sh
curl https://bad-decisions-advice.YOUR-SUBDOMAIN.workers.dev/advice \
  -H 'Origin: https://marcode04.github.io' \
  -H 'Content-Type: application/json' \
  --data '{"amount":100,"currency":"RSD"}'
```

### Privacy, safety, and abuse protection

- Only amount and currency are sent to Cloudflare for inference. The name is added to the message locally, never included in the prompt. Cloudflare also receives network metadata such as the caller's IP.
- The Worker accepts only numeric withdrawal context and EUR/RSD, limits request size, uses a fixed model and Serbian-language prompt, caps output tokens/length, and rejects links, markup, and malformed responses. The prompt requires family-friendly, non-financial-advice content. These safeguards cannot guarantee every model response is appropriate.
- Allowed browser origins and a per-IP limit of **5 requests/minute** are configured in [worker/wrangler.jsonc](worker/wrangler.jsonc). Update the origin list for a custom domain and remove localhost origins if unnecessary. Namespace `1001` must be unique to this limiter within your Cloudflare account.
- CORS is not authentication: non-browser clients can spoof origins. Cloudflare's binding rate limits are approximate per location, not a strict global spending cap. Public traffic can exhaust the free allowance; the catalog keeps the ATM functional. Use the Free plan and consider Turnstile or stronger controls before promoting a high-traffic deployment.
- AI output is rendered as React text, never HTML. Operational failures are logged without logging request names/bodies. No conversation or browser-stored history is sent to the model.
- `npm test` covers the Worker with mocked bindings and frontend success/fallback/timeout behavior. `npm run worker:check` validates the deployment bundle without consuming inference quota. Actual live inference requires your Cloudflare account and deployment.

## Limitations

- All balances and withdrawals are fictional; the app does not interact with payment networks.
- Without a configured Worker URL, advice comes only from the prewritten catalog. Live AI is optional and requires a separately deployed Cloudflare Worker.
- Spending suggestions are entertainment, not financial advice. AI wording and availability are not guaranteed.
- GitHub Pages deployment requires the repository's Pages source to be set to GitHub Actions.
