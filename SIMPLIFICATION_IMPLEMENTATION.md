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
