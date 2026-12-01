# Film Studio — Story and Screenplay Workflow

**Status:** Product workflow specification  
**Authority:** Follows `BUILD_NOW.md` and the current architecture decisions in Section 32 of `DRAMORA_TECHNICAL_BLUEPRINT.md`.  
**Scope:** Film and television writing in the initial screenplay implementation. Stage-play support is deliberately separate and deferred.

## 1. Core principle

Film Studio guides a writer from an idea to a structured, editable, revised and approved screenplay. It must not force every story into one structure or require the writer to complete a long setup form.

The screenplay is a persistent project artifact independent of chat history. Dramora conversations operate on the screenplay; they are not the canonical screenplay itself.

## 2. Project format

At project creation, infer or ask for the production format with a concise choice:

- Feature film.
- Short film.
- Television series.
- Television episode.
- Custom format.

Stage play is not treated as a screenplay format. It has distinct stage directions, entrances/exits, acts/scenes, and production conventions. Keep future support possible in the data model, but defer its editor and formatting rules until film/television screenplay support is stable.

The format can be changed later through a controlled action that explains any effects on document templates and structure.

## 3. Story development

Dramora develops only the story information needed for the user's project:

- Premise and concept.
- Logline and synopsis.
- Genre, tone, intended audience, and format.
- Setting and story world.
- Main characters and relationships.
- Central conflict, stakes, and themes.
- Character arcs.

Dramora asks concise clarifying questions when an answer changes the creative direction. Otherwise, it may state reasonable assumptions and let the writer correct them. Accepted story facts are saved as structured project context, not buried solely in messages.

## 4. Structure planning

### Supported structural approaches

- **Three-act:** setup, confrontation, resolution.
- **Five-act:** exposition, rising action, climax, falling action, denouement.
- **Hero's Journey:** character transformation through departure, trials, ordeal, and return.
- **Save the Cat beat sheet:** a beat-oriented planning method commonly represented with fifteen beats.
- **Nonlinear / multi-timeline:** chronology is rearranged or multiple timelines/perspectives interweave.
- **In medias res:** the story begins within an ongoing event and reveals context later.
- **Episodic:** story is organised into episodes or relatively self-contained narrative units.

These methods are not all mutually exclusive. A writer may combine a three-act macro structure with a nonlinear timeline, for example. Dramora must distinguish a structural model from a production format.

### Recommendation flow

1. Understand the premise, format, genre, tone, and creative intent.
2. Recommend one approach or a compatible combination.
3. Explain the recommendation briefly.
4. Allow the writer to accept, modify, combine, or choose another approach.
5. Create an editable outline.
6. Link beats/sequences to scenes as the screenplay develops.

Do not treat a structure as a formula or quality guarantee. A story may deliberately depart from conventional structure.

### Outline contents

As relevant to the selected approach:
- Acts or major parts.
- Sequences.
- Turning points and major beats.
- Character arcs.
- Central conflict and stakes.
- Scene-by-scene outline.
- Timeline order versus presentation order for nonlinear stories.

Changing the structure later must produce an impact-aware proposal. It must not silently delete or rewrite approved scenes.

## 5. Drafting

The screenplay editor is a dedicated writing surface with screenplay-aware elements:

- Scene heading / slugline.
- Action.
- Character cue.
- Dialogue.
- Parenthetical.
- Transition, used selectively.

A screenplay is not an ordinary essay or a chat transcript. Draft in manageable scenes or sequences and persist completed work progressively. Use stable screenplay and scene IDs so edits do not invalidate references.

Fountain import/export is planned for Slice 2. The editor should be designed so screenplay content can be represented structurally and exported in a predictable format.

## 6. Revision workflow

Support these revision scopes:

1. Line.
2. Dialogue block.
3. Scene.
4. Character.
5. Sequence.
6. Structure.
7. Whole-screenplay review.

### Controlled revision steps

1. The writer selects text, a scene, or a larger scope.
2. Dramora receives the selected content and only the relevant surrounding context, character facts, and story facts.
3. Dramora prepares a proposed revision.
4. The UI shows a preview or diff and a concise explanation of the intended change.
5. The writer chooses **Accept**, **Reject**, or **Try Again**.
6. Only accepted changes are applied.
7. Significant accepted changes create a named or automatic version checkpoint.

For broad changes, Dramora identifies affected scenes and documents before applying them. It asks for approval if the requested change would alter other approved material.

Never regenerate the whole screenplay for a local edit. Never silently overwrite approved writing.

## 7. Review and finalization

A screenplay review reports, but does not silently fix:

- Missing or incomplete scenes.
- Character voice and motivation inconsistencies.
- Unresolved plotlines and setups/payoffs.
- Timeline and continuity issues.
- Scene-heading and format inconsistencies.
- Dialogue/action clarity and repetition.
- Character introductions and story progression.
- Ending and payoff completeness.

The writer chooses which suggested fixes to apply. A final draft is a named milestone. Subsequent edits create a later revision; they do not erase the prior final draft.

## 8. Persistence requirements

The canonical screenplay record should have:
- Stable document ID and project ID.
- Production format.
- Structured content.
- Stable scene IDs and ordering.
- Links to outline beats and character/project facts where available.
- Version snapshots and revision metadata.
- Draft/review/final status.

Messages store discussion and instructions. The screenplay document stores the canonical writing.

## 9. UX principles

- The writer can start with a rough idea and discover the process gradually.
- Do not force a structure or lengthy questionnaire at project creation.
- Keep the screenplay visible and editable outside the chat panel.
- Let Dramora work on selected material rather than taking over the whole document.
- Make proposed changes reversible and approval explicit.
- Preserve previous drafts and accepted work.

## 10. Implementation sequence

- **Slice 1:** persistent documents, editor foundation, autosave, version history, restore-as-new-version, and core Dramora interaction.
- **Slice 2:** screenplay-specific structured data, scenes, character links, Fountain import/export, revision/approval flows, and durable multi-step tasks.
- **Slice 3:** advanced continuity/impact review, production packs, and additional hardening.

A screenplay UI without persistence, RLS, revision safety, and real tests is not complete.
