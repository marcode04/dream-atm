# Project instructions

## Architecture

- This is a static React, TypeScript, and Vite application for a fictional ATM.
- Keep transaction rules and message generation in `src/lib`; keep screen composition in `src/App.tsx`.
- The app must work without network access, a backend, a database, or real payment information.
- GitHub Pages is the production host. Vite's base path must match the repository path.

## Conventions

- Use strict TypeScript and small, focused components and functions.
- Keep the experience in English and preserve the playful, accessible ATM flow.
- Use semantic HTML, labels, keyboard-operable controls, and visible focus styles.
- Respect `prefers-reduced-motion` and keep audio opt-in.
- Never add real card data, payment processing, API secrets, or credentials to frontend code.
- If adding an optional AI service, it must be a separate secured backend and the local experience must continue working without it.

## Testing and quality

- Add focused tests for new transaction logic and user-visible behavior.
- Run `npm test`, `npm run lint`, and `npm run build` before considering a change complete.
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
