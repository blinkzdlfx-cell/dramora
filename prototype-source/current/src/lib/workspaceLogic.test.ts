import test from 'node:test';
import assert from 'node:assert/strict';
import {
  clampViewportPosition,
  computeDependencyImpact,
  computePackMissingWarnings,
  filterProjects,
  findPossibleDuplicateEntity,
  restoreVersionNonDestructive,
} from './workspaceLogic';
import { computeLineDiff, computeTextDiff } from './diff';
import {
  getDerivedSceneCode,
  getDerivedShotCode,
  moveItemStep,
  reorderById,
} from './ordering';
import {
  exportScreenplayJsonToFountain,
  parseFountainToScreenplayJson,
} from './fountain';
import { buildZipBytes } from './zipExport';
import type {
  EntityRecord,
  ProductionPack,
  Project,
  ReferenceCard,
  SceneRecord,
  ShotRecord,
  VersionEntry,
} from '../types';

test('clampViewportPosition keeps floating bubble inside viewport margins', () => {
  assert.deepEqual(
    clampViewportPosition(-40, -10, 140, 48, 1440, 900, 16),
    { x: 16, y: 16 }
  );
  assert.deepEqual(
    clampViewportPosition(1500, 920, 140, 48, 1440, 900, 16),
    { x: 1284, y: 836 }
  );
  assert.deepEqual(
    clampViewportPosition(400, 300, 140, 48, 1440, 900, 16),
    { x: 400, y: 300 }
  );
});

test('computeLineDiff and computeTextDiff identify added, removed, and unchanged lines', () => {
  const older = [
    'EXT. PLAZA - NIGHT',
    'Rain falls on stone.',
    'Elena checks her watch.',
  ];
  const newer = [
    'EXT. PLAZA - NIGHT',
    'Heavy rain falls on wet cobblestones.',
    'Elena checks her watch.',
    'A tram bell rings.',
  ];
  const diff = computeLineDiff(older, newer);
  assert.equal(
    diff.some((d) => d.type === 'unchanged' && d.text === 'EXT. PLAZA - NIGHT'),
    true
  );
  assert.equal(
    diff.some((d) => d.type === 'removed' && d.text === 'Rain falls on stone.'),
    true
  );
  assert.equal(
    diff.some(
      (d) =>
        d.type === 'added' &&
        d.text === 'Heavy rain falls on wet cobblestones.'
    ),
    true
  );
  assert.equal(
    diff.some((d) => d.type === 'added' && d.text === 'A tram bell rings.'),
    true
  );

  const textDiff = computeTextDiff('Line 1\nLine 2', 'Line 1\nLine 3');
  assert.equal(textDiff.some((d) => d.type === 'removed' && d.text === 'Line 2'), true);
  assert.equal(textDiff.some((d) => d.type === 'added' && d.text === 'Line 3'), true);
});

test('restoreVersionNonDestructive appends a checkpoint without deleting newer versions', () => {
  const initialVersions: VersionEntry[] = [
    {
      id: 'v2',
      project_id: 'p1',
      targetKind: 'document',
      targetId: 'd1',
      label: 'Current Draft',
      kind: 'Autosaved working draft',
      timestamp: 'Today, 13:10',
      author: 'Maya Lin',
      description: 'Updated shot list',
      snapshotJson: {},
      snapshotLines: ['Line A', 'Line B (edited)'],
    },
    {
      id: 'v1',
      project_id: 'p1',
      targetKind: 'document',
      targetId: 'd1',
      label: 'Locked Beat Sheet',
      kind: 'Named version',
      timestamp: 'Yesterday, 18:40',
      author: 'Maya Lin',
      description: 'Initial structure',
      snapshotJson: {},
      snapshotLines: ['Line A', 'Line B'],
    },
  ];

  const { versions, restoredEntry } = restoreVersionNonDestructive(
    initialVersions,
    'v1',
    'Today, 13:45'
  );

  assert.equal(versions.length, 3);
  assert.ok(restoredEntry);
  assert.equal(restoredEntry.kind, 'Restored');
  assert.deepEqual(restoredEntry.snapshotLines, ['Line A', 'Line B']);
  assert.equal(versions[1].id, 'v2');
  assert.equal(versions[2].id, 'v1');
});

test('ordering utilities preserve stable IDs and derive display numbers', () => {
  assert.equal(getDerivedSceneCode(0), 'SC-01');
  assert.equal(getDerivedShotCode(1, 2), '02C');

  const items = [{ id: 'a' }, { id: 'b' }, { id: 'c' }];
  const reordered = reorderById(items, 'c', 'a');
  assert.deepEqual(
    reordered.map((x) => x.id),
    ['c', 'a', 'b']
  );

  const stepped = moveItemStep(reordered, 'a', 1);
  assert.deepEqual(
    stepped.map((x) => x.id),
    ['c', 'b', 'a']
  );
});

test('Fountain parser and exporter round-trip screenplay elements and emit conversion report', () => {
  const sample = [
    'INT. ARCHIVE - NIGHT',
    '',
    'Rain taps the skylight.',
    '',
    'ELENA',
    '(quietly)',
    'The reel was never indexed.',
    '',
    '/* Boneyard note */',
    '> CUT TO:',
  ].join('\n');

  const { doc, report: importReport } = parseFountainToScreenplayJson(sample);
  assert.equal(doc.content?.[0]?.type, 'sceneHeading');
  assert.equal(doc.content?.[1]?.type, 'action');
  assert.equal(doc.content?.[2]?.type, 'character');
  assert.equal(doc.content?.[3]?.type, 'parenthetical');
  assert.equal(doc.content?.[4]?.type, 'dialogue');
  assert.equal(doc.content?.[5]?.type, 'transition');
  assert.equal(importReport.unsupportedFeatures.length, 1);

  const { fountain, report: exportReport } = exportScreenplayJsonToFountain(doc);
  assert.match(fountain, /INT\. ARCHIVE - NIGHT/);
  assert.match(fountain, /ELENA/);
  assert.match(fountain, /\(quietly\)/);
  assert.match(fountain, /> CUT TO:/);
  assert.equal(exportReport.format, 'Fountain');
});

test('buildZipBytes creates a valid PK zip archive', () => {
  const bytes = buildZipBytes([
    { name: 'README.md', content: '# Reference Pack\n' },
    { name: 'prompts/card-1.txt', content: '35mm anamorphic establishing shot' },
  ]);
  assert.equal(bytes[0], 0x50); // P
  assert.equal(bytes[1], 0x4b); // K
  assert.equal(bytes[2], 0x03);
  assert.equal(bytes[3], 0x04);
  const tailSignatureIndex = bytes.length - 22;
  assert.equal(bytes[tailSignatureIndex], 0x50);
  assert.equal(bytes[tailSignatureIndex + 1], 0x4b);
  assert.equal(bytes[tailSignatureIndex + 2], 0x05);
  assert.equal(bytes[tailSignatureIndex + 3], 0x06);
});

test('filterProjects excludes archived projects by default and filters by studio/query', () => {
  const sample = [
    { id: '1', title: 'Midnight Transit', description: 'Neo-noir', studio: 'ai_video', status: 'active', stage: 'Prompt Prep' },
    { id: '2', title: 'Salt Archive', description: 'Coastal drama', studio: 'film', status: 'active', stage: 'Draft' },
    { id: '3', title: 'Old Reel', description: 'Archived', studio: 'film', status: 'archived', stage: 'Done' },
  ] as Project[];

  assert.equal(filterProjects(sample, '', 'all').length, 2);
  assert.equal(filterProjects(sample, '', 'all', true).length, 3);
  assert.equal(filterProjects(sample, 'transit', 'ai_video').length, 1);
  assert.equal(filterProjects(sample, 'transit', 'film').length, 0);
});

test('duplicate entity check and dependency impact review detect matches accurately', () => {
  const entities: EntityRecord[] = [
    {
      id: 'ent-1',
      project_id: 'p1',
      type: 'character',
      name: 'Elena Vance',
      canonStatus: 'Canon',
      summary: 'Archivist',
      details: {},
      updated_at: 'Today',
    },
  ];
  const dup = findPossibleDuplicateEntity('Elena', 'character', entities);
  assert.equal(dup?.id, 'ent-1');
  assert.equal(findPossibleDuplicateEntity('Elena', 'location', entities), null);

  const cards = [
    { id: 'c1', project_id: 'p1', entity_id: 'ent-1', title: 'ELENA – CHARACTER SHEET', status: 'Approved', dependencies: [] },
  ] as unknown as ReferenceCard[];
  const scenes = [
    { id: 's1', project_id: 'p1', entity_ids: ['ent-1'], reference_card_ids: ['c1'], title: 'Archive Night' },
  ] as unknown as SceneRecord[];
  const shots = [
    { id: 'sh1', project_id: 'p1', scene_id: 's1', reference_card_ids: ['c1'] },
  ] as unknown as ShotRecord[];
  const packs = [
    { id: 'pk1', project_id: 'p1', target_ids: ['ent-1'], includedCardIds: ['c1'] },
  ] as unknown as ProductionPack[];

  const impact = computeDependencyImpact('ent-1', 'Elena Vance', cards, scenes, shots, packs);
  assert.equal(impact.affectedCards.length, 1);
  assert.equal(impact.affectedScenes.length, 1);
  assert.equal(impact.affectedPacks.length, 1);

  const packWarnings = computePackMissingWarnings('project', [], cards, entities, scenes);
  assert.equal(packWarnings.includedCards.length, 1);
  assert.equal(packWarnings.warnings.length, 0);
});
