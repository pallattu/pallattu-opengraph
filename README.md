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
