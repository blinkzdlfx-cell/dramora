# Dramora implementation checkpoint — 1 December 2026

This file is the handoff point for the next implementation session. Status is evidence-based; a schema or design document is not counted as a working feature.

## Repository state

- Repository: `blinkzdlfx-cell/Dramora`
- Working branch: `feat/prototype-simplification`
- Pull request: #11, still a draft and not safe to merge yet.
- Supabase project: `hiyevsafaiehlzuqcngf` (`eu-west-1`), currently ACTIVE_HEALTHY.
- Live Edge Function: `dramora-chat`, version 6; still Cloudflare-only and still uses fixed 16-message / 32,000-character context.
- The RAG/usage migration has been applied to the live database and its key tables/RPC signatures were verified. Provider integration remains pending.
- No provider secrets were configured and no AI provider was enabled.

## RAG implementation proof — seven acceptance areas

| Area | Current evidence | Status |
|---|---|---|
| 1. Embedding generation | Gemini Embedding 2 (768 dimensions) selected in docs; no adapter or ingestion worker exists. | Pending |
| 2. Vector database | pgvector schema, 768-dimensional chunk column and HNSW index are in the staged migration. Migration not live. | Staged |
| 3. Hybrid retrieval | Owner/project-scoped lexical + semantic RRF RPC is in the staged migration. No live retrieval test. | Staged |
| 4. Document chunking | Chunk table supports source IDs, versions and chunk indexes; no chunker/ingestion pipeline. | Schema only |
| 5. User/project isolation | Intended owner/project filters and private schema restrictions are in SQL. Must run adversarial two-user tests against applied schema. | Partially designed |
| 6. Incremental indexing | No triggers, queue worker or idempotent document-version indexing process yet. | Pending |
| 7. Quota-exhaustion handling | Reservation/finalization/release RPCs are in staged migration. Chat function does not call them. | Staged |

## Requested integration work

| Workstream | Status |
|---|---|
| Cloudflare creative provider adapter | Existing legacy Cloudflare call only; not routed through resource reservations. |
| Gemini creative adapter | Not implemented; no Google consent gate in the chat path. |
| Groq background adapter | Not implemented. |
| Safe provider auth and budget checks | SQL foundation staged; adapters not wired. |
| Dynamic context summaries + project-scoped RAG | Summary tables exist; chat still loads only 16 messages and does not retrieve summaries or RAG chunks. |
| Background summary/fact/title jobs | Not implemented. |
| Consent and usage interfaces | Consent table staged; UI and withdrawal workflow not implemented. |
| Security, retrieval quality and quota reset tests | Only migration transaction dry-run was reported successful; full live tests pending. |
| Merge and live integration tests | Blocked until real integration, CI and acceptance tests pass. |

## Cloudflare Supabase activity monitor

Added under `infra/supabase-keepalive/`:
- `src/index.ts`: read-only request to the RLS-protected projects Data API, logs status and latency.
- `wrangler.toml`: daily Cron Trigger at 06:00 UTC (07:00 WAT).
- `README.md`: deployment and secret setup.

This Worker is committed to the branch but has NOT been deployed. It requires Cloudflare Worker secrets `SUPABASE_URL` and `SUPABASE_ANON_KEY`. Never use the service-role key. The daily ping is a safeguard, not a guarantee against Supabase inactivity pausing and not a backup.

## Required setup and blockers

1. Review/fix the staged SQL migration, including service-role authorization checks and RPC grants; apply only after validation.
2. Implement and test document chunking, Gemini embedding generation, incremental indexing and retrieval provenance.
3. Integrate all three provider adapters, reservations, actual/estimated usage reconciliation and no-paid-fallback routing into `dramora-chat`.
4. Add explicit Google Free-tier generation/embedding consent UI and withdrawal controls before sending private project data to Google.
5. Add Groq background jobs with idempotency, versioning and bounded processing.
6. Replace fixed message count with token-budgeted context built from recent messages, latest valid summaries, approved project memory and relevant RAG results.
7. Implement and run multi-user isolation, retrieval relevance, quota rollover/reservation races, provider timeout, exhaustion and no-paid-fallback tests.
8. Confirm email verification in the live Supabase Auth settings. The checked-in `supabase/config.toml` currently has `enable_confirmations = false`; do not claim email verification is active until this is corrected and tested.
9. Configure provider credentials in Supabase Edge Function secrets and Cloudflare Worker secrets using the dashboards/secure secret interfaces. Do not commit credentials or paste them into chat.
10. Run CI, typecheck, lint and production build; only then remove draft status and merge PR #11 after reviewing the complete diff.

## Provider secret names expected by the eventual implementation

Names must be finalized against the implemented adapters before configuration. Do not create arbitrary secrets now. Likely server-side values include Cloudflare account/token, Google Gemini API key, Groq API key, and the existing Supabase runtime values. AI feature flags must remain off until free-tier account quotas, Google data handling and budget settings are verified.

## Next session starting point

Start by reviewing the current branch head and this checkpoint. Do not merge PR #11 while its frontend integration and the backend acceptance criteria above remain incomplete. Complete one end-to-end vertical slice, verify it, then proceed to the next provider.


## Live verification update — 1 December 2026, 22:12 UTC

The migration was applied successfully as Supabase migration `20261201221034_dramora_rag_and_usage_accounting`. Live catalog checks confirmed:
- pgvector-backed knowledge chunks table exists.
- provider budgets, usage reservations and usage events exist.
- reserve, finalize and hybrid-search RPCs exist.
- Cloudflare budget is enabled (10,000 Neurons/day, 1,000 reserve); Gemini and Groq budgets remain disabled.
- Supabase project status is ACTIVE_HEALTHY.
- Current deployed `dramora-chat` remains version 6 and has not been replaced.

Security advisor output after migration:
- INFO: RLS-enabled private provider/usage tables and the RAG chunk table have no RLS policies. This is intentional for the current service-role-only access design only if browser roles have no table grants; direct privilege checks must confirm that.
- WARN: leaked-password protection is disabled. This is a separate Auth dashboard hardening task.

Email confirmation: branch `supabase/config.toml` now sets `enable_confirmations = true`. Hosted Auth settings and SMTP remain owner actions and have not been changed or verified.

No current CI workflow run was returned for the latest docs/config commits at the time of this check. PR #11 remains a draft and is not merged. It must not be merged until the real UI/backend integration, provider routing, background jobs and acceptance tests are complete.
