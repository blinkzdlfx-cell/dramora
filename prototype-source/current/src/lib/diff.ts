export interface DiffLine {
  type: 'unchanged' | 'added' | 'removed';
  text: string;
}

export function computeLineDiff(
  olderLines: string[],
  newerLines: string[]
): DiffLine[] {
  const result: DiffLine[] = [];
  const newerSet = new Set(newerLines);
  const olderSet = new Set(olderLines);

  let i = 0;
  let j = 0;

  while (i < olderLines.length || j < newerLines.length) {
    const oldLine = olderLines[i];
    const newLine = newerLines[j];

    if (i < olderLines.length && j < newerLines.length && oldLine === newLine) {
      result.push({ type: 'unchanged', text: newLine });
      i++;
      j++;
    } else if (i < olderLines.length && !newerSet.has(oldLine)) {
      result.push({ type: 'removed', text: oldLine });
      i++;
    } else if (j < newerLines.length && !olderSet.has(newLine)) {
      result.push({ type: 'added', text: newLine });
      j++;
    } else {
      if (i < olderLines.length) {
        result.push({ type: 'removed', text: oldLine });
        i++;
      }
      if (j < newerLines.length) {
        result.push({ type: 'added', text: newLine });
        j++;
      }
    }
  }

  return result;
}

export function computeTextDiff(olderText: string, newerText: string): DiffLine[] {
  const olderLines = olderText ? olderText.split('\n') : [];
  const newerLines = newerText ? newerText.split('\n') : [];
  return computeLineDiff(olderLines, newerLines);
}
