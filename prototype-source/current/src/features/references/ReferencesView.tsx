import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Archive,
  Check,
  Copy,
  Download,
  Edit3,
  ExternalLink,
  FolderArchive,
  History,
  MoreVertical,
  Package,
  Plus,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import type {
  AspectRatioPreset,
  EntityRecord,
  ProductionPack,
  ReferenceCard,
  ReferenceCardStatus,
  ReferenceCardType,
  SceneRecord,
  ShotRecord,
  VisualIdentityProfile,
} from '../../types';
import { buildZipBlob } from '../../lib/zipExport';
import {
  computeDependencyImpact,
  computePackMissingWarnings,
  type ImpactReport,
} from '../../lib/workspaceLogic';
import { formatNowTime, uid } from '../../lib/utils';
import { getAdvancedFeatureFlags } from '../../lib/featureFlags';
import { Badge } from '../../components/ui/badge';
import { Button } from '../../components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '../../components/ui/dialog';
import { Input } from '../../components/ui/input';
import { Select } from '../../components/ui/select';
import { Textarea } from '../../components/ui/textarea';

interface ReferencesViewProps {
  projectId: string;
  projectTitle: string;
  defaultAspectRatio?: AspectRatioPreset;
  cards: ReferenceCard[];
  entities: EntityRecord[];
  scenes: SceneRecord[];
  shots: ShotRecord[];
  profiles: VisualIdentityProfile[];
  packs: ProductionPack[];
  onCreateCard: (card: ReferenceCard) => void;
  onUpdateCard: (card: ReferenceCard) => void;
  onCreateProfile: (profile: VisualIdentityProfile) => void;
  onCreatePack: (pack: ProductionPack) => void;
  onAskDramora: (prompt: string) => void;
}

const CARD_TYPE_LABELS: Record<ReferenceCardType, string> = {
  image_prompt: 'Image Prompt',
  video_prompt: 'Video Prompt',
  character_sheet: 'Character Sheet',
  environment_sheet: 'Environment Sheet',
  costume_sheet: 'Costume Sheet',
  prop_sheet: 'Prop Sheet',
  creature_sheet: 'Creature Sheet',
};

const ASPECT_OPTIONS: AspectRatioPreset[] = [
  '16:9',
  '9:16',
  '1:1',
  '4:3',
  '21:9',
  'Custom',
];

const STATUS_OPTIONS: ReferenceCardStatus[] = [
  'Draft',
  'Awaiting approval',
  'Approved',
  'Needs revision',
  'Archived',
];

export const ReferencesView: React.FC<ReferencesViewProps> = ({
  projectId,
  projectTitle,
  defaultAspectRatio,
  cards,
  entities,
  scenes,
  shots,
  profiles,
  packs,
  onCreateCard,
  onUpdateCard,
  onCreateProfile,
  onCreatePack,
  onAskDramora,
}) => {
  const [subTab, setSubTab] = useState<'cards' | 'profiles' | 'packs'>('cards');
  const [typeFilter, setTypeFilter] = useState<'all' | 'IMAGE' | 'VIDEO'>('all');
  const [showArchived, setShowArchived] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [mobileMenuId, setMobileMenuId] = useState<string | null>(null);

  // Detail Drawer/Modal
  const [selectedCardId, setSelectedCardId] = useState<string | null>(null);
  const [editingCard, setEditingCard] = useState<ReferenceCard | null>(null);
  const [impactReport, setImpactReport] = useState<ImpactReport | null>(null);
  const [dismissedProfileSuggestion, setDismissedProfileSuggestion] =
    useState(false);

  // Create New Card Modal
  const [showCreateCard, setShowCreateCard] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newType, setNewType] = useState<ReferenceCardType>('video_prompt');
  const [newAspect, setNewAspect] = useState<AspectRatioPreset>(
    defaultAspectRatio ?? '16:9'
  );
  const [newEntityId, setNewEntityId] = useState('');
  const [newPrompt, setNewPrompt] = useState('');
  const [newNeg, setNewNeg] = useState('');
  const [newExternalUrl, setNewExternalUrl] = useState('');

  // Production Pack Builder
  const [packScope, setPackScope] = useState<ProductionPack['scope']>('project');
  const [packTargetId, setPackTargetId] = useState<string>(scenes[0]?.id ?? '');
  const [packTitle, setPackTitle] = useState('');

  // Visual Identity Profile creator
  const [newProfileName, setNewProfileName] = useState('');
  const [newProfileEntityId, setNewProfileEntityId] = useState(
    entities.find((e) => e.type === 'character')?.id ?? ''
  );
  const [advancedToolsEnabled, setAdvancedToolsEnabled] = useState(() =>
    Object.values(getAdvancedFeatureFlags()).some(Boolean)
  );
  useEffect(() => {
    const syncAdvancedTools = () => {
      const enabled = Object.values(getAdvancedFeatureFlags()).some(Boolean);
      setAdvancedToolsEnabled(enabled);
      if (!enabled) setSubTab('cards');
    };
    window.addEventListener('dramora:advanced-tools-changed', syncAdvancedTools);
    return () => window.removeEventListener('dramora:advanced-tools-changed', syncAdvancedTools);
  }, []);

  const [newStableTraits, setNewStableTraits] = useState('');
  const [newVariableTraits, setNewVariableTraits] = useState('');

  const activeCard = cards.find((c) => c.id === selectedCardId) ?? null;

  const visibleCards = cards
    .filter((c) => (showArchived ? true : c.status !== 'Archived'))
    .filter((c) => (typeFilter === 'all' ? true : c.mediaKind === typeFilter));

  const characterEntitiesWithoutProfile = entities.filter(
    (e) =>
      e.type === 'character' &&
      !profiles.some((p) => p.entity_id === e.id)
  );

  const handleCopyPrompt = (card: ReferenceCard) => {
    if (navigator.clipboard) {
      const fullPrompt = [card.generalPrompt, card.negativePrompt ? `Negative prompt: ${card.negativePrompt}` : ''].filter(Boolean).join('\n\n');
      navigator.clipboard.writeText(fullPrompt).catch(() => {});
    }
    setCopiedId(card.id);
    window.setTimeout(() => setCopiedId(null), 1500);
  };

  const handleCopyAllPrompts = async () => {
    const content = visibleCards.map((card) =>
      `## ${card.title} [${card.mediaKind} · ${card.aspectRatio}]\n\n${card.generalPrompt}${card.negativePrompt ? `\n\nNegative prompt: ${card.negativePrompt}` : ''}`
    ).join('\n\n---\n\n');
    if (!content) return;
    try {
      await navigator.clipboard.writeText(content);
      setCopiedId('all');
      window.setTimeout(() => setCopiedId(null), 1500);
    } catch {
      setCopiedId(null);
    }
  };

  const handleSaveNewCard = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newPrompt.trim()) return;
    const isVideo = newType === 'video_prompt';
    const isCharSheet = newType === 'character_sheet';
    const resolvedAspect: AspectRatioPreset = isCharSheet
      ? '16:9'
      : newAspect;

    const card: ReferenceCard = {
      id: uid('card'),
      project_id: projectId,
      mediaKind: isVideo ? 'VIDEO' : 'IMAGE',
      cardType: newType,
      title: newTitle.trim().toUpperCase(),
      entity_id: newEntityId || undefined,
      aspectRatio: resolvedAspect,
      generalPrompt: newPrompt.trim(),
      negativePrompt: newNeg.trim() || 'No text overlays, no distortion.',
      previewSummary: newPrompt.trim().slice(0, 96),
      lighting: 'Controlled practical lighting',
      palette: 'Neutral studio calibration',
      externalReferenceUrl: newExternalUrl.trim() || undefined,
      status: 'Draft',
      provenance: 'User',
      promptHistory: [
        {
          id: uid('ph'),
          timestamp: formatNowTime(),
          author: 'User',
          generalPrompt: newPrompt.trim(),
          negativePrompt: newNeg.trim() || 'No text overlays, no distortion.',
          notes: 'Initial card creation',
        },
      ],
      dependencies: newEntityId ? [newEntityId] : [],
      notes: 'Prepared for external generation.',
      characterSheetSpec: isCharSheet
        ? {
            views: [
              'Front full-body',
              'Side profile',
              'Rear view',
              '3/4 turnaround',
              'Facial close-up',
            ],
            expressions: ['Neutral', 'Focused', 'Guarded'],
            distinguishingFeatures: 'Specified in character entity record',
            clothingAndAccessories: 'Primary production wardrobe',
            extraAngles: 'Three-quarter collar & silhouette detail',
          }
        : undefined,
      videoSpec: isVideo
        ? {
            motion: 'Measured natural physical motion',
            action: 'Primary beat action',
            cameraMovement: 'Controlled dolly or tripod lock',
            durationSec: 6,
            startState: 'Establishing composition',
            endState: 'Resolved frame state',
          }
        : undefined,
      updated_at: 'Just now',
    };

    onCreateCard(card);
    setNewTitle('');
    setNewPrompt('');
    setNewNeg('');
    setNewExternalUrl('');
    setShowCreateCard(false);
  };

  const handleSaveCardEdits = (updated: ReferenceCard) => {
    const previous = cards.find((c) => c.id === updated.id);
    const nextWithHistory: ReferenceCard = {
      ...updated,
      updated_at: 'Just now',
      promptHistory:
        previous && previous.generalPrompt !== updated.generalPrompt
          ? [
              {
                id: uid('ph'),
                timestamp: formatNowTime(),
                author: 'User',
                generalPrompt: updated.generalPrompt,
                negativePrompt: updated.negativePrompt,
                notes: 'Manual prompt revision',
              },
              ...updated.promptHistory,
            ]
          : updated.promptHistory,
    };

    onUpdateCard(nextWithHistory);
    setEditingCard(null);

    if (previous?.status === 'Approved') {
      const impact = computeDependencyImpact(
        updated.id,
        updated.title,
        cards,
        scenes,
        shots,
        packs
      );
      if (
        impact.affectedScenes.length > 0 ||
        impact.affectedShots.length > 0 ||
        impact.affectedPacks.length > 0
      ) {
        setImpactReport(impact);
      }
    }
  };

  const handleBuildPack = (e: React.FormEvent) => {
    e.preventDefault();
    const targets =
      packScope === 'project'
        ? []
        : packTargetId
        ? [packTargetId]
        : [];
    const { includedCards, warnings } = computePackMissingWarnings(
      packScope,
      targets,
      cards,
      entities,
      scenes
    );
    const pack: ProductionPack = {
      id: uid('pack'),
      project_id: projectId,
      title:
        packTitle.trim() ||
        `${projectTitle} — ${
          packScope === 'project'
            ? 'Full Project'
            : packScope === 'scene'
            ? 'Scene'
            : 'Entity'
        } Reference Pack`,
      scope: packScope,
      target_ids: targets,
      includedCardIds: includedCards.map((c) => c.id),
      missingWarnings: warnings,
      created_at: formatNowTime(),
    };
    onCreatePack(pack);
    setPackTitle('');
  };

  const exportPackMarkdown = (pack: ProductionPack) => {
    const packCards = cards.filter((c) => pack.includedCardIds.includes(c.id));
    const md = [
      `# ${pack.title}`,
      `Scope: ${pack.scope} · Generated by Dramora (External tools render media)`,
      '',
      pack.missingWarnings.length > 0
        ? `## Warnings\n${pack.missingWarnings.map((w) => `- ${w}`).join('\n')}\n`
        : '',
      ...packCards.map(
        (c) =>
          `## ${c.title} [${c.mediaKind} · ${c.aspectRatio} · ${c.status}]\n\n**Prompt:**\n${c.generalPrompt}\n\n**Negative:**\n${c.negativePrompt}\n`
      ),
    ].join('\n');

    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${pack.title.toLowerCase().replace(/\s+/g, '-')}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const exportPackZip = (pack: ProductionPack) => {
    const packCards = cards.filter((c) => pack.includedCardIds.includes(c.id));
    const entries = [
      {
        name: 'README.md',
        content: `# ${pack.title}\n\nPrepared in Dramora. Generation happens on external platforms.\nCards included: ${packCards.length}\n`,
      },
      {
        name: 'manifest.json',
        content: JSON.stringify(
          {
            pack,
            cards: packCards.map((c) => ({
              id: c.id,
              title: c.title,
              mediaKind: c.mediaKind,
              aspectRatio: c.aspectRatio,
              status: c.status,
              externalReferenceUrl: c.externalReferenceUrl ?? null,
            })),
          },
          null,
          2
        ),
      },
      ...packCards.map((c, idx) => ({
        name: `cards/${String(idx + 1).padStart(2, '0')}-${c.title
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')}.txt`,
        content: [
          `TITLE: ${c.title}`,
          `TYPE: ${c.mediaKind} (${c.cardType})`,
          `ASPECT RATIO: ${c.aspectRatio}`,
          `STATUS: ${c.status}`,
          '',
          'GENERAL PROMPT:',
          c.generalPrompt,
          '',
          'NEGATIVE PROMPT:',
          c.negativePrompt,
          c.platformSettings
            ? `\nPLATFORM (${c.platformSettings.platform}): ${c.platformSettings.params}\n${c.platformSettings.notes}`
            : '',
          c.externalReferenceUrl
            ? `\nEXTERNAL REFERENCE (not hosted by Dramora): ${c.externalReferenceUrl}`
            : '',
        ].join('\n'),
      })),
    ];

    const blob = buildZipBlob(entries);
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${pack.title.toLowerCase().replace(/\s+/g, '-')}.zip`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Header + Sub-tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.06] pb-4">
        <div className="flex items-center gap-1">
          {(
            [
              { id: 'cards', label: `Reference Cards (${visibleCards.length})` },
              {
                id: 'profiles',
                label: `Visual Identity Profiles (${profiles.length})`,
              },
              ...(advancedToolsEnabled ? [{ id: 'packs' as const, label: `Reference Packs (${packs.length})` }] : []),
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setSubTab(t.id)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${
                subTab === t.id
                  ? 'bg-[#282A2C] text-[#F1F3F4]'
                  : 'text-[#9AA0A6] hover:bg-[#1B1C1E] hover:text-[#E3E3E3]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1.5">
          {subTab === 'cards' && (
            <Button
              variant="outline"
              size="sm"
              onClick={handleCopyAllPrompts}
              disabled={visibleCards.length === 0}
            >
              <Copy className="h-3.5 w-3.5" />
              <span>{copiedId === 'all' ? 'Copied all' : 'Copy all'}</span>
            </Button>
          )}
          <Button
            variant="ghost"
            size="sm"
            onClick={() =>
              onAskDramora(
                'Create a 16:9 multi-view character sheet reference card for our lead.'
              )
            }
          >
            <Sparkles className="h-3.5 w-3.5 text-[#A8C7FA]" />
            <span>Ask Dramora</span>
          </Button>
          <Button size="sm" onClick={() => setShowCreateCard(true)}>
            <Plus className="h-3.5 w-3.5" />
            <span>New Reference Card</span>
          </Button>
        </div>
      </div>

      {/* Dismissible Profile Consistency Suggestion (Item 31) */}
      {!dismissedProfileSuggestion &&
        characterEntitiesWithoutProfile.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#A8C7FA]/25 bg-[#19202B] px-4 py-3 text-xs">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-[#A8C7FA] shrink-0" />
              <span className="text-[#E3E3E3]">
                A profile would improve consistency for{' '}
                <strong>{characterEntitiesWithoutProfile[0].name}</strong> across
                multiple shots and prompts.
              </span>
            </div>
            <div className="flex items-center gap-2">
              <Button
                size="sm"
                onClick={() => {
                  setSubTab('profiles');
                  setNewProfileEntityId(characterEntitiesWithoutProfile[0].id);
                  setNewProfileName(
                    `${characterEntitiesWithoutProfile[0].name} — Visual Identity Profile`
                  );
                }}
              >
                Create Profile
              </Button>
              <button
                type="button"
                aria-label="Dismiss profile suggestion"
                onClick={() => setDismissedProfileSuggestion(true)}
                className="flex h-7 w-7 items-center justify-center rounded-full text-[#9AA0A6] hover:bg-white/10"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        )}

      {/* TAB 1: Reference Cards */}
      {subTab === 'cards' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-1">
              {(['all', 'IMAGE', 'VIDEO'] as const).map((k) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setTypeFilter(k)}
                  className={`rounded-full px-3 py-1 text-[11px] font-medium ${
                    typeFilter === k
                      ? 'bg-[#282A2C] text-[#F1F3F4]'
                      : 'text-[#80868B] hover:text-[#E3E3E3]'
                  }`}
                >
                  {k === 'all' ? 'All Media' : k}
                </button>
              ))}
            </div>

            <label className="inline-flex items-center gap-1.5 text-xs text-[#80868B] cursor-pointer">
              <input
                type="checkbox"
                checked={showArchived}
                onChange={(e) => setShowArchived(e.target.checked)}
                className="rounded border-white/20 bg-[#1B1C1E]"
              />
              <span>Show archived</span>
            </label>
          </div>

          <p className="text-[11px] text-[#80868B]">
            Dramora prepares prompt specifications and visual anchors; external
            platforms render all images and video.
          </p>

          {/* Uniform Grid — aspect-ratio label never changes card dimensions */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {visibleCards.map((card) => {
              const linkedEntity = entities.find((e) => e.id === card.entity_id);
              return (
                <div
                  key={card.id}
                  className="group relative flex flex-col justify-between rounded-2xl border border-white/[0.08] bg-[#18191B] p-4 transition-colors hover:border-[#A8C7FA]/40 min-h-[250px]"
                >
                  {/* Top Badges: Media Kind + Always-visible Aspect Ratio + Mobile Menu */}
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <Badge
                          variant={
                            card.mediaKind === 'VIDEO' ? 'accent' : 'default'
                          }
                        >
                          {card.mediaKind}
                        </Badge>
                        <Badge variant="outline" className="tabular-nums">
                          {card.aspectRatio}
                        </Badge>
                      </div>

                      <div className="flex items-center gap-1">
                        {/* Desktop Hover Quick-Copy */}
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleCopyPrompt(card);
                          }}
                          aria-label={`Copy prompt for ${card.title}`}
                          title="Quick copy prompt"
                          className="hidden md:inline-flex h-7 w-7 items-center justify-center rounded-full text-[#9AA0A6] opacity-0 group-hover:opacity-100 focus:opacity-100 hover:bg-[#282A2C] hover:text-[#F1F3F4] transition-opacity"
                        >
                          {copiedId === card.id ? (
                            <Check className="h-3.5 w-3.5 text-[#81C995]" />
                          ) : (
                            <Copy className="h-3.5 w-3.5" />
                          )}
                        </button>

                        {/* Mobile Three-Dot Menu */}
                        <div className="relative md:hidden">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setMobileMenuId((prev) =>
                                prev === card.id ? null : card.id
                              );
                            }}
                            aria-label={`Card actions for ${card.title}`}
                            className="flex h-8 w-8 items-center justify-center rounded-full text-[#9AA0A6] hover:bg-[#282A2C]"
                          >
                            <MoreVertical className="h-4 w-4" />
                          </button>
                          {mobileMenuId === card.id && (
                            <div className="absolute right-0 z-20 mt-1 w-36 rounded-xl border border-white/10 bg-[#1B1C1E] p-1 text-xs shadow-xl">
                              <button
                                type="button"
                                onClick={() => {
                                  handleCopyPrompt(card);
                                  setMobileMenuId(null);
                                }}
                                className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left hover:bg-[#282A2C]"
                              >
                                Copy prompt
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedCardId(card.id);
                                  setMobileMenuId(null);
                                }}
                                className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left hover:bg-[#282A2C]"
                              >
                                Open
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingCard(card);
                                  setMobileMenuId(null);
                                }}
                                className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left hover:bg-[#282A2C]"
                              >
                                Edit
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  onUpdateCard({ ...card, status: 'Archived' });
                                  setMobileMenuId(null);
                                }}
                                className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-[#F2B8B5] hover:bg-[#331B1E]"
                              >
                                Archive
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Text / Gradient Placeholder Frame (or explicitly labeled external ref URL) */}
                    <button
                      type="button"
                      onClick={() => setSelectedCardId(card.id)}
                      className="w-full text-left space-y-2 focus:outline-none"
                    >
                      {card.externalReferenceUrl ? (
                        <div className="overflow-hidden rounded-xl border border-white/10 bg-[#131314]">
                          <img
                            src={card.externalReferenceUrl}
                            alt={card.title}
                            referrerPolicy="no-referrer"
                            className="h-24 w-full object-cover"
                          />
                          <p className="px-2 py-1 text-[10px] text-[#F4C46D] bg-[#1D1912]">
                            External reference – not hosted by Dramora
                          </p>
                        </div>
                      ) : (
                        <div className="flex h-24 w-full flex-col justify-between rounded-xl border border-white/[0.06] bg-gradient-to-br from-[#232730] via-[#191B20] to-[#131314] p-3">
                          <span className="text-[10px] font-mono text-[#80868B]">
                            {CARD_TYPE_LABELS[card.cardType]} · Prompt Spec
                          </span>
                          <p className="line-clamp-2 text-[11px] text-[#C4C7C5]">
                            {card.previewSummary}
                          </p>
                        </div>
                      )}

                      <h3 className="font-display text-sm font-semibold text-[#F1F3F4] group-hover:text-[#A8C7FA] transition-colors">
                        {card.title}
                      </h3>
                    </button>
                  </div>

                  {/* Card Footer */}
                  <div className="mt-3 space-y-2 border-t border-white/[0.06] pt-2.5 text-[11px]">
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-[#80868B]">
                        {linkedEntity ? linkedEntity.name : card.lighting}
                      </span>
                      <Badge
                        variant={
                          card.status === 'Approved'
                            ? 'success'
                            : card.status === 'Awaiting approval'
                            ? 'accent'
                            : card.status === 'Needs revision'
                            ? 'warning'
                            : 'default'
                        }
                      >
                        {card.status}
                      </Badge>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 2: Visual Identity Profiles */}
      {subTab === 'profiles' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="lg:col-span-7 divide-y divide-white/[0.06] border-t border-white/[0.06]">
            {profiles.map((prof) => {
              const ent = entities.find((e) => e.id === prof.entity_id);
              return (
                <div key={prof.id} className="py-4 space-y-2">
                  <div className="flex items-center justify-between">
                    <h3 className="font-display text-sm font-semibold text-[#F1F3F4]">
                      {prof.name}
                    </h3>
                    <Badge
                      variant={
                        prof.status === 'Approved' ? 'success' : 'default'
                      }
                    >
                      {prof.status}
                    </Badge>
                  </div>
                  {ent && (
                    <p className="text-xs text-[#80868B]">
                      Entity: {ent.name} ({ent.type})
                    </p>
                  )}
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 text-xs pt-1">
                    <div className="rounded-xl bg-[#18191B] p-3 space-y-1">
                      <p className="font-medium text-[#A8C7FA]">
                        Stable Traits
                      </p>
                      <ul className="list-disc pl-4 text-[#C4C7C5] space-y-0.5">
                        {prof.stableTraits.map((t, i) => (
                          <li key={i}>{t}</li>
                        ))}
                      </ul>
                    </div>
                    <div className="rounded-xl bg-[#18191B] p-3 space-y-1">
                      <p className="font-medium text-[#9AA0A6]">
                        Variable Traits
                      </p>
                      <ul className="list-disc pl-4 text-[#9AA0A6] space-y-0.5">
                        {prof.variableTraits.map((t, i) => (
                          <li key={i}>{t}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!newProfileName.trim() || !newProfileEntityId) return;
              onCreateProfile({
                id: uid('vip'),
                project_id: projectId,
                entity_id: newProfileEntityId,
                name: newProfileName.trim(),
                stableTraits: newStableTraits
                  .split('\n')
                  .map((s) => s.trim())
                  .filter(Boolean),
                variableTraits: newVariableTraits
                  .split('\n')
                  .map((s) => s.trim())
                  .filter(Boolean),
                linkedCardIds: cards
                  .filter((c) => c.entity_id === newProfileEntityId)
                  .map((c) => c.id),
                status: 'Draft',
              });
              setNewProfileName('');
              setNewStableTraits('');
              setNewVariableTraits('');
            }}
            className="lg:col-span-5 rounded-2xl border border-white/10 bg-[#18191B] p-4 space-y-3 h-fit"
          >
            <h3 className="font-display text-sm font-semibold text-[#F1F3F4]">
              New Visual Identity Profile
            </h3>
            <Select
              value={newProfileEntityId}
              onChange={(e) => setNewProfileEntityId(e.target.value)}
              aria-label="Entity for visual profile"
              className="w-full"
            >
              <option value="">Select entity...</option>
              {entities.map((ent) => (
                <option key={ent.id} value={ent.id}>
                  {ent.name} ({ent.type})
                </option>
              ))}
            </Select>
            <Input
              value={newProfileName}
              onChange={(e) => setNewProfileName(e.target.value)}
              placeholder="Profile name"
              aria-label="Profile name"
            />
            <Textarea
              rows={2}
              value={newStableTraits}
              onChange={(e) => setNewStableTraits(e.target.value)}
              placeholder="Stable traits (one per line)"
              aria-label="Stable traits"
            />
            <Textarea
              rows={2}
              value={newVariableTraits}
              onChange={(e) => setNewVariableTraits(e.target.value)}
              placeholder="Variable traits (one per line)"
              aria-label="Variable traits"
            />
            <Button type="submit" size="sm" className="w-full">
              Save Identity Profile
            </Button>
          </form>
        </div>
      )}

      {/* TAB 3: Production Reference Packs */}
      {subTab === 'packs' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <form
            onSubmit={handleBuildPack}
            className="lg:col-span-5 rounded-2xl border border-white/10 bg-[#18191B] p-4 space-y-3 h-fit"
          >
            <div className="flex items-center gap-2">
              <Package className="h-4 w-4 text-[#A8C7FA]" />
              <h3 className="font-display text-sm font-semibold text-[#F1F3F4]">
                Assemble Production Reference Pack
              </h3>
            </div>
            <Input
              value={packTitle}
              onChange={(e) => setPackTitle(e.target.value)}
              placeholder="Pack title (optional)"
              aria-label="Pack title"
            />
            <Select
              value={packScope}
              onChange={(e) => {
                const next = e.target.value as ProductionPack['scope'];
                setPackScope(next);
                if (next === 'scene') setPackTargetId(scenes[0]?.id ?? '');
                if (next === 'entities') setPackTargetId(entities[0]?.id ?? '');
              }}
              aria-label="Pack scope"
              className="w-full"
            >
              <option value="project">Scope: Whole Project</option>
              <option value="scene">Scope: Scene / Sequence</option>
              <option value="entities">Scope: Selected Entity</option>
            </Select>

            {packScope === 'scene' && (
              <Select
                value={packTargetId}
                onChange={(e) => setPackTargetId(e.target.value)}
                aria-label="Select scene for pack"
                className="w-full"
              >
                {scenes.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.title}
                  </option>
                ))}
              </Select>
            )}

            {packScope === 'entities' && (
              <Select
                value={packTargetId}
                onChange={(e) => setPackTargetId(e.target.value)}
                aria-label="Select entity for pack"
                className="w-full"
              >
                {entities.map((ent) => (
                  <option key={ent.id} value={ent.id}>
                    {ent.name} ({ent.type})
                  </option>
                ))}
              </Select>
            )}

            <Button type="submit" size="sm" className="w-full">
              Build Reference Pack
            </Button>
          </form>

          <div className="lg:col-span-7 divide-y divide-white/[0.06] border-t border-white/[0.06]">
            {packs.map((pack) => (
              <div key={pack.id} className="py-4 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="font-display text-sm font-semibold text-[#F1F3F4]">
                      {pack.title}
                    </h3>
                    <p className="text-xs text-[#80868B] tabular-nums">
                      Scope: {pack.scope} · {pack.includedCardIds.length} cards ·{' '}
                      {pack.created_at}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => exportPackMarkdown(pack)}
                    >
                      <Download className="h-3.5 w-3.5" />
                      <span>Markdown</span>
                    </Button>
                    <Button size="sm" onClick={() => exportPackZip(pack)}>
                      <FolderArchive className="h-3.5 w-3.5" />
                      <span>Export ZIP</span>
                    </Button>
                  </div>
                </div>

                {pack.missingWarnings.length > 0 && (
                  <div className="rounded-xl border border-[#F4C46D]/25 bg-[#252015] p-3 text-xs text-[#F4C46D] space-y-1">
                    {pack.missingWarnings.map((w, idx) => (
                      <p key={idx}>Warning: {w}</p>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Card Full Detail Modal */}
      <Dialog
        open={Boolean(activeCard)}
        onOpenChange={(next) => !next && setSelectedCardId(null)}
      >
        <DialogContent
          onClose={() => setSelectedCardId(null)}
          className="max-w-2xl"
        >
          {activeCard && (
            <div className="space-y-4">
              <DialogHeader>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge
                    variant={
                      activeCard.mediaKind === 'VIDEO' ? 'accent' : 'default'
                    }
                  >
                    {activeCard.mediaKind}
                  </Badge>
                  <Badge variant="outline">{activeCard.aspectRatio}</Badge>
                  <Badge>{activeCard.status}</Badge>
                  <Badge variant="outline">{activeCard.provenance}</Badge>
                </div>
                <DialogTitle className="pt-1">{activeCard.title}</DialogTitle>
                <DialogDescription>
                  {CARD_TYPE_LABELS[activeCard.cardType]} · ID: {activeCard.id}
                </DialogDescription>
              </DialogHeader>

              {activeCard.externalReferenceUrl && (
                <div className="rounded-xl border border-white/10 bg-[#131314] overflow-hidden">
                  <img
                    src={activeCard.externalReferenceUrl}
                    alt={activeCard.title}
                    referrerPolicy="no-referrer"
                    className="max-h-56 w-full object-cover"
                  />
                  <div className="flex items-center justify-between px-3 py-1.5 text-[11px] text-[#F4C46D] bg-[#1D1912]">
                    <span>External reference – not hosted by Dramora</span>
                    <a
                      href={activeCard.externalReferenceUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 underline"
                    >
                      <span>Source</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                </div>
              )}

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-[#9AA0A6]">
                    General Prompt
                  </span>
                  <button
                    type="button"
                    onClick={() => handleCopyPrompt(activeCard)}
                    className="inline-flex items-center gap-1 text-xs text-[#A8C7FA] hover:underline"
                  >
                    <Copy className="h-3 w-3" />
                    <span>
                      {copiedId === activeCard.id ? 'Copied' : 'Copy prompt'}
                    </span>
                  </button>
                </div>
                <div className="rounded-xl bg-[#131314] p-3 font-mono text-xs text-[#E3E3E3] leading-relaxed">
                  {activeCard.generalPrompt}
                </div>
                <p className="text-xs text-[#9AA0A6]">
                  <span className="text-[#80868B]">Negative prompt:</span>{' '}
                  {activeCard.negativePrompt}
                </p>
              </div>

              {activeCard.characterSheetSpec && (
                <div className="rounded-xl border border-white/[0.08] bg-[#131314] p-3 text-xs space-y-1.5">
                  <p className="font-medium text-[#A8C7FA]">
                    16:9 Character Sheet Specification
                  </p>
                  <p className="text-[#C4C7C5]">
                    Views: {activeCard.characterSheetSpec.views.join(' · ')}
                  </p>
                  <p className="text-[#C4C7C5]">
                    Expressions:{' '}
                    {activeCard.characterSheetSpec.expressions.join(', ')}
                  </p>
                  <p className="text-[#9AA0A6]">
                    Features:{' '}
                    {activeCard.characterSheetSpec.distinguishingFeatures}
                  </p>
                  <p className="text-[#9AA0A6]">
                    Wardrobe & Accessories:{' '}
                    {activeCard.characterSheetSpec.clothingAndAccessories}
                  </p>
                </div>
              )}

              {activeCard.videoSpec && (
                <div className="rounded-xl border border-white/[0.08] bg-[#131314] p-3 text-xs space-y-1">
                  <p className="font-medium text-[#A8C7FA]">
                    Video Prompt Schema ({activeCard.videoSpec.durationSec}s)
                  </p>
                  <p className="text-[#C4C7C5]">
                    Motion: {activeCard.videoSpec.motion}
                  </p>
                  <p className="text-[#C4C7C5]">
                    Action: {activeCard.videoSpec.action}
                  </p>
                  <p className="text-[#C4C7C5]">
                    Camera: {activeCard.videoSpec.cameraMovement}
                  </p>
                  <p className="text-[#9AA0A6]">
                    Start → End: {activeCard.videoSpec.startState} →{' '}
                    {activeCard.videoSpec.endState}
                  </p>
                </div>
              )}

              {/* Prompt Revision History + Restore */}
              {activeCard.promptHistory.length > 0 && (
                <div className="space-y-2 border-t border-white/[0.06] pt-3">
                  <div className="flex items-center gap-1.5 text-xs font-medium text-[#9AA0A6]">
                    <History className="h-3.5 w-3.5" />
                    <span>
                      Prompt History ({activeCard.promptHistory.length})
                    </span>
                  </div>
                  <div className="space-y-2 max-h-36 overflow-y-auto">
                    {activeCard.promptHistory.map((rev) => (
                      <div
                        key={rev.id}
                        className="flex items-start justify-between gap-2 rounded-xl bg-[#131314] p-2.5 text-[11px]"
                      >
                        <div className="min-w-0">
                          <p className="text-[#80868B] tabular-nums">
                            {rev.author} · {rev.timestamp} · {rev.notes}
                          </p>
                          <p className="truncate text-[#C4C7C5]">
                            {rev.generalPrompt}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            handleSaveCardEdits({
                              ...activeCard,
                              generalPrompt: rev.generalPrompt,
                              negativePrompt: rev.negativePrompt,
                            })
                          }
                          className="inline-flex shrink-0 items-center gap-1 text-[#A8C7FA] hover:underline"
                        >
                          <RotateCcw className="h-3 w-3" />
                          <span>Restore</span>
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.06] pt-4">
                <div className="flex items-center gap-2">
                  <Select
                    value={activeCard.status}
                    onChange={(e) =>
                      onUpdateCard({
                        ...activeCard,
                        status: e.target.value as ReferenceCardStatus,
                        updated_at: 'Just now',
                      })
                    }
                    aria-label="Card approval status"
                  >
                    {STATUS_OPTIONS.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </Select>
                </div>

                <div className="flex items-center gap-1.5">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setEditingCard(activeCard);
                      setSelectedCardId(null);
                    }}
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                    <span>Edit</span>
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      onUpdateCard({ ...activeCard, status: 'Archived' });
                      setSelectedCardId(null);
                    }}
                  >
                    <Archive className="h-3.5 w-3.5" />
                    <span>Archive</span>
                  </Button>
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Create Card Dialog */}
      <Dialog open={showCreateCard} onOpenChange={setShowCreateCard}>
        <DialogContent
          onClose={() => setShowCreateCard(false)}
          className="max-w-lg"
        >
          <DialogHeader>
            <DialogTitle>New Visual Reference Card</DialogTitle>
            <DialogDescription>
              Character sheets default to 16:9 multi-view landscape turnarounds.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSaveNewCard} className="mt-4 space-y-3">
            <Input
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="Title (e.g. ELIAS – CHARACTER SHEET)"
              aria-label="Reference card title"
            />
            <div className="grid grid-cols-2 gap-2">
              <Select
                value={newType}
                onChange={(e) => {
                  const t = e.target.value as ReferenceCardType;
                  setNewType(t);
                  if (t === 'character_sheet') setNewAspect('16:9');
                }}
                aria-label="Reference card type"
              >
                {Object.entries(CARD_TYPE_LABELS).map(([k, label]) => (
                  <option key={k} value={k}>
                    {label}
                  </option>
                ))}
              </Select>
              <Select
                value={newType === 'character_sheet' ? '16:9' : newAspect}
                disabled={newType === 'character_sheet'}
                onChange={(e) =>
                  setNewAspect(e.target.value as AspectRatioPreset)
                }
                aria-label="Card aspect ratio"
              >
                {ASPECT_OPTIONS.map((a) => (
                  <option key={a} value={a}>
                    {a}
                  </option>
                ))}
              </Select>
            </div>
            <Select
              value={newEntityId}
              onChange={(e) => setNewEntityId(e.target.value)}
              aria-label="Linked entity"
              className="w-full"
            >
              <option value="">No linked entity</option>
              {entities.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.name} ({e.type})
                </option>
              ))}
            </Select>
            <Textarea
              rows={3}
              value={newPrompt}
              onChange={(e) => setNewPrompt(e.target.value)}
              placeholder="General prompt text..."
              aria-label="General prompt"
            />
            <Input
              value={newNeg}
              onChange={(e) => setNewNeg(e.target.value)}
              placeholder="Negative prompt (optional)"
              aria-label="Negative prompt"
            />
            <Input
              value={newExternalUrl}
              onChange={(e) => setNewExternalUrl(e.target.value)}
              placeholder="Optional external image URL (not hosted by Dramora)"
              aria-label="External reference URL"
            />
            <div className="flex justify-end gap-2 pt-2">
              <Button
                variant="ghost"
                onClick={() => setShowCreateCard(false)}
              >
                Cancel
              </Button>
              <Button type="submit">Create Card</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Edit Card Dialog */}
      <Dialog
        open={Boolean(editingCard)}
        onOpenChange={(next) => !next && setEditingCard(null)}
      >
        <DialogContent
          onClose={() => setEditingCard(null)}
          className="max-w-lg"
        >
          {editingCard && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSaveCardEdits(editingCard);
              }}
              className="space-y-3"
            >
              <DialogHeader>
                <DialogTitle>Edit Reference Card</DialogTitle>
              </DialogHeader>
              <Input
                value={editingCard.title}
                onChange={(e) =>
                  setEditingCard({ ...editingCard, title: e.target.value })
                }
                aria-label="Edit card title"
              />
              <Textarea
                rows={4}
                value={editingCard.generalPrompt}
                onChange={(e) =>
                  setEditingCard({
                    ...editingCard,
                    generalPrompt: e.target.value,
                  })
                }
                aria-label="Edit general prompt"
              />
              <Input
                value={editingCard.negativePrompt}
                onChange={(e) =>
                  setEditingCard({
                    ...editingCard,
                    negativePrompt: e.target.value,
                  })
                }
                aria-label="Edit negative prompt"
              />
              <Input
                value={editingCard.externalReferenceUrl ?? ''}
                onChange={(e) =>
                  setEditingCard({
                    ...editingCard,
                    externalReferenceUrl: e.target.value || undefined,
                  })
                }
                placeholder="Optional external reference URL"
                aria-label="Edit external reference URL"
              />
              <div className="flex justify-end gap-2 pt-2">
                <Button variant="ghost" onClick={() => setEditingCard(null)}>
                  Cancel
                </Button>
                <Button type="submit">Save Changes</Button>
              </div>
            </form>
          )}
        </DialogContent>
      </Dialog>

      {/* Dependency / Impact Review Dialog */}
      <Dialog
        open={Boolean(impactReport)}
        onOpenChange={(next) => !next && setImpactReport(null)}
      >
        <DialogContent
          onClose={() => setImpactReport(null)}
          className="max-w-md"
        >
          {impactReport && (
            <div className="space-y-4 text-xs">
              <DialogHeader>
                <div className="flex items-center gap-2 text-[#F4C46D]">
                  <AlertTriangle className="h-4 w-4" />
                  <span>Dependency & Impact Review</span>
                </div>
                <DialogTitle>{impactReport.sourceLabel}</DialogTitle>
                <DialogDescription>
                  Updating an approved reference affects these linked items.
                </DialogDescription>
              </DialogHeader>
              <ul className="space-y-1 text-[#C4C7C5]">
                <li>Affected scenes: {impactReport.affectedScenes.length}</li>
                <li>Affected shots: {impactReport.affectedShots.length}</li>
                <li>
                  Affected reference packs: {impactReport.affectedPacks.length}
                </li>
              </ul>
              <Button className="w-full" onClick={() => setImpactReport(null)}>
                Acknowledge & Keep Controlled Sync
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};
