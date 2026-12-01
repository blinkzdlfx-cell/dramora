/**
 * Pure ordering utilities so scene, shot, and segment display numbers are
 * derived strictly from array order while database relationships use stable IDs.
 */

export function getDerivedSceneCode(index: number): string {
  return `SC-${String(index + 1).padStart(2, '0')}`;
}

export function getDerivedSceneNumber(index: number): string {
  return String(index + 1).padStart(2, '0');
}

export function getDerivedShotCode(
  sceneIndex: number,
  shotIndexInScene: number
): string {
  const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  const suffix = letters[shotIndexInScene % letters.length];
  return `${String(sceneIndex + 1).padStart(2, '0')}${suffix}`;
}

export function getDerivedSegmentCode(
  sceneIndex: number,
  segmentIndexInScene: number
): string {
  return `SEG-${String(sceneIndex + 1).padStart(2, '0')}.${segmentIndexInScene + 1}`;
}

export function reorderById<T extends { id: string }>(
  items: T[],
  sourceId: string,
  targetId: string
): T[] {
  if (sourceId === targetId) return items;
  const from = items.findIndex((i) => i.id === sourceId);
  const to = items.findIndex((i) => i.id === targetId);
  if (from === -1 || to === -1) return items;
  const next = [...items];
  const [moved] = next.splice(from, 1);
  next.splice(to, 0, moved);
  return next;
}

export function moveItemStep<T extends { id: string }>(
  items: T[],
  id: string,
  direction: -1 | 1
): T[] {
  const idx = items.findIndex((i) => i.id === id);
  if (idx === -1) return items;
  const targetIdx = idx + direction;
  if (targetIdx < 0 || targetIdx >= items.length) return items;
  return reorderById(items, id, items[targetIdx].id);
}
