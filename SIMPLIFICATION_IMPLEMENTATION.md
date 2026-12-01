# Dramora prototype simplification implementation

**Branch:** `feat/prototype-simplification`  
**Prototype source of truth:** `prototype-source/current/`  
**Status:** In progress — first simplification pass applied and validated against the extracted prototype. The live app entry point is not yet switched to the prototype.

## Source verification

The uploaded ZIP was extracted by GitHub Actions and persisted in the repository. The extracted source contains the full React/Vite prototype, including the application shell, dashboard, project workspace, sidebar, Dramora panel, screenplay editor, scenes, references, documents, and settings.

The existing production foundation is a separate React/Vite application with Supabase Auth and project/conversation services. The prototype uses mock authentication, mock persistence, and simulated AI responses. Do not replace the existing app or wire mock services into production. Adoption must be a controlled integration: retain Supabase Auth and existing service boundaries, then replace mock data/runtime behavior with real services as each vertical slice is ready.

## Decisions consolidated from the latest Dramora planning sessions

### Studios and responsibilities

- **AI Video Studio:** develop video concepts, scenes, shots, visual direction, and copyable prompts for external image/video generators.
- **Film Studio:** develop stories and write/revise professional screenplays.
- Keep these studios distinct; share reusable project, conversation, prompt, document, and entity foundations where appropriate.

### Production format versus story structure

Production format and narrative structure are separate choices.

- Production formats include feature film, short film, television series, and episode.
- Narrative structures include three-act, five-act, Hero's Journey, Save the Cat, nonlinear/multi-timeline, in medias res, episodic, and custom structures.
- Recommend a structure from the premise, genre, length, and intended format; never force all stories into three acts.
- Keep beats, sequences, scenes, screenplay pages, shots, and generator clips linked but distinct.
- A scene may be split into generator-compatible clips without becoming multiple screenplay scenes.

### Screenplay integrity

- The screenplay is a persistent editable artifact independent of chat history.
- Revisions should be scoped, previewable, versioned, and non-destructive.
- Preserve relationships between acts/parts, sequences, beats, scenes, and shots.
- Warn about downstream impacts instead of silently deleting dependent work.

## Simplification work applied in this branch

1. **Workspace navigation:** primary workspace navigation is reduced to Overview, Scenes, Prompts, Documents for AI Video Studio; and Overview, Screenplay, Prompts, Documents for Film Studio. Advanced destinations are grouped under More in the workspace and sidebar.
2. **New project:** new projects now open Dramora automatically and receive three studio-specific starter chips. Third-party platform names were removed from the AI Video Studio starter chip labels.
3. **Dramora panel:** the header is reduced to conversation switch/rename, New conversation, desktop overflow for docking, Minimise, and Close. The delivery preference selector is removed; delivery defaults to Dramora's existing internal default. The empty-state text about isolated conversation history is removed.
4. **Prompt cards:** generated reference prompts now attach structured prompt-card data to their originating assistant messages. Chat cards show title, IMAGE/VIDEO, aspect ratio, preview, Copy/Copied state, and Open in Prompts. The Prompts workspace and scene-linked prompts have Copy all actions. Existing detail-page copy remains available; clipboard copy now includes the negative prompt where present.
5. **Readability and touch:** composer and prompt-card body text use 14px, and the revised panel controls use 44px targets. A full mobile/accessibility audit remains.
6. **Advanced tools:** a central feature-flag module was added with all seven requested flags false by default. The Settings toggle enables the group; workspace/sidebar More menus are gated by that preference, and Reference Packs are hidden until enabled. Existing advanced components/routes are preserved.

## Important remaining integration work

- Integrate the extracted prototype UI into the production app without replacing Supabase Auth or project services with mock services.
- Reconcile prototype dependencies and lockfile with the root app dependency set.
- Replace mock project, conversation, message, document, screenplay, and prompt persistence with Supabase-backed services.
- Replace the simulated chat runtime with the approved Supabase Edge Function/provider orchestration.
- Persist prompt-card references and copied-state-independent prompt content in Supabase; current chat prompt cards are prototype-local and generated from the mock runtime.
- Complete the settings-only autonomy control: the selector is removed from the Dramora panel and Settings already holds the Guided/Balanced/Autonomous default (Balanced). Confirm the existing setting controls all runtime behavior after Supabase integration.
- Ensure the new-project flow focuses the composer and shows exactly the three specified starter actions.
- Complete feature-flag gating for each advanced area, including packs and continuity.
- Add story-structure selection and structure-aware beat/sequence models beyond the current three-act UI controls.
- Complete accessibility/mobile checks, lint, tests, and production build against the integrated application.

## Validation

Latest branch CI run: `46736397580` — **success**.

- Existing application: dependency install, typecheck, and production build passed.
- Extracted prototype: dependency install, lint, tests, and production build passed.
- The extracted prototype uses its own package manifest and is validated separately; its dependencies have not yet been merged into the production app.
- These checks validate the current branch source, not a production deployment or Supabase-backed end-to-end behavior.


## AI integration and Supabase verification — 1 December 2026

### Verified live Supabase project

- Project: `dramora`
- Project ref: `hiyevsafaiehlzuqcngf`
- Region: `eu-west-1`
- Current state: `ACTIVE_HEALTHY`
- The four existing foundation migrations are applied. The live database contains profiles, projects, conversations, messages, tasks, task events/control requests, and versioned conversation/project context summaries.
- RLS is enabled on the inspected user-owned tables. The live policy inspection confirms that authenticated users can select only their own projects/conversations/messages and can insert only their own user-role messages. Assistant messages remain server-owned.
- Added and applied `messages_assistant_reply_once_idx`, which prevents duplicate assistant replies for the same source user message.

### Deployed Edge Function

- Function: `dramora-chat`
- Deployment state: `ACTIVE`
- Version: 2
- JWT verification: enabled.
- It independently validates the caller's Supabase JWT, verifies conversation/project/message ownership, loads at most 16 recent messages within a 32,000-character total context budget, calls the Cloudflare Workers AI Chat Completions endpoint, streams SSE, and persists the completed assistant response through the trusted server-side client.
- It uses only `@cf/google/gemma-4-26b-a4b-it` for text generation. There is no Gemini, Groq, OpenRouter, paid, or automatic provider fallback.
- It fails closed until both `DRAMORA_AI_ENABLED=true` and `DRAMORA_CLOUDFLARE_FREE_TIER_CONFIRMED=true` are configured. It also requires `CLOUDFLARE_ACCOUNT_ID` and `CLOUDFLARE_API_TOKEN`. The Supabase project URL/keys are provided by the Edge Function runtime.
- Provider credentials must be configured in Supabase Edge Function Secrets, never in Vite variables or Git. The actual Cloudflare account billing state has not been independently verified, so the function is deployed but AI generation is intentionally disabled.

### Frontend chat changes

- Replaced the non-streaming function invocation with an authenticated fetch to `/functions/v1/dramora-chat`.
- Chat now consumes SSE deltas and displays a responding state while the provider generates.
- Removed the initial chat screen's Supabase Realtime subscription; it refreshes on window focus and after sending, consistent with the current no-Realtime initial architecture.
- The user message is saved before the provider call. The Edge Function owns assistant-message persistence.

### Provider verification

See `docs/AI_PROVIDER_VERIFICATION.md` for official documentation, model IDs, free-tier constraints, privacy findings and enablement gates.

- Cloudflare Gemma 4 26B A4B is documented as available on Workers Free and supports the compatible chat endpoint. Workers AI has a shared 10,000-Neuron/day free allocation; exceeding it on Workers Free fails rather than switching to a paid plan.
- Cloudflare Whisper Large V3 Turbo is a candidate for later transcription, with a shared Neuron quota; it is not wired into the UI yet.
- Gemini Free has a data-use caveat and is not enabled for private project content.
- Groq Whisper is priced per audio hour in the current documentation, so it is not treated as a free recurring service.
- EmbeddingGemma 2 remains deferred because the current implementation sequence starts with PostgreSQL full-text search; no vector schema or embeddings are activated.

### Not yet verified / remaining

- Cloudflare account plan/billing state and token permissions must be confirmed by the owner in Cloudflare.
- Supabase Edge Function secrets are not set by the available connection. The function therefore remains fail-closed.
- The deployed function has not yet passed an authenticated end-to-end model request because the provider credentials and free-tier confirmation are not configured.
- CI is running against the latest branch commit; report the final result after completion.
- This is the first live AI chat vertical slice, not completion of the full Dramora Release 1 artifact suite. Documents/versioning, screenplay persistence, prompt/scene/entity records, durable multi-stage task execution, privacy/legal acceptance, transcription UI and end-to-end RLS tests remain separate implementation work.
