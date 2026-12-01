# Dramora — BUILD NOW

**Status:** Authoritative implementation sequence and scope  
**Purpose:** Defines what to build now, in what order, and what is explicitly deferred.  
**Full specification:** `DRAMORA_TECHNICAL_BLUEPRINT.md`  
**Authority:** This document governs implementation sequence and release scope. For architecture conflicts with older blueprint material, follow this document and the blueprint's current-decision section (Section 32). Do not revive superseded architecture by reference to older sections.

---

## 1. Product goal and core loop

Dramora is a creative-production workspace with two studios:

- **AI Video Studio** — develops concepts, scenes, shots, visual direction, and prompts for use in external image/video generation tools.
- **Film Studio** — supports story development, industry-standard screenplay writing, revision, and production documents.

Dramora prepares text-based creative and production materials. It does not generate images or videos in the initial release.

The core user journey is:

1. Start a project.
2. Talk to Dramora.
3. Receive a structured result in the project workspace.
4. Copy a prompt or use the saved document.

For prompt-oriented tasks, target the shortest practical path: **New Project → describe the idea → Copy Prompt**. A user should not have to navigate through unnecessary setup or configuration.

## 2. Initial-release boundaries

### Included
- AI Video Studio and Film Studio.
- Projects, conversations, messages, and project context.
- Text-first Dramora interaction.
- Structured creative outputs saved as project artifacts.
- Prompt cards with copy actions.
- Editable documents and version history.
- Screenplay writing and revision workflows in Film Studio.
- Speech-to-text transcription, subject to Slice 2 implementation and provider verification.
- Export of supported text/document formats as specified by the active slice.

### Excluded or deferred
- Native image generation.
- Native video generation.
- Image/media uploads in the initial text-first release.
- Paid services, paid fallbacks, or hidden charges.
- Realtime sockets in the initial implementation.
- pgvector/embeddings until PostgreSQL full-text retrieval fails representative tests.
- PDF/DOCX import/export in the initial release unless separately approved.
- Entity merging and other advanced capabilities not required by the current slice.
- Cloudflare Workflows, Hyperdrive, and a mandatory LangGraph Postgres checkpointer.
- Additional databases, D1, Neon, Vercel, or OpenRouter.

## 3. Non-negotiable operating rules

### Free-tier and cost controls
- Use strictly free recurring tiers for the initial release. Do not silently fall back to a paid model, API, or service.
- Report any requirement that cannot be met within verified free-tier limits before proceeding.
- When a quota is exhausted, pause AI actions and show a clear quota notice.
- Quota exhaustion must not disable ordinary editing, version history, or export of already-saved work.
- Bound model context, output length, retries, task duration, and provider calls.
- Use lightweight models for titles, summaries, and classification; reserve the main model for substantive creative work.
- Use deterministic application code for deterministic operations.
- Save version snapshots at meaningful milestones and AI changes, not on every keystroke.
- Cap retained versions according to the approved retention policy.

### Data and backend
- Supabase PostgreSQL is the only application database and canonical source of truth.
- Use Supabase Auth and Row Level Security for user-owned data.
- The browser may read/write directly through the Supabase client only where RLS and the operation's security model make that safe.
- Supabase Edge Functions are reserved for secrets, provider orchestration, privileged operations, and operations that must not run in the browser.
- Never expose service-role credentials or provider secrets to the client.
- Do not connect screens to live backend services until the required tables, RLS policies, and tests exist.
- No realtime sockets initially. Refetch on focus and poll task status where required.

### Implementation discipline
- Implement one slice at a time.
- Preserve existing approved UI and component structure.
- Prefer existing components and service boundaries; do not redesign or rebuild working UI without a demonstrated requirement.
- Replace mock-service implementations behind their existing method names and data shapes where practical.
- Keep PRs focused and substantial enough to be meaningful.
- Typecheck, tests, and production build must pass for a slice to be considered complete.
- Completion requires evidence from the real Supabase schema and RLS tests, not mock-only demonstrations.

## 4. Frontend and prototype rules

The approved Google AI Studio prototype is the UI source of truth.

- Preserve its component structure, visual design, styling, and working interactions.
- Do not redraw the application or replace working components with newly invented equivalents.
- Simplify the default experience without deleting advanced functionality.
- Replace mock data with Supabase-backed behavior one vertical slice at a time, keeping the existing service-layer contracts where possible.
- Screens and features not included in the current slice remain available behind the appropriate advanced/More area or feature flag; do not delete them.
- Preserve the React/Vite build and Cloudflare Workers deployment compatibility. Do not change deployment architecture as a side effect of UI work.
- Keep the existing public environment variables limited to `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY`. No secrets in browser code.

### Existing data contracts
- Studio values: `ai_video` and `film`.
- Message roles: `user` and `assistant`.
- User-owned records include `owner_id`.
- IDs are stable strings.
- Do not casually rename existing contracts during the prototype adoption.

## 5. Default navigation and workspace

### AI Video Studio primary navigation
1. Overview
2. Scenes
3. Prompts
4. Documents

### Film Studio primary navigation
1. Overview
2. Screenplay
3. Prompts / References
4. Documents

The full label **Visual References** may remain in relevant headings or detail views, but the primary navigation label is **Prompts**.

Advanced areas such as Bible & Entities, Timeline, Relationship Map, Platform Research, and Production Prep belong under **More** or an equivalent advanced-tools area. Project Settings belongs behind the project gear/settings control.

The sidebar should keep conversations, documents, and prompts easy to reach. Less frequently used sections should be grouped under More.

The dashboard should prioritize recent projects and a prominent New Project action. Avoid adding unrelated dashboard widgets that compete with the core action.

## 6. Dramora interaction

### Panel header
Keep the header focused on:
- Conversation title, with switch/rename capability.
- New conversation.
- Minimise.
- Close.
- Dock control in the desktop-only overflow menu.

### Composer
The composer contains only:
- Text input.
- Microphone/transcription control.
- Send, or Stop while a task is running.

Do not put an autonomy selector or delivery-preference selector in every message composer.

Autonomy is configured in Settings and defaults to **Balanced**.

Default delivery behavior is **Dramora chooses**. Ask the user about delivery format only when a large request genuinely requires a choice between materially different outputs. Ask one concise inline question with two or three clear buttons.

### Response presentation
- Small requests receive a direct text answer and, where relevant, a compact result card.
- Multi-step tasks may show a concise plan or material assumptions.
- Show no more than one of a plan, assumptions card, or approval card at a time.
- Progress UI reports observable task stages and statuses; it must not expose private chain-of-thought.
- Preserve user-approved work. Do not silently overwrite approved documents or project facts.

### Context indicator
Show a small, one-line project/conversation context chip. It is tappable to inspect the context being used. Do not let it dominate the chat interface.

## 7. Prompt cards and copy workflow

A prompt generated in chat should be represented as a compact, reusable card containing:
- Prompt title.
- IMAGE or VIDEO badge.
- Aspect-ratio badge when applicable.
- A short two- or three-line preview.
- A prominent **Copy** action with a visible Copied state.
- **Open in Prompts** navigation.

The Copy action copies the complete prompt text to the clipboard, not merely the preview or the surrounding conversation.

The Prompts area should support **Copy all** where a project or scene contains multiple prompts. Scene views should also provide Copy all prompts for that scene.

Keep a prompt detail view and place its Copy action near the top. Copying a prompt prepares it for pasting into an external generator; it does not generate media inside Dramora.

## 8. New-project experience

Selecting AI Video Studio or Film Studio creates an Untitled project and opens its workspace. Dramora opens automatically, with the composer focused and exactly three relevant starter chips for the selected studio.

Starter chips must be studio-specific and must not hard-code third-party platform names.

Project title remains inline-editable. Project title and conversation title are separate concepts.

Do not add a long mandatory setup questionnaire before the user can begin.

## 9. Accessibility and responsive behavior

- Chat and prompt-card body text on mobile must be at least 14px.
- Interactive touch targets must be at least 44px.
- Reduce unnecessary visual density.
- Preserve keyboard access, focus visibility, readable contrast, and responsive layouts.
- Respect reduced-motion preferences.

## 10. Advanced feature flags

Create or maintain `src/lib/featureFlags.ts` with these flags disabled by default:

- `bible`
- `timeline`
- `relationshipMap`
- `platformResearch`
- `productionPrep`
- `packs`
- `continuity`

Settings should provide an **Advanced tools** control that enables/disables the advanced group. Feature flags control visibility/availability; they must not be used as a substitute for authorization.

## 11. Implementation slices

### Slice 1 — Core workspace and first useful output

Implement:
- Authentication and user-owned projects.
- Conversations and messages with persistence.
- Streaming through one Supabase Edge Function and a provider adapter, using only verified free providers.
- Bounded, short tasks and safe retry behavior.
- Persisted structured results.
- Documents using Tiptap, with one-second autosave, version history, restore-as-new-version, and Markdown/TXT/JSON export.
- Prompt cards and copy actions.
- Settings and Balanced autonomy.
- Quota handling and legal acceptance records.
- Supabase schema, RLS policies, and tests for every connected screen.

Acceptance:
- A mobile user can reach a copied prompt in three primary actions after project creation.
- Refresh restores the project, conversation, messages, and saved artifacts.
- Quota exhaustion pauses AI work and shows a clear notice while editing/versioning/export continue.
- RLS tests prove users cannot read or mutate another user's records.
- Typecheck, tests, and production build pass.
- The deployed frontend remains compatible with the existing Cloudflare Workers build/deployment setup.

### Slice 2 — Structured film and production workflows

Implement:
- Bible and entity records.
- Scenes, shots, and segments.
- Screenplay editor with Fountain import/export.
- Explicit links between screenplay scenes and scene records.
- Speech transcription using the verified free GroqCloud Whisper service/model, subject to current limits and availability.
- Durable multi-step tasks using pgmq and bounded consumers, with persisted task state.
- Stop, Continue, Retry, and approval controls.
- Progressive persistence so completed sections are not lost if a later step fails.

### Slice 3 — Production handoff and hardening

Implement:
- Production packs and ZIP export.
- Relationship map.
- Continuity and impact analysis.
- Timeline.
- Storage lifecycle and cleanup.
- Backup/export/restore drills.
- Security and prompt-injection tests.
- Operational and cost-limit verification.

pgvector may be introduced only if PostgreSQL full-text search fails representative retrieval tests and the measured benefit justifies its cost and complexity.

## 12. Explicitly superseded approaches

The following older recommendations are not part of the current implementation plan:
- Cloudflare Workflows as the required durable task engine.
- Cloudflare Hyperdrive as a required database connection layer.
- LangGraph Postgres checkpointer as a mandatory persistence mechanism.
- OpenAI gpt-transcribe.
- Separate databases or additional backend providers.
- Realtime sockets in the initial release.
- Automatic vector-store/embedding setup.
- Earlier roadmap sequences that require a fresh frontend rebuild rather than adopting the approved prototype.

Do not reintroduce these without new research, a concrete requirement, and explicit user approval.

## 13. Completion reporting

At the end of the prototype simplification pass, report sections 1–6 as **Done / Partial / Skipped**, with reasons.

Also report:
- Number of user actions from landing page to copied prompt.
- Lint result.
- Test result.
- Typecheck result.
- Production build result.
- Cloudflare Workers build/deployment compatibility result.
- Any requirement not met within verified free-tier limits.

A slice is not complete merely because its UI exists. It is complete only when the required real backend behavior, authorization, persistence, tests, and build evidence exist.

---

## Working rule

**One slice at a time. Preserve the approved prototype. Implement the smallest complete vertical slice, verify it, and only then proceed.**


## 14. Film Studio — story and screenplay workflow

Film Studio must support professional writing without forcing every project into one storytelling method.

### 14.1 Production formats

At project creation, establish a production format using a short choice or natural-language understanding. Initial format options:

- Feature film.
- Short film.
- Television series.
- Television episode.

Stage play is a distinct dramatic format and is deferred until the film/television screenplay workflow is stable. Keep the data model extensible so stage-play formatting can be added without treating it as a screenplay.

Allow a custom format where appropriate. Do not force users to answer a long questionnaire before they can start.

### 14.2 Story development

Dramora helps the writer develop, as needed:

- Concept and premise.
- Logline.
- Synopsis.
- Genre, tone, audience, and intended format.
- Setting and story world.
- Main characters and relationships.
- Central dramatic conflict and stakes.
- Themes.
- Character arcs.

Ask only questions that materially affect the story. State assumptions when useful and let the writer correct them. Save approved story facts as structured project context rather than relying on chat history.

### 14.3 Structure selection

Do not make three-act structure mandatory. Dramora may recommend and support multiple approaches, including:

- Three-act structure.
- Five-act structure.
- Hero's Journey.
- Save the Cat beat sheet.
- Nonlinear / multi-timeline narrative.
- In medias res opening.
- Episodic structure.

These are structural approaches, not mutually exclusive screenplay formats. A project may combine approaches, for example a three-act macro structure with a nonlinear timeline.

Workflow:
1. Understand the story premise, format, genre, and creative intent.
2. Recommend a structure and briefly explain why it fits.
3. Let the writer accept, modify, combine, or choose another structure.
4. Build an editable outline with acts/parts, sequences, major beats, character arcs, and scene outline as appropriate.
5. Preserve links between outline beats and scenes.
6. If the structure changes later, propose an impact-aware revision; do not silently discard existing scenes or approved writing.

A structure is a planning aid, not a rigid rule. Dramora must support stories that do not fit a conventional template.

### 14.4 Screenplay drafting

The screenplay is a first-class, persistent project document independent of conversation history.

Use professional screenplay elements where applicable:
- Scene headings / sluglines.
- Action.
- Character cues.
- Dialogue.
- Parentheticals.
- Transitions where justified.

Use standard screenplay formatting conventions and Fountain import/export in Slice 2. Do not treat the screenplay as an ordinary chat transcript or essay.

Generate in manageable scenes or sequences. Persist completed work progressively. Keep stable document and scene identifiers so revisions do not break references.

### 14.5 Revision and writer control

Support revision at these scopes:
- Line.
- Dialogue block.
- Scene.
- Character.
- Sequence.
- Structure.
- Whole screenplay review.

For a targeted revision:
1. Identify the selected passage or linked scene.
2. Gather only relevant story facts, character facts, and surrounding context.
3. Generate a proposed change.
4. Show a clear preview or diff.
5. Let the writer Accept, Reject, or Try Again.
6. Apply only the accepted change.
7. Create a version checkpoint for accepted significant changes.

Never regenerate or overwrite the entire screenplay when the user requests a local edit. Never silently change approved writing. If a requested edit has consequences elsewhere, explain the likely impact and ask before applying broad changes.

### 14.6 Review and finalization

Provide a review report for:
- Missing or incomplete scenes.
- Character and relationship consistency.
- Unresolved plotlines.
- Timeline and continuity issues.
- Scene-heading and screenplay-format consistency.
- Dialogue/action clarity and repetition.
- Character introductions and story progression.
- Ending and payoff completeness.

Report issues and suggested fixes; do not silently rewrite the script. The writer controls final approval. A final draft is a named, immutable milestone; later changes create a new revision/version rather than erasing it.

### 14.7 Screenplay persistence model

Keep screenplay content independent of chat:
- Stable screenplay/document ID.
- Stable scene IDs and ordering.
- Structured document content.
- Links to outline beats, characters, and project facts where implemented.
- Version snapshots and revision metadata.
- Approval/final-draft status.

Conversation messages are instructions and discussion; the screenplay document is the canonical editable artifact.

Detailed workflow: `docs/FILM_STUDIO_SCREENPLAY_WORKFLOW.md`.

## 15. AI Video Studio — creative production workflow

AI Video Studio helps users prepare an AI-assisted video project for execution in external image/video tools. Dramora does not generate the media in the initial release.

### 15.1 Production formats

Support initial project formats such as:
- Cinematic short.
- Documentary.
- Music video.
- Advertisement.
- Social media video.
- Explainer video.
- Promotional video.

Allow a custom format. The selected format guides the workflow and output templates; it must not prevent a user from describing a different kind of production.

### 15.2 Six-stage workflow

**Stage 1 — Concept development**
- Concept, objective, audience, genre/style, tone, duration, aspect ratio, intended destination/platform, and constraints.
- Output: approved creative brief.

**Stage 2 — Story and script development**
- Choose an appropriate content approach: screenplay for narrative work; narration, interview structure, segment outline, or message sequence for documentary, promotional, explainer, and other non-fiction formats.
- Develop logline, synopsis, outline, script, narration, dialogue, or segment breakdown as relevant.
- Output: approved script/outline and segment or scene structure.

**Stage 3 — Visual development**
- Character descriptions and identity/continuity traits.
- Environments and locations.
- Costumes, props, lighting, colour palette, visual style, and reference descriptions.
- Output: reusable visual reference records and character reference-sheet instructions. These are text/reference materials in the initial release, not generated images.

**Stage 4 — Scene and shot planning**
- Break scenes or segments into shots.
- Record shot purpose, subject/action, framing, camera movement, environment, lighting, estimated duration, aspect ratio, and continuity notes where relevant.
- Output: editable scene and shot plan.

**Stage 5 — Prompt development**
- Create separate prompts for character references, environments, still images, and video shots as required.
- Consider a selected external generator's documented capabilities only when the user asks for platform-specific prompt adaptation and the information is verified.
- Each prompt is a persistent, editable artifact with title, type, aspect ratio when applicable, full text, preview, and copy action.
- Support copying one prompt, all prompts for a scene, or all project prompts.
- Output: copy-ready prompt library.

**Stage 6 — Production preparation**
- Prepare scene/shot checklists, production breakdown, continuity notes, voiceover, sound/music direction, and editing guidance as relevant.
- Output: an organised production handoff pack. Full packs/ZIP export are Slice 3.

### 15.3 Format-aware behavior

Dramora must adapt the workflow to the project:
- Narrative cinematic work uses characters, story scenes, shots, and continuity.
- Documentary work may use research, narration, interviews, and supporting visuals.
- Music videos may use track sections, performance/concept sequences, visual motifs, and shot plans.
- Advertisements and promotional videos may use a hook, key messages, product/service visuals, call to action, and duration constraints.
- Explainers may use sections, narration, demonstrations, and supporting visual instructions.

Do not force every video project into a fictional screenplay or character-driven structure.

### 15.4 Shared project model and studio distinction

Both studios use the same Dramora conversation, project ownership, document/version infrastructure, and prompt-copy interaction. Their primary artifacts differ:

- Film Studio: story foundation, structure, screenplay, characters, and story/production documents.
- AI Video Studio: creative brief, script/segments, visual references, scenes, shots, prompts, and production preparation.

Keep overlapping concepts linked rather than duplicating inconsistent records. For example, a character or scene can be referenced by multiple documents and prompts.

Detailed workflow: `docs/AI_VIDEO_STUDIO_WORKFLOW.md`.



## 16. Repository readiness and implementation kickoff

**Repository inspection date:** December 1, 2026.

The current repository contains a small React/Vite application scaffold with Supabase authentication and project/conversation service code. It is not yet the approved full Google AI Studio prototype that this plan says to preserve.

A prototype ZIP is committed at:
`src/features/dramora-nov-30-2026-11-09-21-pm.zip`

Before changing the frontend or starting the UI portion of Slice 1:
1. Run the manual **Extract prototype ZIP** GitHub Actions workflow with that exact `zip_path`.
2. Inspect the extracted inventory and source tree.
3. Compare its package/build configuration and existing components with the repository.
4. Prepare a recoverable backup of the current frontend.
5. Adopt the prototype while preserving repository-level Supabase, GitHub Actions, environment, and Cloudflare Workers deployment configuration.
6. Run the baseline typecheck/build and resolve integration issues before backend wiring.

The current scaffold already contains Supabase Auth and project/conversation creation code, but the inspected dashboard still describes the chat composer and message streaming as future work. Do not count those capabilities as complete without verifying the corresponding source, database migrations, RLS policies, and tests.

**Current status:** Documentation and product workflows are specified. Prototype adoption/extraction is the immediate prerequisite. Slice 1 implementation is not yet complete and must proceed as one verified vertical slice; do not start Slice 2 or Slice 3 in parallel.


## 17. AI provider, resource-budget and context/RAG implementation

This section supersedes the initial chat limits and the earlier decision to defer pgvector. It does not authorise paid usage.

### Confirmed product decisions
- Normal public registration with email verification; multiple registered users may use AI.
- RLS and server-side checks isolate all user-owned data.
- Cloudflare Workers AI / Gemma 4 26B A4B is the primary creative model.
- Google Gemini 3.8 Flash is integrated as a secondary creative model. Gemini 4 Argon is not free and must not be used.
- GroqCloud GPT-OSS 20B handles background conversation summaries, project-fact extraction, classification and title generation.
- Google Gemini Embedding 2 (768 dimensions) supplies RAG embeddings. It is a separate embedding model/API from Gemini text generation.
- Google Free-tier processing requires explicit user consent and a contextual disclosure because Google may use Free-tier content to improve its products.
- No paid fallback, credits, subscription upgrade or automatic billing.

### Resource governance
- Remove the fixed 10 requests/user/day and 20 requests/global/day limits.
- Use private, editable per-provider resource budgets, optional per-user daily resource budgets, and configurable per-user burst protection.
- Initial Cloudflare budget: 9,000 Neurons/day with a 1,000-Neuron reserve against the published shared 10,000-Neuron Free allocation. Account usage remains authoritative.
- Groq and Gemini budgets must be configured from the actual account dashboards; do not treat public base limits as guaranteed account entitlements.
- Record token counts, Neurons, model, provider, task type, actual/estimated status and result. Reserve estimated usage before inference and reconcile afterward.
- Provider exhaustion pauses the affected route. Only an independently verified, consent-compatible free provider may be selected instead.

### Context and RAG
- Replace fixed 16-message/32,000-character context truncation with a token-budgeted context composer.
- Combine dynamically selected recent messages, versioned rolling conversation summaries, structured approved project memory and project-scoped relevant source retrieval.
- Preserve original messages and source documents; summaries and embeddings are derived indexes.
- Enable pgvector and PostgreSQL full-text search together. Use content-aware chunks, fixed 768-dimensional embeddings, owner/project scoping, RRF fusion, deduplication, relevance thresholds and a small bounded result set.
- Never retrieve every document or all project history by default. No relevant match means no retrieval.
- Background summarisation is threshold-triggered and incremental, not one summarisation request per message.

### Required implementation sequence
1. Apply and test the database migration for pgvector, knowledge chunks, private provider budgets, usage reservations/events and hybrid-search RPC.
2. Implement server-side provider adapters and capability routing for Cloudflare, Gemini and Groq. Keep model IDs and quotas configurable.
3. Implement provider consent capture/disclosure before sending any private content to Gemini Free.
4. Implement token-aware context composition and retrieval with source provenance.
5. Implement incremental summary/fact/title jobs with idempotency and versioning.
6. Connect the workspace to the real backend and verify email confirmation, multi-user RLS isolation, quota reservation/reconciliation, provider errors, quota exhaustion, retrieval relevance and summary preservation.
7. Configure secrets only after code, privacy disclosures and account-specific free quotas have been verified.

### Acceptance criteria
- Multiple verified users can register and use AI without seeing another user's data.
- No arbitrary daily request-count ceiling remains.
- A request is rejected before provider invocation if its configured resource budget cannot safely cover it.
- Actual provider usage is stored where available; estimates are clearly marked.
- Provider account quota exhaustion never causes paid usage.
- Gemini Free is never sent private project content without recorded consent.
- Old messages and approved project decisions remain intact after summarisation.
- RAG results are scoped to the correct user/project, include provenance, and exclude irrelevant/low-confidence chunks.
- A query can use lexical retrieval if embeddings are unavailable.
- All tests, typecheck, lint and production build pass before merge. Production secrets and AI enablement remain a later, explicit setup step.
