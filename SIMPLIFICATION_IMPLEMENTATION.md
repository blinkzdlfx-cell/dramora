# Dramora prototype simplification implementation

**Branch:** `feat/prototype-simplification`  
**Prototype source of truth:** `prototype-source/current/`  
**Status:** In progress — first simplification pass applied to the extracted prototype source. The live app entry point is not yet switched to the prototype.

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
4. **Prompt cards:** not yet implemented. Existing reference-card and artifact-link systems remain available and must be adapted into compact prompt cards with full-text copy and Open in Prompts actions.
5. **Readability and touch:** composer body text and key panel controls were increased to 14px/44px targets in the changed panel areas. A full mobile audit remains.
6. **Advanced tools:** a central feature-flag module was added. Advanced tools are disabled by default and a Settings toggle enables the group. The existing advanced components/routes are preserved.

## Important remaining integration work

- Integrate the extracted prototype UI into the production app without replacing Supabase Auth or project services with mock services.
- Reconcile prototype dependencies and lockfile with the root app dependency set.
- Replace mock project, conversation, message, document, screenplay, and prompt persistence with Supabase-backed services.
- Replace the simulated chat runtime with the approved Supabase Edge Function/provider orchestration.
- Add persistent prompt-card entities or an appropriate existing-card adapter, Copy, Copied state, Open in Prompts, and Copy all.
- Move autonomy selection entirely into Settings; preserve Guided/Balanced/Autonomous behavior and default Balanced.
- Ensure the new-project flow focuses the composer and shows exactly the three specified starter actions.
- Complete feature-flag gating for each advanced area, including packs and continuity.
- Add story-structure selection and structure-aware beat/sequence models beyond the current three-act UI controls.
- Complete accessibility/mobile checks, lint, tests, and production build against the integrated application.

## Validation

The existing repository CI foundation workflow passed before this branch's changes. The current root application does not yet expose dedicated lint/test scripts; its CI runs typecheck and build. The extracted prototype has separate lint and test scripts but depends on packages not yet reconciled with the root app.

No post-change validation is claimed until the branch checks complete.
