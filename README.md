# Bank of Bad Decisions ATM

A polished, playful ATM simulation for withdrawing imaginary money and receiving questionable spending advice. There are no real accounts, cards, or transactions.

## Features

- Personalized fictional debit card, animated insertion, withdrawal, and cash-dispensing screens.
- EUR and USD withdrawal flows, quick amount buttons, and amount validation.
- Randomized local spending suggestions with immediate-repeat avoidance.
- Optional sound effects (off by default), keyboard-friendly controls, and reduced-motion support.
- Responsive ATM interface with no backend, external API, or financial data.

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

## AI message generation

Spending advice is generated locally by `src/lib/atm.ts`; no prompt or personal name leaves the browser. No AI integration is enabled, so the app is complete without API access or secrets.

Free AI quotas can change and generally require a provider credential. Hugging Face's current Inference Providers documentation lists only **$0.10/month** in credits for free users, subject to change; Google Gemini API models may offer a free tier with model, region, and rate-limit restrictions. Neither is a durable, unlimited free service. A secret provider key must never be embedded in a GitHub Pages frontend or a Vite build-time environment variable. If an AI option is added later, put the credential behind a separately deployed server-side proxy, apply rate limits and data minimization, and preserve the local generator as a failure-safe fallback.

- [Gemini API pricing and free-tier details](https://ai.google.dev/gemini-api/docs/pricing)
- [Hugging Face Inference Providers pricing](https://huggingface.co/docs/inference-providers/pricing)

## Limitations

- All balances and withdrawals are fictional; the app does not interact with payment networks.
- Spending advice is a curated local message, not financial advice or AI output.
- GitHub Pages deployment requires the repository's Pages source to be set to GitHub Actions.
