# AI Video Studio — Creative Production Workflow

**Status:** Product workflow specification  
**Authority:** Follows `BUILD_NOW.md` and the current architecture decisions in Section 32 of `DRAMORA_TECHNICAL_BLUEPRINT.md`.  
**Scope:** Text-first creative planning and production preparation. Dramora does not generate images or video in the initial release.

## 1. Core principle

AI Video Studio takes a user's video idea and turns it into organised creative and production materials that can be used with external tools. It is not merely a prompt generator and it must not force every kind of video into a fictional screenplay workflow.

## 2. Production formats

Initial format options:
- Cinematic short.
- Documentary.
- Music video.
- Advertisement.
- Social media video.
- Explainer video.
- Promotional video.
- Custom format.

The format guides the recommended workflow and artifact templates. It is not a restriction; users can describe a different production type.

## 3. Six-stage workflow

### Stage 1 — Concept development

Establish the information needed for the project:
- Core idea and objective.
- Intended audience.
- Genre or content type.
- Tone and visual direction.
- Target duration.
- Aspect ratio.
- Intended destination/platform, if known.
- Production constraints.

**Primary artifact:** Creative brief.

Do not require every field to be filled before the user can begin. Ask only questions that materially affect the output.

### Stage 2 — Story and script development

Choose the appropriate writing approach:
- Narrative film: screenplay, story outline, scenes, characters, dialogue.
- Documentary: research plan, narration, interview structure, factual segments, supporting visuals.
- Advertisement/promotional: hook, audience problem, key messages, product/service presentation, call to action.
- Explainer: learning objective, sections, narration, demonstrations, supporting visual instructions.
- Music video: track sections, performance/concept sequences, visual motifs, and transitions.
- Social content: hook, core message, sequence, pacing, and ending.

**Primary artifacts:** Approved script, narration, outline, or segment breakdown.

### Stage 3 — Visual development

Prepare reusable text-based visual references:
- Character descriptions and identity traits.
- Environments and locations.
- Costumes and props.
- Lighting direction.
- Colour palette.
- Visual style and cinematography references.
- Character-sheet and environment-reference instructions.

**Primary artifacts:** Visual reference records and character reference-sheet instructions.

These are text/reference materials in the initial release, not generated images. Preserve stable identity and continuity facts across scenes.

### Stage 4 — Scene and shot planning

Break scenes or segments into shots as appropriate.

A shot record may include:
- Scene/segment association.
- Shot purpose.
- Subject and action.
- Framing.
- Camera movement.
- Environment and lighting.
- Estimated duration.
- Aspect ratio.
- Continuity notes.
- Required reference assets.

**Primary artifact:** Editable scene and shot plan.

The level of detail should match the production. A simple social video should not be forced into a feature-film shot breakdown.

### Stage 5 — Prompt development

Generate prompts for:
- Character reference images.
- Environment/location references.
- Still images.
- Video shots.
- Other external generation tasks requested by the user.

Each prompt is a persistent editable artifact with:
- Stable ID and project/scene association.
- Title.
- IMAGE or VIDEO type.
- Aspect ratio when applicable.
- Complete prompt text.
- Short preview.
- Copy action.

Users can copy an individual prompt, all prompts for a scene, or all project prompts. Copy must copy the complete prompt text, not the preview or chat transcript.

Platform-specific adaptation is optional. Only claim support for a generator capability when its current documentation has been checked; never hard-code one platform into the general workflow.

**Primary artifact:** Copy-ready prompt library.

### Stage 6 — Production preparation

Prepare the handoff materials relevant to the project:
- Scene and shot checklists.
- Production breakdown.
- Character/location/prop references.
- Continuity notes.
- Voiceover and narration scripts.
- Sound and music direction.
- Editing guidance.
- Outstanding production tasks.

**Primary artifact:** Organised production handoff. Full production packs and ZIP export are planned for Slice 3.

## 4. Format-aware behavior

Dramora should adapt rather than apply one template to every project:

| Format | Main planning emphasis |
|---|---|
| Cinematic short | Story, characters, scenes, shots, visual continuity |
| Documentary | Research, factual structure, interviews, narration, supporting visuals |
| Music video | Track sections, performance, visual motifs, sequence and pacing |
| Advertisement | Hook, audience, key messages, product/service visuals, call to action |
| Social media video | Hook, concise message, pacing, aspect ratio, platform constraints |
| Explainer | Learning objective, sections, narration, demonstrations, visual aids |
| Promotional video | Audience, value proposition, proof points, brand direction, call to action |

## 5. Shared project model and studio distinction

AI Video Studio and Film Studio share:
- Dramora conversation.
- Project ownership and context.
- Documents and version history.
- Prompt artifacts and copy behavior.
- User settings and quota handling.

Their primary artifacts differ:

- **Film Studio:** story foundation, selected story structure, screenplay, characters, and story documents.
- **AI Video Studio:** creative brief, script/segments, visual references, scenes, shots, prompts, and production preparation.

Where concepts overlap, link shared records instead of maintaining duplicate, conflicting copies.

## 6. Revision and continuity

Users can request revisions to a brief, script, scene, shot, reference, or prompt. Dramora should target the selected artifact, show proposed changes when meaningful, and preserve the original until the user accepts the revision.

Accepted significant revisions create version checkpoints. Changes to a character's appearance, location, prop, or other continuity-defining fact should identify affected scenes/prompts and ask before making broad changes.

## 7. UX principles

- A user can start with one sentence.
- The system asks only high-value clarifying questions.
- Each stage produces editable artifacts, not chat-only answers.
- Keep the shortest path to a useful copyable prompt.
- Do not force advanced production detail on simple projects.
- Keep external media generation outside Dramora in the initial release.

## 8. Implementation sequence

- **Slice 1:** project/conversation persistence, basic prompt artifacts and copy, documents, and first useful structured output.
- **Slice 2:** scenes, shots, segments, character/entity records, screenplay/scene links where relevant, transcription, and durable multi-step tasks.
- **Slice 3:** production packs, continuity/impact review, ZIP export, lifecycle controls, and hardening.

A feature is complete only when it persists correctly, respects RLS, survives refresh, and passes its relevant tests.
