import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  CalendarClock,
  Clapperboard,
  ExternalLink,
  FileText,
  Film,
  GitBranch,
  History,
  Image as ImageIcon,
  Layers,
  Menu,
  Plus,
  ScrollText,
  SlidersHorizontal,
  Sparkles,
  Trash2,
} from 'lucide-react';
import type {
  ContinuityFinding,
  DocumentFolder,
  EntityRecord,
  PlatformResearchNote,
  ProductionPack,
  Project,
  ProjectDocument,
  ReferenceCard,
  SceneRecord,
  ScreenplayDocument,
  SegmentRecord,
  ShotRecord,
  StoryBeat,
  TimelineEvent,
  VisualIdentityProfile,
  WorkspaceSettings,
  WorkspaceSurface,
} from '../../types';
import { getDerivedSceneCode } from '../../lib/ordering';
import { getAdvancedFeatureFlags } from '../../lib/featureFlags';
import { uid } from '../../lib/utils';
import { Badge } from '../../components/ui/badge';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Select } from '../../components/ui/select';
import { Textarea } from '../../components/ui/textarea';
import { DocumentEditorView } from '../documents/DocumentEditorView';
import { ScreenplayEditorView } from '../screenplay/ScreenplayEditorView';
import { ReferencesView } from '../references/ReferencesView';
import { BibleEntitiesView, TimelineView } from '../entities/BibleEntitiesView';
import { SceneWorkspaceView } from '../scenes/SceneWorkspaceView';
import { RelationshipMapView } from '../relationship-map/RelationshipMapView';
import { ProjectSettingsPanel } from './ProjectSettingsPanel';
import type { DramoraPresentationState } from '../chat/DramoraFloating';

interface ProjectWorkspaceProps {
  project: Project;
  activeSurface: WorkspaceSurface;
  settings: WorkspaceSettings;
  dramoraPresentation: DramoraPresentationState;
  documents: ProjectDocument[];
  folders: DocumentFolder[];
  screenplay: ScreenplayDocument;
  cards: ReferenceCard[];
  profiles: VisualIdentityProfile[];
  packs: ProductionPack[];
  entities: EntityRecord[];
  scenes: SceneRecord[];
  shots: ShotRecord[];
  segments: SegmentRecord[];
  timelineEvents: TimelineEvent[];
  findings: ContinuityFinding[];
  platformResearch: PlatformResearchNote[];
  onSelectSurface: (surface: WorkspaceSurface) => void;
  onOpenMobileSidebar: () => void;
  onOpenVersionHistory: () => void;
  onOpenDramora: () => void;
  onAskDramora: (prompt: string) => void;
  onUpdateProject: (updated: Project) => void;
  onArchiveProject: (projectId: string) => void;
  // Documents
  onCreateDocument: (doc: ProjectDocument) => void;
  onUpdateDocument: (doc: ProjectDocument, checkpointLabel?: string) => void;
  onDuplicateDocument: (doc: ProjectDocument) => void;
  onCreateFolder: (name: string) => void;
  onOpenConversionReport: (text: string) => void;
  // Screenplay
  onUpdateScreenplay: (sp: ScreenplayDocument, checkpointLabel?: string) => void;
  onSyncScenesFromScript: (headings: string[]) => void;
  // References
  onCreateCard: (card: ReferenceCard) => void;
  onUpdateCard: (card: ReferenceCard) => void;
  onCreateProfile: (profile: VisualIdentityProfile) => void;
  onCreatePack: (pack: ProductionPack) => void;
  // Entities & Timeline
  onCreateEntity: (entity: EntityRecord) => void;
  onUpdateEntity: (entity: EntityRecord) => void;
  onCreateTimelineEvent: (event: TimelineEvent) => void;
  // Scenes & Shots & Segments & Findings
  onCreateScene: (scene: SceneRecord) => void;
  onUpdateScene: (scene: SceneRecord) => void;
  onDeleteScene: (sceneId: string) => void;
  onCreateShot: (shot: ShotRecord) => void;
  onUpdateShot: (shot: ShotRecord) => void;
  onDeleteShot: (shotId: string) => void;
  onReorderShots: (reorderedForScene: ShotRecord[]) => void;
  onCreateSegment: (segment: SegmentRecord) => void;
  onUpdateSegment: (segment: SegmentRecord) => void;
  onDeleteSegment: (segmentId: string) => void;
  onReplaceFindings: (findings: ContinuityFinding[]) => void;
  onUpdateFindingStatus: (
    findingId: string,
    status: ContinuityFinding['status']
  ) => void;
  onUpdateSettings: (patch: Partial<WorkspaceSettings>) => void;
}

export const ProjectWorkspace: React.FC<ProjectWorkspaceProps> = ({
  project,
  activeSurface,
  settings,
  dramoraPresentation,
  documents,
  folders,
  screenplay,
  cards,
  profiles,
  packs,
  entities,
  scenes,
  shots,
  segments,
  timelineEvents,
  findings,
  platformResearch,
  onSelectSurface,
  onOpenMobileSidebar,
  onOpenVersionHistory,
  onOpenDramora,
  onAskDramora,
  onUpdateProject,
  onArchiveProject,
  onCreateDocument,
  onUpdateDocument,
  onDuplicateDocument,
  onCreateFolder,
  onOpenConversionReport,
  onUpdateScreenplay,
  onSyncScenesFromScript,
  onCreateCard,
  onUpdateCard,
  onCreateProfile,
  onCreatePack,
  onCreateEntity,
  onUpdateEntity,
  onCreateTimelineEvent,
  onCreateScene,
  onUpdateScene,
  onDeleteScene,
  onCreateShot,
  onUpdateShot,
  onDeleteShot,
  onReorderShots,
  onCreateSegment,
  onUpdateSegment,
  onDeleteSegment,
  onReplaceFindings,
  onUpdateFindingStatus,
  onUpdateSettings,
}) => {
  const [titleDraft, setTitleDraft] = useState(project.title);
  const [advancedToolsEnabled, setAdvancedToolsEnabled] = useState(() =>
    Object.values(getAdvancedFeatureFlags()).some(Boolean)
  );
  const titleInputRef = useRef<HTMLInputElement>(null);

  // Beat composer state for Film Studio Overview
  const [newBeatAct, setNewBeatAct] = useState<StoryBeat['act']>('Act I');
  const [newBeatTitle, setNewBeatTitle] = useState('');
  const [newBeatRange, setNewBeatRange] = useState('p. 1–10');

  useEffect(() => {
    const syncAdvancedTools = () =>
      setAdvancedToolsEnabled(Object.values(getAdvancedFeatureFlags()).some(Boolean));
    window.addEventListener('dramora:advanced-tools-changed', syncAdvancedTools);
    return () => window.removeEventListener('dramora:advanced-tools-changed', syncAdvancedTools);
  }, []);

  useEffect(() => {
    setTitleDraft(project.title);
    if (project.title === 'Untitled project') {
      requestAnimationFrame(() => {
        titleInputRef.current?.focus();
        titleInputRef.current?.select();
      });
    }
  }, [project.id, project.title]);

  const commitTitle = () => {
    const trimmed = titleDraft.trim() || 'Untitled project';
    if (trimmed !== project.title) {
      onUpdateProject({
        ...project,
        title: trimmed,
        updated_at: 'Just now',
      });
    }
    setTitleDraft(trimmed);
  };

  const openFindingsCount = findings.filter((f) => f.status === 'Open').length;

  const surfaceNav: Array<{ id: WorkspaceSurface; label: string }> =
    project.studio === 'ai_video'
      ? [
          { id: 'overview', label: 'Overview' },
          { id: 'scenes', label: 'Scenes' },
          { id: 'references', label: 'Prompts' },
          { id: 'documents', label: 'Documents' },
        ]
      : [
          { id: 'overview', label: 'Overview' },
          { id: 'screenplay', label: 'Screenplay' },
          { id: 'references', label: 'Prompts' },
          { id: 'documents', label: 'Documents' },
        ];
  const advancedSurfaces: Array<{ id: WorkspaceSurface; label: string }> = [
    { id: 'entities', label: 'Bible & Entities' },
    { id: 'timeline', label: 'Timeline' },
    { id: 'relationship_map', label: 'Relationship Map' },
    ...(project.studio === 'ai_video'
      ? [{ id: 'platform_research' as const, label: 'Platform Research' }]
      : [{ id: 'production_prep' as const, label: 'Production Prep' }]),
    { id: 'project_settings', label: 'Project Settings' },
  ];

  return (
    <div className="flex min-h-full flex-col">
      {/* Workspace Header */}
      <header className="sticky top-0 z-20 border-b border-white/[0.06] bg-[#131314]/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1160px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-8">
          <div className="flex min-w-0 flex-1 items-center gap-2.5">
            <button
              type="button"
              onClick={onOpenMobileSidebar}
              aria-label="Open navigation menu"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[#9AA0A6] hover:bg-[#282A2C] hover:text-[#F1F3F4] lg:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>

            <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#202124] px-2.5 py-1 text-[11px] font-medium text-[#C4C7C5]">
              {project.studio === 'ai_video' ? (
                <Film className="h-3.5 w-3.5 text-[#A8C7FA]" />
              ) : (
                <Clapperboard className="h-3.5 w-3.5 text-[#A8C7FA]" />
              )}
              <span>
                {project.studio === 'ai_video'
                  ? 'AI Video Studio'
                  : 'Film Studio'}
              </span>
            </span>

            <input
              ref={titleInputRef}
              value={titleDraft}
              onChange={(e) => setTitleDraft(e.target.value)}
              onBlur={commitTitle}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.currentTarget.blur();
                }
              }}
              aria-label="Project title"
              className="min-w-0 flex-1 bg-transparent font-display text-base font-semibold tracking-tight text-[#F1F3F4] focus:outline-none border-b border-transparent focus:border-[#A8C7FA]/50"
            />
          </div>

          <div className="flex items-center gap-2">
            {project.settings.aspectRatio && (
              <Badge variant="outline">
                {project.settings.aspectRatio === 'Custom'
                  ? project.settings.customAspectRatio || 'Custom'
                  : project.settings.aspectRatio}
              </Badge>
            )}

            <button
              type="button"
              onClick={() => onSelectSurface('project_settings')}
              aria-label="Project settings"
              title="Project settings"
              className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-white/10 bg-[#1B1C1E] text-[#C4C7C5] hover:bg-[#242629] hover:text-[#F1F3F4] transition-colors"
            >
              <SlidersHorizontal className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={onOpenVersionHistory}
              className="inline-flex h-8 items-center gap-1.5 rounded-full border border-white/10 bg-[#1B1C1E] px-3 text-xs text-[#C4C7C5] hover:bg-[#242629] hover:text-[#F1F3F4] transition-colors"
            >
              <History className="h-3.5 w-3.5 text-[#A8C7FA]" />
              <span>History</span>
            </button>

            {dramoraPresentation === 'closed' && (
              <button
                type="button"
                onClick={onOpenDramora}
                data-testid="workspace-open-dramora"
                className="inline-flex h-8 items-center gap-1.5 rounded-full bg-[#A8C7FA] px-3.5 text-xs font-semibold text-[#131314] hover:bg-[#C2D8FC] transition-colors"
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>Open Dramora</span>
              </button>
            )}
          </div>
        </div>

        {/* Compact Horizontal Surface Bar */}
        <div className="mx-auto flex max-w-[1160px] items-center gap-1 overflow-x-auto px-4 pb-2.5 sm:px-8">
          {surfaceNav.map((tab) => {
            const active = activeSurface === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onSelectSurface(tab.id)}
                className={`min-h-11 shrink-0 rounded-full px-4 py-2 text-sm font-medium transition-colors ${
                  active
                    ? 'bg-[#282A2C] text-[#F1F3F4]'
                    : 'text-[#9AA0A6] hover:bg-[#1E1F20] hover:text-[#E3E3E3]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
          {advancedToolsEnabled && <details className="relative shrink-0">
            <summary className="flex min-h-11 cursor-pointer list-none items-center rounded-full px-4 py-2 text-sm text-[#9AA0A6] hover:bg-[#1E1F20]">
              More
            </summary>
            <div className="absolute right-0 top-full z-30 mt-2 min-w-52 rounded-xl border border-white/10 bg-[#1B1C1E] p-2 shadow-xl">
              {advancedSurfaces.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={(event) => {
                    onSelectSurface(item.id);
                    const details = event.currentTarget.closest('details');
                    details?.removeAttribute('open');
                  }}
                  className={`flex min-h-11 w-full items-center rounded-lg px-3 py-2 text-left text-sm ${
                    activeSurface === item.id
                      ? 'bg-[#282A2C] text-[#F1F3F4]'
                      : 'text-[#9AA0A6] hover:bg-[#242629] hover:text-[#E3E3E3]'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </details>}
        </div>
      </header>

      {/* Main Content Area */}
      <main className="mx-auto w-full max-w-[1160px] flex-1 px-4 py-6 sm:px-8 sm:py-8">
        {activeSurface === 'overview' && (
          <div className="space-y-8">
            {/* Project Hero Summary */}
            <section
              className={`rounded-2xl border border-white/10 bg-gradient-to-br ${project.coverTone} p-5 sm:p-6 space-y-4`}
            >
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="space-y-1.5 max-w-2xl">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="accent">{project.stage}</Badge>
                    <Badge variant="outline">{project.visibility}</Badge>
                    {!project.settings.aspectRatio && (
                      <button
                        type="button"
                        onClick={() => onSelectSurface('project_settings')}
                        className="rounded-full border border-white/10 bg-black/25 px-2.5 py-0.5 text-[11px] text-[#A8C7FA] hover:bg-black/40"
                      >
                        Aspect ratio unset · Configure
                      </button>
                    )}
                  </div>
                  <h1 className="font-display text-2xl font-semibold text-[#F1F3F4]">
                    {project.title}
                  </h1>
                  <p className="text-xs sm:text-sm text-[#C4C7C5] leading-relaxed">
                    {project.description}
                  </p>
                </div>

                <Button
                  type="button"
                  size="sm"
                  onClick={() =>
                    onAskDramora(
                      project.studio === 'ai_video'
                        ? `Prepare the next shot prompt and visual reference card for "${project.title}".`
                        : `Review story beats and prepare a production brief for "${project.title}".`
                    )
                  }
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>Ask Dramora</span>
                </Button>
              </div>

              <div className="grid grid-cols-2 gap-3 border-t border-white/[0.08] pt-4 sm:grid-cols-4">
                <button
                  type="button"
                  onClick={() => onSelectSurface('scenes')}
                  className="rounded-xl bg-black/20 px-3 py-2.5 text-left hover:bg-black/35 transition-colors"
                >
                  <p className="text-[11px] text-[#9AA0A6]">Scenes / Shots</p>
                  <p className="mt-0.5 font-display text-lg font-semibold text-[#F1F3F4] tabular-nums">
                    {scenes.length} / {shots.length}
                  </p>
                </button>
                <button
                  type="button"
                  onClick={() => onSelectSurface('references')}
                  className="rounded-xl bg-black/20 px-3 py-2.5 text-left hover:bg-black/35 transition-colors"
                >
                  <p className="text-[11px] text-[#9AA0A6]">Visual Ref Cards</p>
                  <p className="mt-0.5 font-display text-lg font-semibold text-[#F1F3F4] tabular-nums">
                    {cards.filter((c) => c.status !== 'Archived').length}
                  </p>
                </button>
                <button
                  type="button"
                  onClick={() => onSelectSurface('documents')}
                  className="rounded-xl bg-black/20 px-3 py-2.5 text-left hover:bg-black/35 transition-colors"
                >
                  <p className="text-[11px] text-[#9AA0A6]">Documents</p>
                  <p className="mt-0.5 font-display text-lg font-semibold text-[#F1F3F4] tabular-nums">
                    {documents.filter((d) => !d.archived).length}
                  </p>
                </button>
                <button
                  type="button"
                  onClick={() => onSelectSurface('scenes')}
                  className="rounded-xl bg-black/20 px-3 py-2.5 text-left hover:bg-black/35 transition-colors"
                >
                  <p className="text-[11px] text-[#9AA0A6]">Continuity Open</p>
                  <p className="mt-0.5 font-display text-lg font-semibold text-[#F1F3F4] tabular-nums">
                    {openFindingsCount}
                  </p>
                </button>
              </div>
            </section>

            {/* Quick Surface Entry */}
            <section className="space-y-3">
              <h2 className="text-[11px] font-semibold uppercase tracking-wider text-[#80868B]">
                Workspace Surfaces
              </h2>
              <div className="grid gap-2 sm:grid-cols-3">
                {project.studio === 'ai_video' ? (
                  <>
                    <button
                      type="button"
                      onClick={() => onSelectSurface('scenes')}
                      className="flex items-center gap-3 rounded-xl border border-white/[0.08] bg-[#18191B] p-3.5 text-left hover:bg-[#1E2023]"
                    >
                      <Layers className="h-4 w-4 text-[#A8C7FA] shrink-0" />
                      <div>
                        <p className="text-xs font-medium text-[#F1F3F4]">
                          Scenes, Shots & Segments
                        </p>
                        <p className="text-[11px] text-[#80868B]">
                          Clip durations & continuity audit
                        </p>
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => onSelectSurface('references')}
                      className="flex items-center gap-3 rounded-xl border border-white/[0.08] bg-[#18191B] p-3.5 text-left hover:bg-[#1E2023]"
                    >
                      <ImageIcon className="h-4 w-4 text-[#A8C7FA] shrink-0" />
                      <div>
                        <p className="text-xs font-medium text-[#F1F3F4]">
                          Visual Reference Cards & Packs
                        </p>
                        <p className="text-[11px] text-[#80868B]">
                          Image/video schemas & ZIP export
                        </p>
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => onSelectSurface('platform_research')}
                      className="flex items-center gap-3 rounded-xl border border-white/[0.08] bg-[#18191B] p-3.5 text-left hover:bg-[#1E2023]"
                    >
                      <Sparkles className="h-4 w-4 text-[#A8C7FA] shrink-0" />
                      <div>
                        <p className="text-xs font-medium text-[#F1F3F4]">
                          External Platform Research
                        </p>
                        <p className="text-[11px] text-[#80868B]">
                          Verified & general external tool notes
                        </p>
                      </div>
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => onSelectSurface('screenplay')}
                      className="flex items-center gap-3 rounded-xl border border-white/[0.08] bg-[#18191B] p-3.5 text-left hover:bg-[#1E2023]"
                    >
                      <ScrollText className="h-4 w-4 text-[#A8C7FA] shrink-0" />
                      <div>
                        <p className="text-xs font-medium text-[#F1F3F4]">
                          Screenplay Editor
                        </p>
                        <p className="text-[11px] text-[#80868B]">
                          Structured JSON & Fountain import/export
                        </p>
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => onSelectSurface('production_prep')}
                      className="flex items-center gap-3 rounded-xl border border-white/[0.08] bg-[#18191B] p-3.5 text-left hover:bg-[#1E2023]"
                    >
                      <Clapperboard className="h-4 w-4 text-[#A8C7FA] shrink-0" />
                      <div>
                        <p className="text-xs font-medium text-[#F1F3F4]">
                          Production Prep
                        </p>
                        <p className="text-[11px] text-[#80868B]">
                          Breakdown, cast, locations & call sheet
                        </p>
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => onSelectSurface('relationship_map')}
                      className="flex items-center gap-3 rounded-xl border border-white/[0.08] bg-[#18191B] p-3.5 text-left hover:bg-[#1E2023]"
                    >
                      <GitBranch className="h-4 w-4 text-[#A8C7FA] shrink-0" />
                      <div>
                        <p className="text-xs font-medium text-[#F1F3F4]">
                          Relationship Map
                        </p>
                        <p className="text-[11px] text-[#80868B]">
                          Interactive entity & scene dependencies
                        </p>
                      </div>
                    </button>
                  </>
                )}
              </div>
            </section>

            {/* Film Studio Story Architecture (Item 42) or Lightweight Brief for AI Video */}
            <section className="space-y-4 rounded-2xl border border-white/10 bg-[#18191B] p-5">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.06] pb-3">
                <div>
                  <h2 className="font-display text-sm font-semibold text-[#F1F3F4]">
                    {project.studio === 'film'
                      ? 'Story & Narrative Architecture'
                      : 'Production Brief & Creative Notes'}
                  </h2>
                  <p className="text-xs text-[#80868B]">
                    {project.studio === 'film'
                      ? 'Logline, synopsis, themes, plot summary, story beats/acts, and treatment summary.'
                      : 'Optional brief and beats. Keep lightweight projects fast without unnecessary ceremony.'}
                  </p>
                </div>
                {project.studio === 'film' && (
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    onClick={() => onSelectSurface('screenplay')}
                  >
                    <ScrollText className="h-3.5 w-3.5" />
                    <span>Open Screenplay</span>
                  </Button>
                )}
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <label className="space-y-1.5 text-xs md:col-span-2">
                  <span className="text-[#9AA0A6]">Logline</span>
                  <Input
                    value={project.logline}
                    onChange={(e) =>
                      onUpdateProject({
                        ...project,
                        logline: e.target.value,
                        updated_at: 'Just now',
                      })
                    }
                    placeholder="Concise one-sentence hook..."
                  />
                </label>

                <label className="space-y-1.5 text-xs">
                  <span className="text-[#9AA0A6]">Synopsis</span>
                  <Textarea
                    rows={3}
                    value={project.synopsis}
                    onChange={(e) =>
                      onUpdateProject({
                        ...project,
                        synopsis: e.target.value,
                        updated_at: 'Just now',
                      })
                    }
                  />
                </label>

                <label className="space-y-1.5 text-xs">
                  <span className="text-[#9AA0A6]">Treatment Summary</span>
                  <Textarea
                    rows={3}
                    value={project.treatmentSummary}
                    onChange={(e) =>
                      onUpdateProject({
                        ...project,
                        treatmentSummary: e.target.value,
                        updated_at: 'Just now',
                      })
                    }
                  />
                </label>

                <label className="space-y-1.5 text-xs">
                  <span className="text-[#9AA0A6]">Plot Summary</span>
                  <Input
                    value={project.plotSummary}
                    onChange={(e) =>
                      onUpdateProject({
                        ...project,
                        plotSummary: e.target.value,
                        updated_at: 'Just now',
                      })
                    }
                  />
                </label>

                <label className="space-y-1.5 text-xs">
                  <span className="text-[#9AA0A6]">Themes (comma-separated)</span>
                  <Input
                    value={project.themes.join(', ')}
                    onChange={(e) =>
                      onUpdateProject({
                        ...project,
                        themes: e.target.value
                          .split(',')
                          .map((t) => t.trim())
                          .filter(Boolean),
                        updated_at: 'Just now',
                      })
                    }
                  />
                </label>
              </div>

              {(project.studio === 'film' || project.storyBeats.length > 0) && (
                <div className="space-y-3 border-t border-white/[0.06] pt-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-[#F1F3F4]">
                      Story Beats & Acts ({project.storyBeats.length})
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <Select
                      value={newBeatAct}
                      onChange={(e) =>
                        setNewBeatAct(e.target.value as StoryBeat['act'])
                      }
                      aria-label="New beat act"
                      className="w-28"
                    >
                      <option value="Act I">Act I</option>
                      <option value="Act II">Act II</option>
                      <option value="Act III">Act III</option>
                    </Select>
                    <Input
                      value={newBeatTitle}
                      onChange={(e) => setNewBeatTitle(e.target.value)}
                      placeholder="Add story beat title..."
                      aria-label="New story beat title"
                      className="flex-1 min-w-[180px]"
                    />
                    <Input
                      value={newBeatRange}
                      onChange={(e) => setNewBeatRange(e.target.value)}
                      placeholder="Pages / runtime"
                      aria-label="Beat page range"
                      className="w-28"
                    />
                    <Button
                      type="button"
                      size="sm"
                      variant="secondary"
                      onClick={() => {
                        if (!newBeatTitle.trim()) return;
                        const nextBeat: StoryBeat = {
                          id: uid('beat'),
                          act: newBeatAct,
                          title: newBeatTitle.trim(),
                          pageRange: newBeatRange.trim() || 'TBD',
                          description: 'Beat outline pending expansion.',
                          status: 'Outline',
                        };
                        onUpdateProject({
                          ...project,
                          storyBeats: [...project.storyBeats, nextBeat],
                          updated_at: 'Just now',
                        });
                        setNewBeatTitle('');
                      }}
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>Add Beat</span>
                    </Button>
                  </div>

                  <div className="divide-y divide-white/[0.06]">
                    {project.storyBeats.map((beat) => (
                      <div
                        key={beat.id}
                        className="py-2.5 flex items-start justify-between gap-3"
                      >
                        <div className="space-y-0.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <Badge variant="accent">{beat.act}</Badge>
                            <span className="text-xs font-medium text-[#F1F3F4]">
                              {beat.title}
                            </span>
                            <span className="text-[11px] text-[#80868B] tabular-nums">
                              {beat.pageRange}
                            </span>
                            <Badge variant="outline">{beat.status}</Badge>
                          </div>
                          <p className="text-xs text-[#9AA0A6]">
                            {beat.description}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateProject({
                              ...project,
                              storyBeats: project.storyBeats.filter(
                                (b) => b.id !== beat.id
                              ),
                            })
                          }
                          aria-label={`Remove beat ${beat.title}`}
                          className="rounded-lg p-1 text-[#80868B] hover:text-red-300"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </section>
          </div>
        )}

        {activeSurface === 'documents' && (
          <DocumentEditorView
            projectId={project.id}
            documents={documents}
            folders={folders}
            entities={entities}
            simulateOffline={settings.simulateOffline}
            onCreateDocument={onCreateDocument}
            onUpdateDocument={onUpdateDocument}
            onDuplicateDocument={onDuplicateDocument}
            onCreateFolder={onCreateFolder}
            onOpenConversionReport={onOpenConversionReport}
          />
        )}

        {activeSurface === 'screenplay' && (
          <ScreenplayEditorView
            projectTitle={project.title}
            screenplay={screenplay}
            scenes={scenes}
            entities={entities}
            settings={settings}
            onUpdateScreenplay={onUpdateScreenplay}
            onSyncScenesFromScript={onSyncScenesFromScript}
          />
        )}

        {activeSurface === 'references' && (
          <ReferencesView
            projectId={project.id}
            projectTitle={project.title}
            defaultAspectRatio={project.settings.aspectRatio}
            cards={cards}
            entities={entities}
            scenes={scenes}
            shots={shots}
            profiles={profiles}
            packs={packs}
            onCreateCard={onCreateCard}
            onUpdateCard={onUpdateCard}
            onCreateProfile={onCreateProfile}
            onCreatePack={onCreatePack}
            onAskDramora={onAskDramora}
          />
        )}

        {activeSurface === 'entities' && (
          <BibleEntitiesView
            project={project}
            entities={entities}
            cards={cards}
            scenes={scenes}
            shots={shots}
            packs={packs}
            onUpdateProject={onUpdateProject}
            onCreateEntity={onCreateEntity}
            onUpdateEntity={onUpdateEntity}
            onAskDramora={onAskDramora}
          />
        )}

        {activeSurface === 'timeline' && (
          <TimelineView
            projectId={project.id}
            events={timelineEvents}
            entities={entities}
            onCreateEvent={onCreateTimelineEvent}
          />
        )}

        {activeSurface === 'scenes' && (
          <SceneWorkspaceView
            projectId={project.id}
            projectAspectRatio={project.settings.aspectRatio}
            scenes={scenes}
            shots={shots}
            segments={segments}
            entities={entities}
            cards={cards}
            documents={documents}
            findings={findings}
            onCreateScene={onCreateScene}
            onUpdateScene={onUpdateScene}
            onDeleteScene={onDeleteScene}
            onCreateShot={onCreateShot}
            onUpdateShot={onUpdateShot}
            onDeleteShot={onDeleteShot}
            onReorderShots={onReorderShots}
            onCreateSegment={onCreateSegment}
            onUpdateSegment={onUpdateSegment}
            onDeleteSegment={onDeleteSegment}
            onReplaceFindings={onReplaceFindings}
            onUpdateFindingStatus={onUpdateFindingStatus}
            onAskDramora={onAskDramora}
          />
        )}

        {activeSurface === 'relationship_map' && (
          <RelationshipMapView
            entities={entities}
            scenes={scenes}
            shots={shots}
            cards={cards}
            documents={documents}
            onNavigateSurface={(surface) => onSelectSurface(surface)}
          />
        )}

        {activeSurface === 'platform_research' && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.06] pb-4">
              <div>
                <h2 className="font-display text-base font-semibold text-[#F1F3F4]">
                  External Platform Research
                </h2>
                <p className="text-xs text-[#80868B]">
                  Compare capabilities, clip lengths, and syntax notes before
                  exporting prompts to external generators.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <label className="flex items-center gap-2 text-xs text-[#9AA0A6]">
                  <span>Target platform:</span>
                  <Select
                    value={settings.defaultTargetPlatform}
                    onChange={(e) =>
                      onUpdateSettings({
                        defaultTargetPlatform: e.target
                          .value as WorkspaceSettings['defaultTargetPlatform'],
                      })
                    }
                    aria-label="Target platform"
                    className="w-40"
                  >
                    <option value="Not verified">Not verified</option>
                    <option value="Runway Gen-4">Runway Gen-4</option>
                    <option value="Veo 3">Veo 3</option>
                    <option value="Kling 2.1">Kling 2.1</option>
                    <option value="Sora">Sora</option>
                  </Select>
                </label>

                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  onClick={() =>
                    onAskDramora(
                      `Compare external video platform syntax for "${project.title}" (current target: ${settings.defaultTargetPlatform}).`
                    )
                  }
                >
                  <Sparkles className="h-3.5 w-3.5 text-[#A8C7FA]" />
                  <span>Ask Dramora to Compare</span>
                </Button>
              </div>
            </div>

            <div className="flex items-start gap-2.5 rounded-2xl border border-[#A8C7FA]/25 bg-[#1B222E] px-4 py-3 text-xs text-[#E3E3E3]">
              <ExternalLink className="mt-0.5 h-4 w-4 shrink-0 text-[#A8C7FA]" />
              <span>
                <strong>Generation happens on external platforms.</strong> Dramora
                prepares prompts, continuity notes, and reference instructions—never
                renders or hosts generated video/image files.
              </span>
            </div>

            <div className="divide-y divide-white/[0.06] border-t border-white/[0.06]">
              {platformResearch.map((note) => (
                <article key={note.id} className="py-5 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-display text-sm font-semibold text-[#F1F3F4]">
                        {note.platformName}
                      </h3>
                      <Badge variant="outline">{note.version}</Badge>
                      <Badge
                        variant={
                          note.verificationStatus === 'Verified'
                            ? 'success'
                            : 'warning'
                        }
                      >
                        {note.verificationStatus}
                      </Badge>
                    </div>
                    <span className="text-[11px] text-[#80868B] tabular-nums">
                      Checked {note.dateChecked} · Source: {note.source}
                    </span>
                  </div>

                  <div className="grid gap-3 text-xs sm:grid-cols-3">
                    <div>
                      <p className="text-[11px] text-[#80868B]">Best For</p>
                      <p className="mt-0.5 text-[#E3E3E3]">{note.bestFor}</p>
                    </div>
                    <div>
                      <p className="text-[11px] text-[#80868B]">
                        Max Clip & Motion Control
                      </p>
                      <p className="mt-0.5 text-[#E3E3E3]">
                        {note.maxClipLength} · {note.motionControl}
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] text-[#80868B]">Prompt Syntax Notes</p>
                      <p className="mt-0.5 text-[#C4C7C5]">
                        {note.promptSyntaxNotes}
                      </p>
                    </div>
                  </div>

                  <p className="text-[11px] text-amber-200/90">
                    Caveat: {note.caveats}
                  </p>
                </article>
              ))}
            </div>
          </div>
        )}

        {activeSurface === 'production_prep' && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.06] pb-4">
              <div>
                <h2 className="font-display text-base font-semibold text-[#F1F3F4]">
                  Film Production Prep
                </h2>
                <p className="text-xs text-[#80868B]">
                  Breakdown, cast, locations, props, wardrobe, shooting schedule, and
                  call sheet summary.
                </p>
              </div>
              <Button
                type="button"
                size="sm"
                variant="secondary"
                onClick={() =>
                  onAskDramora(
                    `Review shooting order and location grouping for "${project.title}" Production Prep.`
                  )
                }
              >
                <Sparkles className="h-3.5 w-3.5 text-[#A8C7FA]" />
                <span>Ask Dramora for Schedule Suggestions</span>
              </Button>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <label className="space-y-1.5 text-xs">
                <span className="text-[#9AA0A6]">Breakdown Notes</span>
                <Textarea
                  rows={3}
                  value={project.productionPrep.breakdownNotes}
                  onChange={(e) =>
                    onUpdateProject({
                      ...project,
                      productionPrep: {
                        ...project.productionPrep,
                        breakdownNotes: e.target.value,
                      },
                    })
                  }
                />
              </label>
              <label className="space-y-1.5 text-xs">
                <span className="text-[#9AA0A6]">Call Sheet Summary</span>
                <Textarea
                  rows={3}
                  value={project.productionPrep.callSheetSummary}
                  onChange={(e) =>
                    onUpdateProject({
                      ...project,
                      productionPrep: {
                        ...project.productionPrep,
                        callSheetSummary: e.target.value,
                      },
                    })
                  }
                />
              </label>

              <label className="space-y-1.5 text-xs">
                <span className="text-[#9AA0A6]">Cast (comma-separated)</span>
                <Input
                  value={project.productionPrep.castList.join(', ')}
                  onChange={(e) =>
                    onUpdateProject({
                      ...project,
                      productionPrep: {
                        ...project.productionPrep,
                        castList: e.target.value
                          .split(',')
                          .map((s) => s.trim())
                          .filter(Boolean),
                      },
                    })
                  }
                />
              </label>

              <label className="space-y-1.5 text-xs">
                <span className="text-[#9AA0A6]">Locations (comma-separated)</span>
                <Input
                  value={project.productionPrep.locationsList.join(', ')}
                  onChange={(e) =>
                    onUpdateProject({
                      ...project,
                      productionPrep: {
                        ...project.productionPrep,
                        locationsList: e.target.value
                          .split(',')
                          .map((s) => s.trim())
                          .filter(Boolean),
                      },
                    })
                  }
                />
              </label>

              <label className="space-y-1.5 text-xs">
                <span className="text-[#9AA0A6]">Props (comma-separated)</span>
                <Input
                  value={project.productionPrep.propsList.join(', ')}
                  onChange={(e) =>
                    onUpdateProject({
                      ...project,
                      productionPrep: {
                        ...project.productionPrep,
                        propsList: e.target.value
                          .split(',')
                          .map((s) => s.trim())
                          .filter(Boolean),
                      },
                    })
                  }
                />
              </label>

              <label className="space-y-1.5 text-xs">
                <span className="text-[#9AA0A6]">Wardrobe Notes</span>
                <Input
                  value={project.productionPrep.wardrobeNotes}
                  onChange={(e) =>
                    onUpdateProject({
                      ...project,
                      productionPrep: {
                        ...project.productionPrep,
                        wardrobeNotes: e.target.value,
                      },
                    })
                  }
                />
              </label>

              <label className="space-y-1.5 text-xs">
                <span className="text-[#9AA0A6]">Shooting Schedule Suggestions</span>
                <Textarea
                  rows={2}
                  value={project.productionPrep.shootingScheduleNotes}
                  onChange={(e) =>
                    onUpdateProject({
                      ...project,
                      productionPrep: {
                        ...project.productionPrep,
                        shootingScheduleNotes: e.target.value,
                      },
                    })
                  }
                />
              </label>

              <label className="space-y-1.5 text-xs">
                <span className="text-[#9AA0A6]">Production Notes</span>
                <Textarea
                  rows={2}
                  value={project.productionPrep.productionNotes}
                  onChange={(e) =>
                    onUpdateProject({
                      ...project,
                      productionPrep: {
                        ...project.productionPrep,
                        productionNotes: e.target.value,
                      },
                    })
                  }
                />
              </label>
            </div>

            {/* Shooting Order vs Story Order */}
            <div className="rounded-2xl border border-white/10 bg-[#18191B] p-4 space-y-3">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[#80868B]">
                Shooting Order vs Story Order
              </h3>
              <div className="divide-y divide-white/[0.06]">
                {[...scenes]
                  .sort((a, b) => a.shootingOrder - b.shootingOrder)
                  .map((sc) => {
                    const origIdx = scenes.findIndex((s) => s.id === sc.id);
                    return (
                      <div
                        key={sc.id}
                        className="py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs"
                      >
                        <div className="flex items-center gap-2">
                          <Badge variant="accent">Shoot #{sc.shootingOrder}</Badge>
                          <span className="font-mono text-[11px] text-[#9AA0A6]">
                            {getDerivedSceneCode(origIdx)}
                          </span>
                          <span className="font-medium text-[#F1F3F4]">
                            {sc.title}
                          </span>
                        </div>
                        <span className="text-[#80868B]">
                          {sc.location} · Story #{sc.storyOrder}
                        </span>
                      </div>
                    );
                  })}
              </div>
            </div>
          </div>
        )}

        {activeSurface === 'project_settings' && (
          <ProjectSettingsPanel
            project={project}
            onUpdateProject={onUpdateProject}
            onArchiveProject={onArchiveProject}
          />
        )}
      </main>
    </div>
  );
};
