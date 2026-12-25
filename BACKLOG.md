# Pallattu OpenGraph Backlog

Legal, privacy, security, and release-governance items for `pallattu/pallattu-opengraph`.

Cross-reference central standards and draft templates in `pallattu/pallattu-governance` (private repository).

## Legal, Privacy, Security, and Release Governance

- [ ] **`OG-01` [P1] Document hosted R2 card Worker operational, acceptable-use, and privacy boundaries**
  - Document Cloudflare infrastructure logs, public caching of `GET /v1/cards/:app/:key`, authenticated-only `PUT`/`DELETE` via `OPENGRAPH_ADMIN_TOKEN`, personal noncommercial no-SLA status, and prohibition on uploading infringing or sensitive personal content (using `pallattu/pallattu-governance/templates/HOSTED-PRIVACY-POLICY-DRAFT.md`).
- [ ] **`OG-02` [P1] Add `SECURITY.md` vulnerability disclosure policy**
  - Add root `SECURITY.md` based on `pallattu/pallattu-governance/templates/SECURITY-DISCLOSURE-TEMPLATE.md` covering admin bearer auth, HTML escaping in tag serialization/`HTMLRewriter`, and R2 key validation.
- [ ] **`OG-03` [P2] Verify font and asset licensing in offline card generation scripts**
  - Document licenses for fonts and imagery used by `scripts/generate-card-batch.mjs` when generating distributed card JPEGs.
- [ ] **`OG-04` [P2] Complete pre-release verification for `@pallattu/opengraph`**
  - Verify MIT `LICENSE`, `Copyright (c) 2026 Jacob George`, and `pallattu/pallattu-governance/RELEASE-CHECKLIST.md` before npm or Worker releases.
