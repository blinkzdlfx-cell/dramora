import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Check,
  Clapperboard,
  Copy,
  FileText,
  Film,
  Image as ImageIcon,
  Plus,
  RefreshCw,
  SearchCheck,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import type {
  AspectRatioPreset,
  ContinuityFinding,
  EntityRecord,
  ProjectDocument,
  ReferenceCard,
  SceneRecord,
  SegmentRecord,
  ShotRecord,
} from '../../types';
import {
  getDerivedSceneCode,
  getDerivedSegmentCode,
  getDerivedShotCode,
  moveItemStep,
} from '../../lib/ordering';
import { uid } from '../../lib/utils';
import { Badge } from '../../components/ui/badge';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Select } from '../../components/ui/select';
import { Textarea } from '../../components/ui/textarea';

interface SceneWorkspaceViewProps {
  projectId: string;
  projectAspectRatio?: AspectRatioPreset;
  scenes: SceneRecord[];
  shots: ShotRecord[];
  segments: SegmentRecord[];
  entities: EntityRecord[];
  cards: ReferenceCard[];
  documents: ProjectDocument[];
  findings: ContinuityFinding[];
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
  onAskDramora: (prompt: string) => void;
}

export const SceneWorkspaceView: React.FC<SceneWorkspaceViewProps> = ({
  projectId,
  projectAspectRatio,
  scenes,
  shots,
  segments,
  entities,
  cards,
  documents,
  findings,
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
  onAskDramora,
}) => {
  const [selectedSceneId, setSelectedSceneId] = useState<string>(
    scenes[0]?.id ?? ''
  );
  const [subTab, setSubTab] = useState<
    'overview' | 'shots' | 'segments' | 'links' | 'continuity'
  >('shots');
  const [newSceneTitle, setNewSceneTitle] = useState('');
  const [newShotFraming, setNewShotFraming] = useState('Medium Close-Up');
  const [newShotDuration, setNewShotDuration] = useState('5');
  const [newSegmentTitle, setNewSegmentTitle] = useState('');
  const [newSegmentDuration, setNewSegmentDuration] = useState('5');
  const [lastAuditNote, setLastAuditNote] = useState<string | null>(null);

  const activeSceneIndex = Math.max(
    0,
    scenes.findIndex((s) => s.id === selectedSceneId)
  );
  const activeScene = scenes[activeSceneIndex] ?? scenes[0] ?? null;

  const sceneShots = useMemo(
    () => (activeScene ? shots.filter((sh) => sh.scene_id === activeScene.id) : []),
    [shots, activeScene]
  );

  const sceneSegments = useMemo(
    () =>
      activeScene
        ? segments.filter((seg) => seg.scene_id === activeScene.id)
        : [],
    [segments, activeScene]
  );
  const scenePromptCards = useMemo(
    () => activeScene
      ? cards.filter((card) => card.scene_id === activeScene.id || activeScene.reference_card_ids.includes(card.id))
      : [],
    [cards, activeScene]
  );
  const handleCopyScenePrompts = async () => {
    const content = scenePromptCards.map((card) =>
      `## ${card.title} [${card.mediaKind} · ${card.aspectRatio}]\n\n${card.generalPrompt}${card.negativePrompt ? `\n\nNegative prompt: ${card.negativePrompt}` : ''}`
    ).join('\n\n---\n\n');
    if (!content) return;
    try {
      await navigator.clipboard.writeText(content);
      setLastAuditNote('Scene prompts copied to clipboard.');
    } catch {
      setLastAuditNote('Clipboard access is unavailable in this browser.');
    }
  };

  const sceneFindings = useMemo(
    () =>
      findings.filter(
        (f) => !f.scene_id || (activeScene && f.scene_id === activeScene.id)
      ),
    [findings, activeScene]
  );

  const totalShotDuration = sceneShots.reduce((acc, s) => acc + s.durationSec, 0);
  const totalSegmentDuration = sceneSegments.reduce(
    (acc, s) => acc + s.durationSec,
    0
  );

  const handleAddScene = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSceneTitle.trim()) return;
    const nextOrder = scenes.length + 1;
    const created: SceneRecord = {
      id: uid('scene'),
      project_id: projectId,
      title: newSceneTitle.trim(),
      slugline: `INT. ${newSceneTitle.trim().toUpperCase()} - NIGHT`,
      location: newSceneTitle.trim(),
      timeOfDay: 'Night',
      mood: 'Controlled tension',
      summary: 'Scene overview pending breakdown.',
      beatGoal: 'Advance character objective cleanly.',
      durationSec: 20,
      estimatedPages: '1 2/8',
      status: 'Draft',
      entity_ids: [],
      reference_card_ids: [],
      linked_document_ids: [],
      storyOrder: nextOrder,
      shootingOrder: nextOrder,
      continuityNotes: '',
      provenance: 'User',
    };
    onCreateScene(created);
    setSelectedSceneId(created.id);
    setNewSceneTitle('');
  };

  const handleAddShot = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeScene) return;
    const dur = Math.max(1, Number(newShotDuration) || 5);
    const created: ShotRecord = {
      id: uid('shot'),
      project_id: projectId,
      scene_id: activeScene.id,
      framing: newShotFraming.trim() || 'Medium Shot',
      movement: 'Locked tripod / subtle push',
      lens: '35mm',
      durationSec: dur,
      targetTool: 'Runway Gen-4',
      notes: 'Preserve lighting temperature and wardrobe continuity.',
      reference_card_ids: activeScene.reference_card_ids.slice(0, 1),
      provenance: 'User',
    };
    onCreateShot(created);
  };

  const handleDuplicateShot = (shot: ShotRecord) => {
    onCreateShot({
      ...shot,
      id: uid('shot'),
      notes: `${shot.notes} (variant)`,
      provenance: 'User',
    });
  };

  const handleMoveShot = (shotId: string, dir: -1 | 1) => {
    const reordered = moveItemStep(sceneShots, shotId, dir);
    onReorderShots(reordered);
  };

  const handleAddSegment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeScene || !newSegmentTitle.trim()) return;
    const dur = Math.max(1, Number(newSegmentDuration) || 5);
    onCreateSegment({
      id: uid('seg'),
      project_id: projectId,
      scene_id: activeScene.id,
      shot_id: sceneShots[0]?.id,
      title: newSegmentTitle.trim(),
      targetDurationSec: 8,
      durationSec: dur,
      handoffNote: 'Match subject pose and eyeline at clip boundary.',
      promptSummary: 'External clip prompt segment ready for assembly.',
    });
    setNewSegmentTitle('');
  };

  const runContinuityAnalysis = () => {
    const computed: ContinuityFinding[] = [];

    for (const sc of scenes) {
      const scShots = shots.filter((sh) => sh.scene_id === sc.id);
      const scSegs = segments.filter((sg) => sg.scene_id === sc.id);

      // Check linked canon entities without approved reference cards
      for (const eid of sc.entity_ids) {
        const ent = entities.find((e) => e.id === eid);
        const matchingCards = cards.filter(
          (c) => c.entity_id === eid && c.status !== 'Archived'
        );
        if (ent && matchingCards.length === 0) {
          computed.push({
            id: `cf-missing-card-${sc.id}-${eid}`,
            project_id: projectId,
            scene_id: sc.id,
            severity: 'Warning',
            summary: `${ent.name} appears in "${sc.title}" without a visual reference card.`,
            evidence: `Scene "${sc.title}" lists entity "${ent.name}" (${ent.canonStatus}), but 0 active Reference Cards reference it.`,
            affectedIds: [sc.id, eid],
            status: 'Open',
          });
        }
      }

      // Check aspect ratio alignment on scene cards
      if (projectAspectRatio && projectAspectRatio !== 'Custom') {
        const linkedCards = cards.filter(
          (c) => c.scene_id === sc.id || sc.reference_card_ids.includes(c.id)
        );
        for (const c of linkedCards) {
          if (c.aspectRatio !== projectAspectRatio) {
            computed.push({
              id: `cf-aspect-${sc.id}-${c.id}`,
              project_id: projectId,
              scene_id: sc.id,
              severity: 'Conflict',
              summary: `Reference card "${c.title}" (${c.aspectRatio}) differs from project framing (${projectAspectRatio}).`,
              evidence: `External generation outputs may crop differently between ${c.aspectRatio} and ${projectAspectRatio}.`,
              affectedIds: [sc.id, c.id],
              status: 'Open',
            });
          }
        }
      }

      // Check segment vs shot total duration drift
      if (scShots.length > 0 && scSegs.length > 0) {
        const shSum = scShots.reduce((a, b) => a + b.durationSec, 0);
        const sgSum = scSegs.reduce((a, b) => a + b.durationSec, 0);
        if (Math.abs(shSum - sgSum) >= 4) {
          computed.push({
            id: `cf-dur-${sc.id}`,
            project_id: projectId,
            scene_id: sc.id,
            severity: 'Note',
            summary: `Shot plan (${shSum}s) differs from generation segments (${sgSum}s) in "${sc.title}".`,
            evidence: `Shot breakdown totals ${shSum}s across ${scShots.length} shots vs ${sgSum}s across ${scSegs.length} clip segments.`,
            affectedIds: [sc.id],
            status: 'Open',
          });
        }
      }

      if (scShots.length === 0) {
        computed.push({
          id: `cf-noshots-${sc.id}`,
          project_id: projectId,
          scene_id: sc.id,
          severity: 'Note',
          summary: `Scene "${sc.title}" has no shot breakdown yet.`,
          evidence: `Add at least one shot or generate proposals via Dramora.`,
          affectedIds: [sc.id],
          status: 'Open',
        });
      }
    }

    // Preserve previous resolved/dismissed states for matching finding IDs
    const existingById = new Map(findings.map((f) => [f.id, f]));
    const merged = computed.map((item) => {
      const prev = existingById.get(item.id);
      return prev ? { ...item, status: prev.status } : item;
    });

    onReplaceFindings(merged);
    setSubTab('continuity');
    setLastAuditNote(
      `Checked ${scenes.length} scene${scenes.length === 1 ? '' : 's'}, ${shots.length} shots, and ${cards.length} reference cards.`
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.06] pb-4">
        <div>
          <h2 className="font-display text-base font-semibold text-[#F1F3F4]">
            Scene & Shot Workspace
          </h2>
          <p className="text-xs text-[#80868B]">
            Scene numbering ({scenes.length > 0 ? getDerivedSceneCode(0) : 'SC-01'}) and
            shot codes (01A, 01B) derive dynamically from order while preserving stable IDs.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={runContinuityAnalysis}
          >
            <SearchCheck className="h-3.5 w-3.5 text-[#A8C7FA]" />
            <span>Analyze Continuity</span>
          </Button>
          {activeScene && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() =>
                onAskDramora(
                  `Review shots and generation pacing for ${getDerivedSceneCode(
                    activeSceneIndex
                  )} "${activeScene.title}".`
                )
              }
            >
              <Sparkles className="h-3.5 w-3.5 text-[#A8C7FA]" />
              <span>Ask Dramora</span>
            </Button>
          )}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[260px_1fr]">
        {/* Scene Selector List */}
        <aside className="space-y-3">
          <form onSubmit={handleAddScene} className="flex items-center gap-1.5">
            <Input
              value={newSceneTitle}
              onChange={(e) => setNewSceneTitle(e.target.value)}
              placeholder="New scene title..."
              aria-label="New scene title"
              className="h-8 text-xs"
            />
            <Button
              type="submit"
              size="icon"
              variant="secondary"
              aria-label="Add scene"
              className="h-8 w-8 shrink-0"
            >
              <Plus className="h-3.5 w-3.5" />
            </Button>
          </form>

          {scenes.length === 0 ? (
            <div className="rounded-xl border border-dashed border-white/10 p-4 text-xs text-[#80868B]">
              No scenes yet. Add your first scene above or sync headings from the
              Screenplay editor.
            </div>
          ) : (
            <div className="space-y-1">
              {scenes.map((sc, index) => {
                const count = shots.filter((sh) => sh.scene_id === sc.id).length;
                const isSelected = activeScene?.id === sc.id;
                return (
                  <button
                    key={sc.id}
                    type="button"
                    onClick={() => setSelectedSceneId(sc.id)}
                    className={`w-full rounded-xl px-3 py-2.5 text-left transition-colors ${
                      isSelected
                        ? 'bg-[#242629] text-[#F1F3F4]'
                        : 'text-[#C4C7C5] hover:bg-[#1E1F20]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[11px] text-[#A8C7FA] tabular-nums">
                        {getDerivedSceneCode(index)}
                      </span>
                      <span className="text-[10px] text-[#80868B] tabular-nums">
                        {count} shot{count === 1 ? '' : 's'}
                      </span>
                    </div>
                    <p className="mt-0.5 truncate text-xs font-medium">
                      {sc.title}
                    </p>
                    <p className="truncate text-[11px] text-[#80868B]">
                      {sc.location} · {sc.timeOfDay}
                    </p>
                  </button>
                );
              })}
            </div>
          )}
        </aside>

        {/* Active Scene Inspector */}
        {activeScene ? (
          <div className="space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-3 rounded-2xl border border-white/10 bg-[#18191B] p-4">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="accent">
                    {getDerivedSceneCode(activeSceneIndex)}
                  </Badge>
                  <Badge variant="outline">{activeScene.status}</Badge>
                  <span className="text-[11px] text-[#80868B] tabular-nums">
                    Story #{activeScene.storyOrder} · Shoot #{activeScene.shootingOrder}
                  </span>
                </div>
                <h3 className="font-display text-lg font-semibold text-[#F1F3F4]">
                  {activeScene.title}
                </h3>
                <p className="text-xs text-[#9AA0A6]">
                  {activeScene.slugline || `${activeScene.location} · ${activeScene.timeOfDay}`} ·{' '}
                  {activeScene.mood}
                </p>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-xs text-[#9AA0A6] tabular-nums">
                  {sceneShots.length} shots · {totalShotDuration}s planned
                </span>
                <button
                  type="button"
                  onClick={() => onDeleteScene(activeScene.id)}
                  aria-label={`Delete scene ${activeScene.title}`}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[#9AA0A6] hover:bg-red-500/10 hover:text-red-300"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {/* Scene Sub-navigation */}
            <div className="flex flex-wrap items-center gap-1 border-b border-white/[0.06] pb-2">
              {(
                [
                  { id: 'shots', label: `Shot Breakdown (${sceneShots.length})` },
                  { id: 'segments', label: `Segments (${sceneSegments.length})` },
                  { id: 'overview', label: 'Scene Overview' },
                  { id: 'links', label: 'Linked Refs & Docs' },
                  {
                    id: 'continuity',
                    label: `Continuity (${
                      sceneFindings.filter((f) => f.status === 'Open').length
                    })`,
                  },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setSubTab(tab.id)}
                  className={`rounded-full px-3 py-1.5 text-xs font-medium transition-colors ${
                    subTab === tab.id
                      ? 'bg-[#282A2C] text-[#F1F3F4]'
                      : 'text-[#9AA0A6] hover:text-[#E3E3E3]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {subTab === 'shots' && (
              <div className="space-y-4">
                <form
                  onSubmit={handleAddShot}
                  className="flex flex-wrap items-center gap-2 rounded-2xl border border-white/10 bg-[#18191B] p-3"
                >
                  <Input
                    value={newShotFraming}
                    onChange={(e) => setNewShotFraming(e.target.value)}
                    placeholder="Framing (e.g. Low-Angle Wide, Close-Up)"
                    aria-label="New shot framing"
                    className="flex-1 min-w-[180px]"
                  />
                  <Input
                    type="number"
                    min={1}
                    max={60}
                    value={newShotDuration}
                    onChange={(e) => setNewShotDuration(e.target.value)}
                    aria-label="Shot duration in seconds"
                    className="w-24"
                  />
                  <Button type="submit" size="sm">
                    <Plus className="h-3.5 w-3.5" />
                    <span>Add Shot</span>
                  </Button>
                </form>

                {sceneShots.length === 0 ? (
                  <p className="text-xs text-[#80868B] py-4">
                    No shots in this scene yet. Add a shot above or ask Dramora to
                    propose coverage.
                  </p>
                ) : (
                  <div className="divide-y divide-white/[0.06] border-t border-white/[0.06]">
                    {sceneShots.map((shot, shotIdx) => {
                      const code = getDerivedShotCode(activeSceneIndex, shotIdx);
                      return (
                        <div
                          key={shot.id}
                          className="py-4 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between"
                        >
                          <div className="space-y-1.5 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="rounded-md bg-[#242629] px-2 py-0.5 font-mono text-xs font-semibold text-[#A8C7FA] tabular-nums">
                                {code}
                              </span>
                              <input
                                value={shot.framing}
                                onChange={(e) =>
                                  onUpdateShot({ ...shot, framing: e.target.value })
                                }
                                aria-label={`Shot ${code} framing`}
                                className="bg-transparent font-display text-sm font-medium text-[#F1F3F4] focus:outline-none border-b border-transparent focus:border-white/20"
                              />
                              <Badge variant="outline">{shot.lens}</Badge>
                              <Badge variant="outline">{shot.durationSec}s</Badge>
                              <Badge variant="outline">{shot.targetTool}</Badge>
                            </div>
                            <p className="text-xs text-[#9AA0A6]">
                              Movement: {shot.movement}
                            </p>
                            <textarea
                              value={shot.notes}
                              onChange={(e) =>
                                onUpdateShot({ ...shot, notes: e.target.value })
                              }
                              aria-label={`Shot ${code} notes`}
                              rows={2}
                              className="w-full rounded-lg border border-white/[0.06] bg-[#141517] px-2.5 py-1.5 text-xs text-[#C4C7C5] focus:border-[#A8C7FA]/50 focus:outline-none"
                            />
                          </div>

                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => handleMoveShot(shot.id, -1)}
                              disabled={shotIdx === 0}
                              aria-label={`Move shot ${code} up`}
                              className="rounded-lg p-1.5 text-[#9AA0A6] hover:bg-white/10 disabled:opacity-30"
                            >
                              <ArrowUp className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleMoveShot(shot.id, 1)}
                              disabled={shotIdx === sceneShots.length - 1}
                              aria-label={`Move shot ${code} down`}
                              className="rounded-lg p-1.5 text-[#9AA0A6] hover:bg-white/10 disabled:opacity-30"
                            >
                              <ArrowDown className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDuplicateShot(shot)}
                              aria-label={`Duplicate shot ${code}`}
                              className="rounded-lg p-1.5 text-[#9AA0A6] hover:bg-white/10"
                            >
                              <Copy className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                onAskDramora(
                                  `Refine prompt direction and camera blocking for Shot ${code} (${shot.framing}) in ${activeScene.title}.`
                                )
                              }
                              aria-label={`Ask Dramora about shot ${code}`}
                              className="rounded-lg p-1.5 text-[#A8C7FA] hover:bg-[#A8C7FA]/10"
                            >
                              <Sparkles className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onDeleteShot(shot.id)}
                              aria-label={`Delete shot ${code}`}
                              className="rounded-lg p-1.5 text-[#9AA0A6] hover:bg-red-500/10 hover:text-red-300"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {subTab === 'segments' && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#18191B] px-3 py-2.5 text-xs">
                  <span className="text-[#C4C7C5]">
                    Clip Duration Budget: <strong className="text-[#F1F3F4] tabular-nums">{totalSegmentDuration}s</strong>{' '}
                    planned across {sceneSegments.length} segments vs{' '}
                    <strong className="text-[#F1F3F4] tabular-nums">{activeScene.durationSec}s</strong>{' '}
                    scene target.
                  </span>
                  <span className="text-[11px] text-[#80868B]">
                    Prepared for external clip assembly
                  </span>
                </div>

                <form
                  onSubmit={handleAddSegment}
                  className="flex flex-wrap items-center gap-2 rounded-2xl border border-white/10 bg-[#18191B] p-3"
                >
                  <Input
                    value={newSegmentTitle}
                    onChange={(e) => setNewSegmentTitle(e.target.value)}
                    placeholder="Segment beat title..."
                    aria-label="Segment beat title"
                    className="flex-1 min-w-[180px]"
                  />
                  <Input
                    type="number"
                    min={1}
                    max={30}
                    value={newSegmentDuration}
                    onChange={(e) => setNewSegmentDuration(e.target.value)}
                    aria-label="Segment duration seconds"
                    className="w-24"
                  />
                  <Button type="submit" size="sm">
                    <Plus className="h-3.5 w-3.5" />
                    <span>Add Segment</span>
                  </Button>
                </form>

                <div className="divide-y divide-white/[0.06] border-t border-white/[0.06]">
                  {sceneSegments.length === 0 ? (
                    <p className="py-4 text-xs text-[#80868B]">
                      No generation clip segments defined for this scene yet.
                    </p>
                  ) : (
                    sceneSegments.map((seg, idx) => (
                      <div key={seg.id} className="py-3.5 space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <Badge variant="accent">
                              {getDerivedSegmentCode(activeSceneIndex, idx)}
                            </Badge>
                            <span className="text-sm font-medium text-[#F1F3F4]">
                              {seg.title}
                            </span>
                            <Badge variant="outline">
                              {seg.durationSec}s / {seg.targetDurationSec}s max
                            </Badge>
                          </div>
                          <button
                            type="button"
                            onClick={() => onDeleteSegment(seg.id)}
                            aria-label={`Delete segment ${seg.title}`}
                            className="rounded-lg p-1.5 text-[#9AA0A6] hover:bg-red-500/10 hover:text-red-300"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                        <Input
                          value={seg.handoffNote}
                          onChange={(e) =>
                            onUpdateSegment({ ...seg, handoffNote: e.target.value })
                          }
                          aria-label={`Handoff note for ${seg.title}`}
                          placeholder="Continuity handoff note..."
                          className="text-xs"
                        />
                        <p className="text-xs text-[#9AA0A6]">{seg.promptSummary}</p>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}

            {subTab === 'overview' && (
              <div className="grid gap-4 sm:grid-cols-2 rounded-2xl border border-white/10 bg-[#18191B] p-4">
                <label className="space-y-1.5 text-xs">
                  <span className="text-[#9AA0A6]">Scene Title</span>
                  <Input
                    value={activeScene.title}
                    onChange={(e) =>
                      onUpdateScene({ ...activeScene, title: e.target.value })
                    }
                  />
                </label>
                <label className="space-y-1.5 text-xs">
                  <span className="text-[#9AA0A6]">Slugline</span>
                  <Input
                    value={activeScene.slugline ?? ''}
                    onChange={(e) =>
                      onUpdateScene({ ...activeScene, slugline: e.target.value })
                    }
                  />
                </label>
                <label className="space-y-1.5 text-xs">
                  <span className="text-[#9AA0A6]">Location</span>
                  <Input
                    value={activeScene.location}
                    onChange={(e) =>
                      onUpdateScene({ ...activeScene, location: e.target.value })
                    }
                  />
                </label>
                <label className="space-y-1.5 text-xs">
                  <span className="text-[#9AA0A6]">Time of Day & Mood</span>
                  <Input
                    value={activeScene.timeOfDay}
                    onChange={(e) =>
                      onUpdateScene({ ...activeScene, timeOfDay: e.target.value })
                    }
                  />
                </label>
                <label className="space-y-1.5 text-xs">
                  <span className="text-[#9AA0A6]">Status</span>
                  <Select
                    value={activeScene.status}
                    onChange={(e) =>
                      onUpdateScene({
                        ...activeScene,
                        status: e.target.value as SceneRecord['status'],
                      })
                    }
                  >
                    <option value="Draft">Draft</option>
                    <option value="Proposal">Proposal</option>
                    <option value="Canon">Canon</option>
                    <option value="Locked">Locked</option>
                  </Select>
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <label className="space-y-1.5 text-xs">
                    <span className="text-[#9AA0A6]">Story Order</span>
                    <Input
                      type="number"
                      min={1}
                      value={activeScene.storyOrder}
                      onChange={(e) =>
                        onUpdateScene({
                          ...activeScene,
                          storyOrder: Math.max(1, Number(e.target.value) || 1),
                        })
                      }
                    />
                  </label>
                  <label className="space-y-1.5 text-xs">
                    <span className="text-[#9AA0A6]">Shooting Order</span>
                    <Input
                      type="number"
                      min={1}
                      value={activeScene.shootingOrder}
                      onChange={(e) =>
                        onUpdateScene({
                          ...activeScene,
                          shootingOrder: Math.max(1, Number(e.target.value) || 1),
                        })
                      }
                    />
                  </label>
                </div>
                <label className="space-y-1.5 text-xs sm:col-span-2">
                  <span className="text-[#9AA0A6]">Scene Summary</span>
                  <Textarea
                    rows={3}
                    value={activeScene.summary}
                    onChange={(e) =>
                      onUpdateScene({ ...activeScene, summary: e.target.value })
                    }
                  />
                </label>
                <label className="space-y-1.5 text-xs sm:col-span-2">
                  <span className="text-[#9AA0A6]">Continuity Notes</span>
                  <Textarea
                    rows={2}
                    value={activeScene.continuityNotes ?? ''}
                    onChange={(e) =>
                      onUpdateScene({
                        ...activeScene,
                        continuityNotes: e.target.value,
                      })
                    }
                  />
                </label>
              </div>
            )}

            {subTab === 'links' && (
              <div className="grid gap-5 md:grid-cols-2">
                <div className="space-y-2.5 rounded-2xl border border-white/10 bg-[#18191B] p-4">
                  <div className="flex items-center gap-2 text-xs font-medium text-[#F1F3F4]">
                    <ImageIcon className="h-3.5 w-3.5 text-[#A8C7FA]" />
                    <span>Linked Visual Reference Cards</span>
                    <button
                      type="button"
                      onClick={handleCopyScenePrompts}
                      disabled={scenePromptCards.length === 0}
                      className="ml-auto inline-flex min-h-11 items-center gap-2 rounded-lg px-3 text-sm text-[#A8C7FA] hover:bg-[#A8C7FA]/10 disabled:opacity-40"
                    >
                      <Copy className="h-4 w-4" />
                      Copy all
                    </button>
                  </div>
                  <div className="space-y-1.5">
                    {cards
                      .filter((c) => c.status !== 'Archived')
                      .map((card) => {
                        const linked =
                          activeScene.reference_card_ids.includes(card.id) ||
                          card.scene_id === activeScene.id;
                        return (
                          <label
                            key={card.id}
                            className="flex items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-xs hover:bg-white/[0.04] cursor-pointer"
                          >
                            <span className="truncate text-[#E3E3E3]">
                              {card.title} ({card.mediaKind} · {card.aspectRatio})
                            </span>
                            <input
                              type="checkbox"
                              checked={linked}
                              onChange={(e) => {
                                const next = e.target.checked
                                  ? Array.from(
                                      new Set([
                                        ...activeScene.reference_card_ids,
                                        card.id,
                                      ])
                                    )
                                  : activeScene.reference_card_ids.filter(
                                      (id) => id !== card.id
                                    );
                                onUpdateScene({
                                  ...activeScene,
                                  reference_card_ids: next,
                                });
                              }}
                              className="rounded border-white/20 bg-[#131314]"
                            />
                          </label>
                        );
                      })}
                  </div>
                </div>

                <div className="space-y-2.5 rounded-2xl border border-white/10 bg-[#18191B] p-4">
                  <div className="flex items-center gap-2 text-xs font-medium text-[#F1F3F4]">
                    <FileText className="h-3.5 w-3.5 text-[#A8C7FA]" />
                    <span>Linked Entities & Documents</span>
                  </div>
                  <div className="space-y-1.5">
                    {entities.map((ent) => {
                      const linked = activeScene.entity_ids.includes(ent.id);
                      return (
                        <label
                          key={ent.id}
                          className="flex items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-xs hover:bg-white/[0.04] cursor-pointer"
                        >
                          <span className="truncate text-[#E3E3E3]">
                            {ent.name}{' '}
                            <span className="text-[#80868B]">({ent.type})</span>
                          </span>
                          <input
                            type="checkbox"
                            checked={linked}
                            onChange={(e) => {
                              const next = e.target.checked
                                ? [...activeScene.entity_ids, ent.id]
                                : activeScene.entity_ids.filter((id) => id !== ent.id);
                              onUpdateScene({ ...activeScene, entity_ids: next });
                            }}
                            className="rounded border-white/20 bg-[#131314]"
                          />
                        </label>
                      );
                    })}
                    {documents.slice(0, 5).map((doc) => {
                      const linked = activeScene.linked_document_ids.includes(doc.id);
                      return (
                        <label
                          key={doc.id}
                          className="flex items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-xs hover:bg-white/[0.04] cursor-pointer"
                        >
                          <span className="truncate text-[#9AA0A6]">
                            Doc: {doc.title}
                          </span>
                          <input
                            type="checkbox"
                            checked={linked}
                            onChange={(e) => {
                              const next = e.target.checked
                                ? [...activeScene.linked_document_ids, doc.id]
                                : activeScene.linked_document_ids.filter(
                                    (id) => id !== doc.id
                                  );
                              onUpdateScene({
                                ...activeScene,
                                linked_document_ids: next,
                              });
                            }}
                            className="rounded border-white/20 bg-[#131314]"
                          />
                        </label>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {subTab === 'continuity' && (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#18191B] px-3.5 py-2.5">
                  <div className="text-xs text-[#C4C7C5]">
                    {lastAuditNote ||
                      'On-demand continuity inspection verifies scene links, framing ratios, and clip pacing.'}
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    onClick={runContinuityAnalysis}
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    <span>Re-run Check</span>
                  </Button>
                </div>

                {sceneFindings.length === 0 ? (
                  <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-4 text-xs text-emerald-200">
                    No continuity warnings detected for this scene.
                  </div>
                ) : (
                  <div className="divide-y divide-white/[0.06] border-t border-white/[0.06]">
                    {sceneFindings.map((finding) => (
                      <div key={finding.id} className="py-3.5 space-y-1.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <AlertTriangle
                              className={`h-3.5 w-3.5 ${
                                finding.severity === 'Conflict'
                                  ? 'text-red-300'
                                  : finding.severity === 'Warning'
                                  ? 'text-amber-300'
                                  : 'text-[#A8C7FA]'
                              }`}
                            />
                            <Badge
                              variant={
                                finding.severity === 'Conflict'
                                  ? 'warning'
                                  : finding.severity === 'Warning'
                                  ? 'warning'
                                  : 'outline'
                              }
                            >
                              {finding.severity}
                            </Badge>
                            <Badge
                              variant={
                                finding.status === 'Resolved' ? 'success' : 'outline'
                              }
                            >
                              {finding.status}
                            </Badge>
                          </div>

                          <div className="flex items-center gap-1.5">
                            {finding.status !== 'Resolved' && (
                              <button
                                type="button"
                                onClick={() =>
                                  onUpdateFindingStatus(finding.id, 'Resolved')
                                }
                                className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-1 text-[11px] text-emerald-200 hover:bg-emerald-500/25"
                              >
                                <Check className="h-3 w-3" />
                                <span>Resolve</span>
                              </button>
                            )}
                            {finding.status !== 'Dismissed' && (
                              <button
                                type="button"
                                onClick={() =>
                                  onUpdateFindingStatus(finding.id, 'Dismissed')
                                }
                                className="inline-flex items-center gap-1 rounded-full bg-white/[0.06] px-2.5 py-1 text-[11px] text-[#9AA0A6] hover:text-[#E3E3E3]"
                              >
                                <X className="h-3 w-3" />
                                <span>Dismiss</span>
                              </button>
                            )}
                          </div>
                        </div>
                        <p className="text-xs font-medium text-[#F1F3F4]">
                          {finding.summary}
                        </p>
                        <p className="text-[11px] text-[#80868B]">{finding.evidence}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        ) : (
          <div className="rounded-2xl border border-white/10 bg-[#18191B] p-8 text-center text-xs text-[#80868B]">
            <Film className="mx-auto mb-2 h-5 w-5 text-[#A8C7FA]" />
            Create a scene on the left or sync headings from your screenplay to begin
            planning coverage and generation segments.
          </div>
        )}
      </div>
    </div>
  );
};
