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
