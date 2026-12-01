# AI provider verification — Release 1

**Reviewed:** 2026-12-01  
**Authority:** `BUILD_NOW.md` controls implementation order and release scope. `DRAMORA_TECHNICAL_BLUEPRINT.md` Section 32 is the current architecture reference. This note records technical findings, not blanket approval to enable every candidate.

## Confirmed architecture

- Approved providers are Cloudflare Workers AI, Google Gemini API, and GroqCloud.
- OpenRouter is explicitly excluded.
- Strict free recurring use only. No paid upgrade, prepaid credits, trial credits, hidden charge, or automatic paid fallback.
- Model/provider availability and free eligibility must be checked against current official docs and the actual account console before production enablement.
- Ordinary chat uses a bounded server-side model call. Normal responses use SSE.
- Provider secrets stay in Supabase Edge Function secrets; never in Vite/browser variables.
- A quota/capacity error pauses the AI action. It must not trigger an unapproved or paid route.

## Verified candidates

### Main text model — Cloudflare Workers AI

Candidate: `@cf/google/gemma-4-26b-a4b-it`

Official documentation currently lists:
- 256,000-token context window.
- Streaming chat-completions support through Cloudflare's OpenAI-compatible REST endpoint.
- Function calling, reasoning and vision capability.
- Zero data retention.
- Cloudflare's Workers AI Free plan allocation is 10,000 Neurons per day, shared across applicable Workers AI workloads. Usage beyond that allocation requires the Workers Paid plan and is billed. Some models require paid billing; Gemma 4 26B A4B is explicitly listed among models available on Workers Free.

**Enablement gate:** verify the actual Cloudflare account is on Workers Free, has not enabled a paid plan/prepaid credits, and the model can be called without billing. The runtime must fail closed when the free-tier confirmation flag is absent. Never upgrade or purchase credits automatically.

### Speech-to-text — Cloudflare Workers AI

Candidate: `@cf/openai/whisper-large-v3-turbo`

Official model documentation lists transcription and translation tasks, zero data retention, and 46.63 Neurons per audio minute. At the 10,000-Neuron daily free allocation, the theoretical ceiling is about 214 audio minutes/day if no other Workers AI workload consumes Neurons. This is a shared ceiling, not a guaranteed allowance.

This is the preferred initial transcription candidate over Groq until the free-tier requirement is independently demonstrated for the user's Groq account. The UI should cap audio size/duration and handle quota exhaustion without paid fallback.

### Gemini API — approved provider, not enabled by this first adapter

Google's current pricing documentation shows free access only to selected models and states that content submitted on the Free tier may be used to improve Google's products. Paid tiers have different data handling and billing.

Because Dramora processes private stories, screenplays and project documents, do not route user project content to Gemini Free by default. Reassess only after the privacy disclosure/consent and model-specific free limits have been reviewed. No Gemini fallback is enabled by this implementation.

### GroqCloud — approved provider, but Whisper is not verified as free

Groq's current model and speech documentation lists `whisper-large-v3-turbo` at $0.04/hour and `whisper-large-v3` at $0.111/hour. The API documentation also distinguishes a 25 MB free-tier file-size limit from a 100 MB developer-tier limit; that upload limit does not make transcription free.

Therefore, do not activate Groq transcription under the strict no-paid-use rule unless the account console independently confirms an ongoing free recurring allowance sufficient for this workload. No paid Groq route or fallback is configured.

## Deferred RAG models

Cloudflare's `@cf/google/embeddinggemma-2` documentation confirms 768 dimensions by default, with supported reduced dimensions of 512, 256 and 128. The current `BUILD_NOW.md` implementation sequence starts with PostgreSQL full-text search and defers pgvector/embeddings until representative retrieval tests show full-text search is insufficient. Therefore no embedding model, vector column, or vector index is enabled in this first chat integration.

## First implementation boundary

The initial Edge Function uses only Cloudflare Gemma 4 for text generation. It authenticates the Supabase user, verifies ownership of the conversation and source user message, loads bounded recent context, streams the provider response, and persists the completed assistant message. Missing secrets, disabled free-tier confirmation, quota exhaustion, provider errors, and persistence failures must fail explicitly. There is no automatic paid or third-party fallback.

## Official documentation checked

- Cloudflare Workers AI pricing: https://developers.cloudflare.com/workers-ai/platform/pricing/
- Cloudflare Gemma 4 model: https://developers.cloudflare.com/workers-ai/models/gemma-4-26b-a4b-it/
- Cloudflare OpenAI-compatible endpoint and streaming: https://developers.cloudflare.com/workers-ai/configuration/open-ai-compatibility/
- Cloudflare Whisper Large V3 Turbo: https://developers.cloudflare.com/workers-ai/models/whisper-large-v3-turbo/
- Cloudflare EmbeddingGemma 2: https://developers.cloudflare.com/workers-ai/models/embeddinggemma-2/
- Gemini API pricing and Free-tier data handling: https://ai.google.dev/gemini-api/docs/pricing
- Groq speech-to-text models and limits: https://console.groq.com/docs/speech-to-text
- Groq supported models and pricing: https://console.groq.com/docs/models

**Status:** Model and API documentation verified. Account-specific billing/free-tier status and credentials are not yet verified; production AI remains disabled until the account gate and secrets are configured.
