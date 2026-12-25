# Repository Agent Instructions

- **Zero runtime dependencies**: Both `packages/core` (`@pallattu/opengraph`) and `cloudflare` (`pallattu-opengraph`) must keep `"dependencies": {}`. Do not add WASM, image, or font packages to runtime dependencies.
- **Offline card rendering**: Generate cards offline via `scripts/` using local browser/OS shaping (for English, Malayalam, and other complex scripts) and store finished JPEGs in the `pallattu-opengraph` R2 bucket.
- **Security**: `PUT` and `DELETE` card routes require `OPENGRAPH_ADMIN_TOKEN` via `Authorization: Bearer <token>` and fail closed when unset.
- **Commands**:
  - `npm test` runs Node unit tests across core and Worker handlers.
  - `npm run deploy` deploys the `pallattu-opengraph` Cloudflare Worker (prefer pushing to `main` so GitHub Actions deploys automatically).
- **CI/CD**:
  - `.github/workflows/ci.yml` runs unit tests on pushes and pull requests.
  - Cloudflare Workers Builds deploys `cloudflare/` automatically on pushes to `main` (`Build command: npm test`, `Deploy command: cd cloudflare && npx wrangler deploy`).
  - Do not hardcode `account_id` in `cloudflare/wrangler.toml`.

## Legal, Privacy, Security, and Release Governance

Cross-reference central governance standards in `pallattu/pallattu-governance` (private repository).

- **Assess impact on feature changes:** Whenever introducing or modifying features that affect data collection, logs, cookies, OAuth/auth, AI or external APIs, third-party dependencies, bundled fonts/icons/assets, hosted endpoints, UI legal copy, or network/system privileges, assess the privacy, security, licensing, and legal implications before merging.
- **Brand and operator accuracy:** Keep brand separation between **Pallattu** (`pallattu.dev`, open-source software and technology projects) and **Kootayma** (`kootayma.com`, Christian community applications). Both are personal, noncommercial initiatives operated by Jacob George, not registered legal entities (never describe either as an LLC, corporation, or registered nonprofit).
- **Strict constraints:** Preserve existing licenses and copyright notices verbatim. Do not introduce monetization, advertisements, or donations. Do not introduce inaccurate privacy claims. Verify legal and privacy documentation for accuracy against runtime behavior before publishing.
- **Pre-release verification:** Before cutting a release or deploying user-facing changes, verify legal, privacy, security, and licensing documentation against `RELEASE-CHECKLIST.md` in `pallattu/pallattu-governance`.
- **Repository note:** Preserve MIT licensing and fail-closed `OPENGRAPH_ADMIN_TOKEN` checks on mutating routes.
