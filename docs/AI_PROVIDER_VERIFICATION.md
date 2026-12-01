# AI provider verification and routing

**Reviewed:** 2026-12-01  
**Scope:** Free recurring API access only. Account-specific limits must be verified in each provider console before enablement.

## Decisions

- **Cloudflare Workers AI / Gemma 4 26B A4B:** primary creative-generation provider.
- **Google Gemini 3.8 Flash:** secondary creative-generation provider.
- **GroqCloud / GPT-OSS 20B:** background summaries, project-fact extraction, classification and title generation.
- **Google Gemini Embedding 2:** RAG embeddings at 768 dimensions. This is a distinct embedding endpoint/model, not the Gemini text-generation model.
- **Gemini 4 Argon:** excluded. It is not available on the Gemini API Free tier.
- OpenRouter remains excluded.

All providers are integrated as capability groups, but each provider remains disabled until its secret, account-specific quota and privacy gates are verified. There is no paid fallback, prepaid credit, hidden charge or automatic billing.

## Cloudflare — primary creative model

Model: `@cf/google/gemma-4-26b-a4b-it`

Cloudflare's Workers AI Free plan publishes 10,000 Neurons/day shared across applicable Workers AI workloads, resetting at 00:00 UTC. Dramora's initial application budget is 9,000 Neurons/day with a 1,000-Neuron safety reserve. This is not a guarantee that the full amount is available to Dramora if other workloads use the account.

The model is listed among Workers Free models. The account owner must still verify the actual plan, billing state, model availability and current usage dashboard.

Usage must be tracked in Neurons where provider data permits. If the provider does not return actual usage for a streamed response, store a conservative estimate and mark it as estimated.

## Google Gemini — secondary creative model and embedding service

### Text generation
Candidate: `gemini-3.8-flash`

The current Gemini API pricing page lists Gemini 3.8 Flash with free input/output access. Free-tier limits are model-, project- and account-dependent. Read the exact quota from Google AI Studio before enabling it.

Gemini 4 Argon (`gemini-4-argon`) is not available on the Free tier and must not be configured as an alternative.

### Embeddings
Candidate: `gemini-embedding-2`

The current Google pricing page lists Gemini Embedding 2 with free standard input. The API supports `output_dimensionality: 768`, which matches the initial pgvector schema.

**Important architecture distinction:** Gemini 3.8 Flash generation does not automatically produce a reusable vector embedding in the same generation request. Embedding generation is a separate API operation using Gemini Embedding 2. The same Google API key/provider can serve both operations, but they are distinct model calls and must be budgeted separately.

### Google Free-tier data handling
Google states that content submitted through the unpaid Gemini API tier may be used to improve its products. Dramora contains private creative work. Before sending any private conversation, screenplay, document, project memory or source chunk to either Google Free endpoint:
- Show a clear contextual disclosure.
- Obtain and record explicit user consent.
- Send only the minimum required context.
- Provide a way to withdraw future Google processing consent.
- Do not retroactively delete original work when consent is withdrawn; stop future Google calls and handle already-derived embeddings according to the user's deletion/export controls.

No Gemini provider call is enabled until this consent gate and account quota configuration exist.

## GroqCloud — background tasks

Candidate model: `openai/gpt-oss-20b`.

Groq's published base free limits list 30 RPM, 1,000 RPD, 8,000 TPM and 200,000 TPD for GPT-OSS 20B. Limits are organisation-level and the exact account Limits dashboard is authoritative. Dramora should use this provider for:
- Incremental conversation summaries.
- Structured project-fact extraction for user review/approval.
- Conversation and project title generation.
- Lightweight classification.

Do not call Groq after every message. Trigger background work at meaningful thresholds, process only new material plus the previous summary, and use idempotency/version checks. Preserve the full source conversation. Groq rate-limit headers and 429 retry information must be observed. If Groq's free quota is exhausted, defer background jobs rather than invoking a paid route.

Groq transcription is a separate capability and remains subject to independent account/free-quota verification; this document does not enable it.

## RAG and pgvector

Enable Supabase's `vector` extension and use a 768-dimensional embedding space for `gemini-embedding-2`. Combine:
- Semantic retrieval using pgvector cosine distance.
- Keyword retrieval using PostgreSQL full-text search.
- Reciprocal Rank Fusion to combine and deduplicate candidates.

Chunks must carry owner/project scope, source type/ID/version, chunk index, content hash, embedding model and provenance. Retrieve a small, relevant subset for the active task; never include all project history by default. If no relevant chunks pass the threshold, include no retrieved chunks. If embedding quota is exhausted, continue lexical search and defer semantic indexing.

Changing embedding model or dimensions requires a controlled re-embedding operation. Never mix vectors from different embedding spaces.

## Resource governance

- Remove the previous 10 requests/user/day and 20 requests/global/day ceilings.
- Use private, editable provider budgets and optional per-user daily budgets.
- Keep a configurable per-user burst guard.
- Reserve estimated resource use before inference and reconcile with actual usage after inference.
- Record provider/model, task type, input/output/total tokens, Neurons where relevant, actual-versus-estimated status, result and timestamp. Do not log prompts or private project content as usage telemetry.
- Do not enable a provider until a safe budget is configured from verified account-level limits.
- A quota error pauses that provider route. A different provider may be used only if it is independently enabled, within its free budget and compatible with the user's consent.

## Official references

- Cloudflare Workers AI pricing: https://developers.cloudflare.com/workers-ai/platform/pricing/
- Cloudflare Gemma 4 model: https://developers.cloudflare.com/workers-ai/models/gemma-4-26b-a4b-it/
- Gemini API pricing and free-tier data handling: https://ai.google.dev/gemini-api/docs/pricing
- Gemini embeddings and 768-dimensional output: https://ai.google.dev/gemini-api/docs/embeddings
- Groq model rate limits: https://console.groq.com/docs/rate-limits
- Supabase pgvector: https://supabase.com/docs/guides/database/extensions/pgvector
- Supabase hybrid search: https://supabase.com/docs/guides/ai/hybrid-search

**Status (1 December 2026):** Provider/model selection and public documentation reviewed. Migration `20261201221034_dramora_rag_and_usage_accounting` is now applied to the live Supabase project. Live catalog checks confirmed the pgvector chunk table, private provider budget/reservation/event tables and reserve/finalize/hybrid-search RPC signatures. Browser-role privilege checks confirmed anon and authenticated cannot read knowledge chunks or execute the search/reservation RPCs; service_role can. Cloudflare's budget row is enabled with the documented 10,000-Neuron ceiling and 1,000-Neuron reserve; Gemini and Groq remain disabled. The deployed dramora-chat function is still version 6 and has not been updated to use these features. Provider adapters, dynamic context/RAG integration, document chunking/embedding ingestion, background Groq jobs, consent/usage UI, live provider credentials, adversarial two-user tests and end-to-end AI tests remain pending. Keep DRAMORA_AI_ENABLED off. See docs/ACCOUNT_SETUP_AND_LIVE_TEST_RUNBOOK.md and docs/IMPLEMENTATION_CHECKPOINT_2026-12-01.md.
