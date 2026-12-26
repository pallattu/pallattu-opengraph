# Pallattu OpenGraph

Zero-dependency Open Graph metadata helper and R2-backed card service for Cloudflare Workers.

## Packages

- `@pallattu/opengraph` (`packages/core`): zero-dependency metadata builder, HTML tag serializer, `HTMLRewriter` helper, and cache key/URL builders.
- `pallattu-opengraph` (`cloudflare`): zero-dependency Cloudflare Worker serving cached `1200x630` cards from R2 with authenticated `PUT`/`DELETE` upload APIs.
- `scripts/generate-card-batch.mjs`: offline card generator using local Chromium/system fonts (native HarfBuzz shaping for English, Malayalam, and other scripts) to render crisp `1200x630` JPEGs and upload them to R2.

## Design rule

Both `@pallattu/opengraph` and the `pallattu-opengraph` Worker keep `"dependencies": {}` (zero third-party runtime dependencies).

## Endpoints

- `GET /health`
- `POST /v1/meta`
- `GET /v1/cards/:app/:key`
- `PUT /v1/cards/:app/:key` (`Authorization: Bearer <OPENGRAPH_ADMIN_TOKEN>`)
- `DELETE /v1/cards/:app/:key` (`Authorization: Bearer <OPENGRAPH_ADMIN_TOKEN>`)

## Commands

```bash
npm test
npm run deploy
```

## Automatic Deploy (Cloudflare Workers Builds)

This repository is connected to Cloudflare Workers Builds (`pallattu-opengraph`). Every push to `main` runs:

- **Build command:** `npm test`
- **Deploy command:** `cd cloudflare && npx wrangler deploy`

No Cloudflare API token is needed in GitHub. GitHub Actions (`.github/workflows/ci.yml`) runs unit tests on pushes and pull requests.

## Hosted service, acceptable use, and licensing

Pallattu OpenGraph is a personal, noncommercial open-source project operated by Jacob George (not a registered legal entity), licensed under MIT and provided **"AS IS"** without warranty or SLA.

- **Worker operations & privacy:** Cloudflare hosts the Worker and R2 bucket, processing standard network metadata (IP address, time, path, status). Card objects under `GET /v1/cards/:app/:key` are publicly cached. Mutating routes (`PUT`/`DELETE`) require `OPENGRAPH_ADMIN_TOKEN` and fail closed when unset. Do not upload sensitive personal data or infringing content.
- **Offline card rendering assets:** When running `scripts/generate-card-batch.mjs`, verify that any system or bundled fonts and imagery used in generated cards permit redistribution.

## Accessibility

See the [accessibility statement](ACCESSIBILITY.md) for our accessibility target and how to report barriers.
