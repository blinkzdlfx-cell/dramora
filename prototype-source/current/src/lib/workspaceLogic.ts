import type {
  EntityRecord,
  ProductionPack,
  Project,
  ReferenceCard,
  SceneRecord,
  ShotRecord,
  StudioType,
  VersionEntry,
} from '../types';

export interface Coordinates {
  x: number;
  y: number;
}

export function clampViewportPosition(
  x: number,
  y: number,
  elementWidth: number,
  elementHeight: number,
  viewportWidth: number,
  viewportHeight: number,
  margin = 16
): Coordinates {
  const maxX = Math.max(margin, viewportWidth - elementWidth - margin);
  const maxY = Math.max(margin, viewportHeight - elementHeight - margin);
  return {
    x: Math.round(Math.min(Math.max(margin, x), maxX)),
    y: Math.round(Math.min(Math.max(margin, y), maxY)),
  };
}

export function restoreVersionNonDestructive(
  versions: VersionEntry[],
  targetVersionId: string,
  timestampLabel: string,
  authorName = 'Maya Lin'
): { versions: VersionEntry[]; restoredEntry: VersionEntry | null } {
  const target = versions.find((v) => v.id === targetVersionId);
  if (!target) {
    return { versions, restoredEntry: null };
  }

  const restoredEntry: VersionEntry = {
    id: `ver-restore-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
    project_id: target.project_id,
    targetKind: target.targetKind,
    targetId: target.targetId,
    label: `Restored: ${target.label}`,
    kind: 'Restored',
    timestamp: timestampLabel,
    author: authorName,
    description: `Non-destructive restoration of "${target.label}" (${target.timestamp}). Newer checkpoints remain preserved.`,
    snapshotJson: target.snapshotJson,
    snapshotLines: [...target.snapshotLines],
  };

  return {
    versions: [restoredEntry, ...versions],
    restoredEntry,
  };
}

export function filterProjects(
  projects: Project[],
  query: string,
  studioFilter: 'all' | StudioType,
  includeArchived = false
): Project[] {
  const normalized = query.trim().toLowerCase();
  return projects.filter((project) => {
    if (!includeArchived && project.status === 'archived') return false;
    const matchesStudio =
      studioFilter === 'all' || project.studio === studioFilter;
    if (!matchesStudio) return false;
    if (!normalized) return true;
    return (
      project.title.toLowerCase().includes(normalized) ||
      project.description.toLowerCase().includes(normalized) ||
      project.stage.toLowerCase().includes(normalized)
    );
  });
}

export interface ImpactReport {
  sourceLabel: string;
  affectedCards: ReferenceCard[];
  affectedScenes: SceneRecord[];
  affectedShots: ShotRecord[];
  affectedPacks: ProductionPack[];
}

export function computeDependencyImpact(
  sourceId: string,
  sourceLabel: string,
  cards: ReferenceCard[],
  scenes: SceneRecord[],
  shots: ShotRecord[],
  packs: ProductionPack[]
): ImpactReport {
  const affectedCards = cards.filter(
    (c) =>
      c.entity_id === sourceId ||
      c.scene_id === sourceId ||
      c.shot_id === sourceId ||
      c.dependencies.includes(sourceId)
  );
  const affectedScenes = scenes.filter(
    (s) =>
      s.entity_ids.includes(sourceId) ||
      s.reference_card_ids.includes(sourceId) ||
      s.id === sourceId
  );
  const affectedShots = shots.filter(
    (sh) =>
      sh.reference_card_ids.includes(sourceId) || sh.scene_id === sourceId
  );
  const affectedPacks = packs.filter(
    (pk) =>
      pk.target_ids.includes(sourceId) ||
      pk.includedCardIds.includes(sourceId)
  );

  return {
    sourceLabel,
    affectedCards,
    affectedScenes,
    affectedShots,
    affectedPacks,
  };
}

export function findPossibleDuplicateEntity(
  candidateName: string,
  candidateType: EntityRecord['type'],
  existing: EntityRecord[],
  ignoreId?: string
): EntityRecord | null {
  const norm = candidateName.trim().toLowerCase();
  if (norm.length < 3) return null;
  for (const item of existing) {
    if (ignoreId && item.id === ignoreId) continue;
    if (item.type !== candidateType) continue;
    const itemNorm = item.name.trim().toLowerCase();
    if (
      itemNorm === norm ||
      itemNorm.includes(norm) ||
      norm.includes(itemNorm)
    ) {
      return item;
    }
  }
  return null;
}

export function computePackMissingWarnings(
  scope: ProductionPack['scope'],
  targetIds: string[],
  cards: ReferenceCard[],
  entities: EntityRecord[],
  scenes: SceneRecord[]
): { includedCards: ReferenceCard[]; warnings: string[] } {
  let includedCards: ReferenceCard[] = [];
  const warnings: string[] = [];

  if (scope === 'project') {
    includedCards = cards.filter((c) => c.status !== 'Archived');
    for (const ent of entities) {
      if (ent.canonStatus === 'Canon') {
        const hasCard = includedCards.some((c) => c.entity_id === ent.id);
        if (!hasCard) {
          warnings.push(`Missing approved reference card for ${ent.type} "${ent.name}".`);
        }
      }
    }
  } else if (scope === 'scene') {
    const targetSet = new Set(targetIds);
    const matchingScenes = scenes.filter((s) => targetSet.has(s.id));
    includedCards = cards.filter(
      (c) =>
        c.status !== 'Archived' &&
        ((c.scene_id && targetSet.has(c.scene_id)) ||
          matchingScenes.some((sc) => sc.entity_ids.includes(c.entity_id ?? '')))
    );
    for (const sc of matchingScenes) {
      if (includedCards.length === 0) {
        warnings.push(`Scene "${sc.title}" currently has no linked visual reference cards.`);
      }
      for (const eid of sc.entity_ids) {
        const ent = entities.find((e) => e.id === eid);
        if (ent && !includedCards.some((c) => c.entity_id === eid)) {
          warnings.push(`Entity "${ent.name}" in "${sc.title}" lacks a reference card.`);
        }
      }
    }
  } else {
    const targetSet = new Set(targetIds);
    includedCards = cards.filter(
      (c) => c.status !== 'Archived' && c.entity_id && targetSet.has(c.entity_id)
    );
    for (const eid of targetIds) {
      const ent = entities.find((e) => e.id === eid);
      if (ent && !includedCards.some((c) => c.entity_id === eid)) {
        warnings.push(`Selected entity "${ent.name}" has no reference card yet.`);
      }
    }
  }

  for (const card of includedCards) {
    if (card.status !== 'Approved') {
      warnings.push(`Card "${card.title}" is currently marked "${card.status}" (not yet Approved).`);
    }
  }

  return { includedCards, warnings };
}
