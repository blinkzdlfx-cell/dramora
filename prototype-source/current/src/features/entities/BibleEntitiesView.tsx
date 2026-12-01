import React, { useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  CalendarClock,
  Check,
  Plus,
  Sparkles,
} from 'lucide-react';
import type {
  CanonStatus,
  EntityRecord,
  EntityType,
  ProductionPack,
  Project,
  ReferenceCard,
  SceneRecord,
  ShotRecord,
  TimelineEvent,
} from '../../types';
import {
  computeDependencyImpact,
  findPossibleDuplicateEntity,
  type ImpactReport,
} from '../../lib/workspaceLogic';
import { uid } from '../../lib/utils';
import { Badge } from '../../components/ui/badge';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Select } from '../../components/ui/select';
import { Textarea } from '../../components/ui/textarea';

interface BibleEntitiesViewProps {
  project: Project;
  entities: EntityRecord[];
  cards: ReferenceCard[];
  scenes: SceneRecord[];
  shots: ShotRecord[];
  packs: ProductionPack[];
  onUpdateProject: (project: Project) => void;
  onCreateEntity: (entity: EntityRecord) => void;
  onUpdateEntity: (entity: EntityRecord) => void;
  onAskDramora: (prompt: string) => void;
}

const ENTITY_TYPES: EntityType[] = [
  'character',
  'location',
  'prop',
  'costume',
  'organisation',
  'vehicle',
  'creature',
  'custom',
];

const CANON_STATUSES: CanonStatus[] = [
  'Canon',
  'Proposal',
  'Unresolved',
  'Rejected',
  'Deprecated',
];

export const BibleEntitiesView: React.FC<BibleEntitiesViewProps> = ({
  project,
  entities,
  cards,
  scenes,
  shots,
  packs,
  onUpdateProject,
  onCreateEntity,
  onUpdateEntity,
  onAskDramora,
}) => {
  const [filterType, setFilterType] = useState<'all' | EntityType>('all');
  const [newName, setNewName] = useState('');
  const [newType, setNewType] = useState<EntityType>('character');
  const [newSummary, setNewSummary] = useState('');
  const [duplicateCandidate, setDuplicateCandidate] =
    useState<EntityRecord | null>(null);
  const [impactReport, setImpactReport] = useState<ImpactReport | null>(null);
  const [newSectionTitle, setNewSectionTitle] = useState('');
  const [newSectionSummary, setNewSectionSummary] = useState('');

  const filteredEntities =
    filterType === 'all'
      ? entities
      : entities.filter((e) => e.type === filterType);

  const handleSubmitEntity = (e: React.FormEvent, bypassDuplicate = false) => {
    e.preventDefault();
    if (!newName.trim()) return;

    if (!bypassDuplicate) {
      const dup = findPossibleDuplicateEntity(newName, newType, entities);
      if (dup) {
        setDuplicateCandidate(dup);
        return;
      }
    }

    onCreateEntity({
      id: uid('ent'),
      project_id: project.id,
      type: newType,
      name: newName.trim(),
      canonStatus: 'Proposal',
      summary: newSummary.trim() || `${newType} entry`,
      details: {},
      updated_at: 'Just now',
    });
    setNewName('');
    setNewSummary('');
    setDuplicateCandidate(null);
  };

  return (
    <div className="space-y-8">
      {/* Lightweight Adaptive Project Bible Sections */}
      <section className="space-y-4 border-b border-white/[0.06] pb-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-base font-semibold text-[#F1F3F4]">
              Project Bible
            </h2>
            <p className="text-xs text-[#80868B]">
              Lightweight adaptive sections active for {project.title}.
            </p>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={() =>
              onAskDramora(
                'Audit our Project Bible and propose missing continuity rules.'
              )
            }
          >
            <Sparkles className="h-3.5 w-3.5 text-[#A8C7FA]" />
            <span>Audit with Dramora</span>
          </Button>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {project.bibleSections.map((sec) => (
            <div
              key={sec.id}
              className={`rounded-2xl border p-4 space-y-1.5 transition-colors ${
                sec.active
                  ? 'border-white/10 bg-[#18191B]'
                  : 'border-white/[0.04] bg-[#141517] opacity-60'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-2 text-xs font-semibold text-[#F1F3F4]">
                  <BookOpen className="h-3.5 w-3.5 text-[#A8C7FA]" />
                  {sec.title}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    onUpdateProject({
                      ...project,
                      bibleSections: project.bibleSections.map((b) =>
                        b.id === sec.id ? { ...b, active: !b.active } : b
                      ),
                    })
                  }
                  className="text-[11px] text-[#80868B] hover:text-[#E3E3E3]"
                >
                  {sec.active ? 'Active' : 'Inactive'}
                </button>
              </div>
              <p className="text-xs text-[#9AA0A6] leading-relaxed">
                {sec.summary}
              </p>
            </div>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!newSectionTitle.trim()) return;
            onUpdateProject({
              ...project,
              bibleSections: [
                ...project.bibleSections,
                {
                  id: uid('bib'),
                  title: newSectionTitle.trim(),
                  summary: newSectionSummary.trim() || 'Custom bible section.',
                  active: true,
                },
              ],
            });
            setNewSectionTitle('');
            setNewSectionSummary('');
          }}
          className="flex flex-wrap gap-2"
        >
          <Input
            value={newSectionTitle}
            onChange={(e) => setNewSectionTitle(e.target.value)}
            placeholder="Add Bible section title..."
            aria-label="New Bible section title"
            className="sm:w-56"
          />
          <Input
            value={newSectionSummary}
            onChange={(e) => setNewSectionSummary(e.target.value)}
            placeholder="Section guidelines..."
            aria-label="New Bible section guidelines"
            className="flex-1 min-w-[200px]"
          />
          <Button type="submit" size="sm" variant="secondary">
            <Plus className="h-3.5 w-3.5" />
            <span>Add Section</span>
          </Button>
        </form>
      </section>

      {/* Entity Records + Canon Status + Duplicate Match Suggestion */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-base font-semibold text-[#F1F3F4]">
              Entities ({filteredEntities.length})
            </h2>
            <p className="text-xs text-[#80868B]">
              Characters, locations, props, costumes, organisations, vehicles,
              and creatures with explicit canon status.
            </p>
          </div>

          <Select
            value={filterType}
            onChange={(e) =>
              setFilterType(e.target.value as 'all' | EntityType)
            }
            aria-label="Filter entities by type"
          >
            <option value="all">All entity types</option>
            {ENTITY_TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </Select>
        </div>

        {/* Create Entity + Duplicate Match Confirmation */}
        <form
          onSubmit={(e) => handleSubmitEntity(e, false)}
          className="rounded-2xl border border-white/10 bg-[#18191B] p-4 space-y-3"
        >
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-4">
            <Input
              value={newName}
              onChange={(e) => {
                setNewName(e.target.value);
                setDuplicateCandidate(null);
              }}
              placeholder="Entity name (e.g. Elena Vance)"
              aria-label="Entity name"
            />
            <Select
              value={newType}
              onChange={(e) => {
                setNewType(e.target.value as EntityType);
                setDuplicateCandidate(null);
              }}
              aria-label="Entity type"
            >
              {ENTITY_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </Select>
            <Input
              value={newSummary}
              onChange={(e) => setNewSummary(e.target.value)}
              placeholder="Short summary..."
              aria-label="Entity summary"
              className="sm:col-span-2"
            />
          </div>

          {duplicateCandidate && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#F4C46D]/30 bg-[#252015] p-3 text-xs">
              <div className="flex items-center gap-2 text-[#F4C46D]">
                <AlertTriangle className="h-4 w-4 shrink-0" />
                <span>
                  Possible duplicate match:{' '}
                  <strong>{duplicateCandidate.name}</strong> (
                  {duplicateCandidate.type}). Confirm before creating a separate
                  record.
                </span>
              </div>
              <div className="flex gap-2">
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => setDuplicateCandidate(null)}
                >
                  Use Existing
                </Button>
                <Button
                  size="sm"
                  onClick={(e) => handleSubmitEntity(e, true)}
                >
                  Create Separate Entity
                </Button>
              </div>
            </div>
          )}

          <div className="flex justify-end">
            <Button type="submit" size="sm">
              <Plus className="h-3.5 w-3.5" />
              <span>Add Entity</span>
            </Button>
          </div>
        </form>

        <div className="divide-y divide-white/[0.06] border-t border-white/[0.06]">
          {filteredEntities.map((ent) => (
            <div
              key={ent.id}
              className="py-4 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between"
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="font-display text-sm font-semibold text-[#F1F3F4]">
                    {ent.name}
                  </h3>
                  <Badge variant="outline">{ent.type}</Badge>
                  <Badge
                    variant={
                      ent.canonStatus === 'Canon'
                        ? 'success'
                        : ent.canonStatus === 'Proposal'
                        ? 'accent'
                        : ent.canonStatus === 'Unresolved'
                        ? 'warning'
                        : 'danger'
                    }
                  >
                    {ent.canonStatus}
                  </Badge>
                </div>
                <p className="text-xs text-[#C4C7C5]">{ent.summary}</p>
                {Object.entries(ent.details).length > 0 && (
                  <p className="text-[11px] text-[#80868B]">
                    {Object.entries(ent.details)
                      .map(([k, v]) => `${k}: ${v}`)
                      .join(' · ')}
                  </p>
                )}
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <Select
                  value={ent.canonStatus}
                  onChange={(e) => {
                    const nextStatus = e.target.value as CanonStatus;
                    onUpdateEntity({
                      ...ent,
                      canonStatus: nextStatus,
                      updated_at: 'Just now',
                    });
                    const impact = computeDependencyImpact(
                      ent.id,
                      ent.name,
                      cards,
                      scenes,
                      shots,
                      packs
                    );
                    if (
                      impact.affectedCards.length > 0 ||
                      impact.affectedScenes.length > 0
                    ) {
                      setImpactReport(impact);
                    }
                  }}
                  aria-label={`Canon status for ${ent.name}`}
                >
                  {CANON_STATUSES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </Select>
              </div>
            </div>
          ))}
        </div>

        {impactReport && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#A8C7FA]/25 bg-[#19202B] p-3 text-xs">
            <span className="text-[#E3E3E3]">
              Entity update impact for <strong>{impactReport.sourceLabel}</strong>
              : {impactReport.affectedCards.length} reference card(s),{' '}
              {impactReport.affectedScenes.length} scene(s) linked.
            </span>
            <button
              type="button"
              onClick={() => setImpactReport(null)}
              className="inline-flex items-center gap-1 text-[#A8C7FA] hover:underline"
            >
              <Check className="h-3.5 w-3.5" />
              <span>Dismiss</span>
            </button>
          </div>
        )}
      </section>
    </div>
  );
};

interface TimelineViewProps {
  projectId: string;
  events: TimelineEvent[];
  entities: EntityRecord[];
  onCreateEvent: (event: TimelineEvent) => void;
}

export const TimelineView: React.FC<TimelineViewProps> = ({
  projectId,
  events,
  entities,
  onCreateEvent,
}) => {
  const [orderMode, setOrderMode] = useState<
    'storyOrder' | 'screenplayOrder' | 'shootingOrder'
  >('storyOrder');
  const [title, setTitle] = useState('');
  const [timestamp, setTimestamp] = useState('');
  const [isFlashback, setIsFlashback] = useState(false);

  const sorted = [...events].sort((a, b) => a[orderMode] - b[orderMode]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.06] pb-4">
        <div>
          <h2 className="font-display text-base font-semibold text-[#F1F3F4]">
            Story, Screenplay & Shooting Timeline
          </h2>
          <p className="text-xs text-[#80868B]">
            Distinguish in-story chronology from reading order and production
            shooting order (including flashbacks and simultaneous events).
          </p>
        </div>

        <div className="inline-flex rounded-full border border-white/10 bg-[#1B1C1E] p-0.5">
          {(
            [
              { id: 'storyOrder', label: 'Story Chronology' },
              { id: 'screenplayOrder', label: 'Screenplay / Reading' },
              { id: 'shootingOrder', label: 'Shooting Order' },
            ] as const
          ).map((mode) => (
            <button
              key={mode.id}
              type="button"
              onClick={() => setOrderMode(mode.id)}
              className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                orderMode === mode.id
                  ? 'bg-[#282A2C] text-[#F1F3F4]'
                  : 'text-[#9AA0A6] hover:text-[#E3E3E3]'
              }`}
            >
              {mode.label}
            </button>
          ))}
        </div>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!title.trim()) return;
          const nextIdx = events.length + 1;
          onCreateEvent({
            id: uid('tl'),
            project_id: projectId,
            title: title.trim(),
            storyTimestamp: timestamp.trim() || 'Night',
            storyOrder: nextIdx,
            screenplayOrder: nextIdx,
            shootingOrder: nextIdx,
            isFlashback,
            entity_ids: [],
            notes: 'Added to timeline.',
          });
          setTitle('');
          setTimestamp('');
          setIsFlashback(false);
        }}
        className="flex flex-wrap items-center gap-2 rounded-2xl border border-white/10 bg-[#18191B] p-3"
      >
        <Input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Timeline beat title..."
          aria-label="Timeline beat title"
          className="flex-1 min-w-[180px]"
        />
        <Input
          value={timestamp}
          onChange={(e) => setTimestamp(e.target.value)}
          placeholder="Story timestamp (e.g. Day 2 · 04:00)"
          aria-label="Story timestamp"
          className="sm:w-52"
        />
        <label className="inline-flex items-center gap-1.5 text-xs text-[#C4C7C5] px-2 cursor-pointer">
          <input
            type="checkbox"
            checked={isFlashback}
            onChange={(e) => setIsFlashback(e.target.checked)}
            className="rounded border-white/20 bg-[#131314]"
          />
          <span>Flashback</span>
        </label>
        <Button type="submit" size="sm">
          <Plus className="h-3.5 w-3.5" />
          <span>Add Event</span>
        </Button>
      </form>

      <div className="divide-y divide-white/[0.06] border-t border-white/[0.06]">
        {sorted.map((ev, idx) => {
          const linkedNames = ev.entity_ids
            .map((eid) => entities.find((e) => e.id === eid)?.name)
            .filter(Boolean);
          return (
            <div key={ev.id} className="py-4 flex items-start gap-3">
              <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#242629] font-mono text-xs text-[#A8C7FA] tabular-nums">
                {idx + 1}
              </div>
              <div className="flex-1 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <CalendarClock className="h-3.5 w-3.5 text-[#80868B]" />
                  <h3 className="font-display text-sm font-medium text-[#F1F3F4]">
                    {ev.title}
                  </h3>
                  <Badge variant="outline">{ev.storyTimestamp}</Badge>
                  {ev.isFlashback && <Badge variant="warning">Flashback</Badge>}
                  {ev.simultaneousGroup && (
                    <Badge variant="accent">
                      Simultaneous: {ev.simultaneousGroup}
                    </Badge>
                  )}
                </div>
                <p className="text-xs text-[#9AA0A6]">{ev.notes}</p>
                <p className="text-[11px] text-[#757B82] tabular-nums">
                  Story #{ev.storyOrder} · Script #{ev.screenplayOrder} · Shoot #
                  {ev.shootingOrder}
                  {linkedNames.length > 0 ? ` · ${linkedNames.join(', ')}` : ''}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
