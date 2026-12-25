# Security Policy

## Scope

This policy covers:

- `@pallattu/opengraph` (`packages/core`)
- `pallattu-opengraph` Cloudflare Worker (`cloudflare/`)
- Offline card generation scripts (`scripts/`)

Support status: This project is maintained as a personal, noncommercial open-source initiative by Jacob George on a best-effort basis with no formal SLA.

## Reporting a Vulnerability

Do **not** open a public GitHub issue for suspected security vulnerabilities.

- **Preferred:** Use **Security -> Report a vulnerability** on GitHub (`https://github.com/pallattu/pallattu-opengraph/security/advisories/new`).
- **Include:** Affected package, version, or commit, minimal reproduction steps using synthetic data, expected vs. actual behavior, and potential impact.
- **Do not include:** Credentials, API keys, tokens, session cookies, or real user data.

## Safe Testing Rules

- Only test against local instances or systems you own.
- Do not attempt to bypass `OPENGRAPH_ADMIN_TOKEN` authentication or abuse R2 storage.
