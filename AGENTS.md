# Project instructions

## Architecture

- This is a static React, TypeScript, and Vite application for a fictional ATM.
- Keep transaction rules and message generation in `src/lib`; keep screen composition in `src/App.tsx`.
- Spending templates live in `src/lib/spendingMessages.ts`, grouped by amount. Track recent template IDs rather than rendered text so changing names or currencies does not bypass repeat avoidance. Keep catalog boundary, personalization, and repeat-avoidance tests up to date.
- The core app must work without network access, a backend, a database, or real payment information.
- Optional live AI uses `src/lib/advice.ts` and the separate `worker/` Cloudflare Worker. Always preserve bounded waiting, explicit local fallback, and source labeling. Never send names to the AI service.
- GitHub Pages is the production host. Vite's base path must match the repository path.

## Conventions

- Use strict TypeScript and small, focused components and functions.
- Keep the experience in Serbian Latin script and preserve the playful, accessible ATM flow.
- Use semantic HTML, labels, keyboard-operable controls, and visible focus styles.
- Respect `prefers-reduced-motion` and keep audio opt-in.
- Never add real card data, payment processing, API secrets, or credentials to frontend code.
- If adding an optional AI service, it must be a separate secured backend and the local experience must continue working without it.

## Testing and quality

- Add focused tests for new transaction logic and user-visible behavior.
- Run `npm test`, `npm run lint`, and `npm run build` before considering a change complete.
- For Worker changes, also run `npm run worker:check`. Tests mock Cloudflare bindings; actual deployment/inference needs an authenticated Cloudflare account.
- Fix newly introduced TypeScript, lint, test, or build failures.
- Keep all platform-specific optional dependencies in `package-lock.json`; CI runs on Linux even when development happens on macOS. If regenerating the lockfile, use a clean directory without `node_modules` so npm does not omit other platforms.

## Deployment

- Production deploys only on pushes to `main` through the official GitHub Pages artifact/deploy workflow.
- Pull requests run validation only and must never deploy production.
- Keep GitHub Pages permissions scoped to the required Actions workflow permissions.
- Document any repository-side Pages configuration required for deployment.

## Agent guidance

- Inspect existing code and integrate unrelated work without reverting it.
- Make the smallest complete change, update directly related documentation, and validate it.
- Do not add services or dependencies unless they directly support the requested experience.
