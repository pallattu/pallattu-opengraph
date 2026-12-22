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
