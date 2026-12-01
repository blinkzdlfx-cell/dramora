import type { TiptapJSONContent } from '../types';

export interface ConversionReport {
  format: 'Fountain' | 'Markdown' | 'TXT' | 'JSON' | 'PDF' | 'DOCX';
  direction: 'import' | 'export';
  totalBlocks: number;
  warnings: string[];
  unsupportedFeatures: string[];
  needsBackendConversion?: boolean;
}

export type ScreenplayNodeType =
  | 'sceneHeading'
  | 'action'
  | 'character'
  | 'dialogue'
  | 'parenthetical'
  | 'transition'
  | 'shotDirection';

const SCENE_PREFIX_RE = /^(INT\.|EXT\.|INT\.\/EXT\.|I\/E\.|EST\.)\s+/i;

export function extractNodeText(node: TiptapJSONContent): string {
  if (typeof node.text === 'string') return node.text;
  if (!node.content) return '';
  return node.content.map(extractNodeText).join('');
}

export function tiptapJsonToPlainLines(doc: TiptapJSONContent): string[] {
  const nodes = doc.content ?? [];
  return nodes
    .map((n) => extractNodeText(n).trimEnd())
    .filter((line) => line.length > 0);
}

export function tiptapJsonToPlainText(doc: TiptapJSONContent): string {
  return (doc.content ?? [])
    .map((n) => extractNodeText(n))
    .join('\n\n')
    .trim();
}

export function plainTextToTiptapDoc(text: string): TiptapJSONContent {
  const blocks = text
    .split(/\n{2,}/)
    .map((s) => s.trim())
    .filter(Boolean);
  return {
    type: 'doc',
    content:
      blocks.length > 0
        ? blocks.map((b) => {
            if (b.startsWith('# ')) {
              return {
                type: 'heading',
                attrs: { level: 1 },
                content: [{ type: 'text', text: b.slice(2) }],
              };
            }
            if (b.startsWith('## ')) {
              return {
                type: 'heading',
                attrs: { level: 2 },
                content: [{ type: 'text', text: b.slice(3) }],
              };
            }
            return {
              type: 'paragraph',
              content: [{ type: 'text', text: b }],
            };
          })
        : [{ type: 'paragraph', content: [] }],
  };
}

export function parseFountainToScreenplayJson(fountainText: string): {
  doc: TiptapJSONContent;
  report: ConversionReport;
} {
  const lines = fountainText.replace(/\r\n/g, '\n').split('\n');
  const content: TiptapJSONContent[] = [];
  const warnings: string[] = [];
  const unsupportedFeatures: string[] = [];

  let inBoneyard = false;
  let prevWasCharacter = false;
  let prevWasDialogueOrParen = false;

  for (let i = 0; i < lines.length; i++) {
    const raw = lines[i];
    const trimmed = raw.trim();

    if (trimmed.startsWith('/*')) {
      inBoneyard = true;
      unsupportedFeatures.push(`Line ${i + 1}: Fountain boneyard comment omitted.`);
      if (trimmed.endsWith('*/')) inBoneyard = false;
      continue;
    }
    if (inBoneyard) {
      if (trimmed.endsWith('*/')) inBoneyard = false;
      continue;
    }
    if (trimmed.startsWith('[[') && trimmed.endsWith(']]')) {
      warnings.push(`Line ${i + 1}: Inline Fountain note converted to action line.`);
      content.push({
        type: 'action',
        content: [{ type: 'text', text: trimmed }],
      });
      prevWasCharacter = false;
      prevWasDialogueOrParen = false;
      continue;
    }
    if (trimmed.startsWith('=') && !trimmed.startsWith('===')) {
      unsupportedFeatures.push(`Line ${i + 1}: Fountain synopsis line ignored.`);
      continue;
    }
    if (!trimmed) {
      prevWasCharacter = false;
      prevWasDialogueOrParen = false;
      continue;
    }

    // Dual dialogue caret not natively represented side-by-side
    let lineText = trimmed;
    if (lineText.endsWith('^') && prevWasCharacter === false && lineText === lineText.toUpperCase()) {
      warnings.push(`Line ${i + 1}: Dual-dialogue marker (^) imported sequentially.`);
      lineText = lineText.slice(0, -1).trim();
    }

    if (SCENE_PREFIX_RE.test(lineText) || lineText.startsWith('.')) {
      const cleaned = lineText.startsWith('.') ? lineText.slice(1).trim() : lineText;
      content.push({
        type: 'sceneHeading',
        content: [{ type: 'text', text: cleaned.toUpperCase() }],
      });
      prevWasCharacter = false;
      prevWasDialogueOrParen = false;
      continue;
    }

    if (
      lineText.startsWith('>') &&
      !lineText.endsWith('<')
    ) {
      content.push({
        type: 'transition',
        content: [{ type: 'text', text: lineText.slice(1).trim().toUpperCase() }],
      });
      prevWasCharacter = false;
      prevWasDialogueOrParen = false;
      continue;
    }

    if (/^[A-Z0-9\s.'-]+TO:$/.test(lineText)) {
      content.push({
        type: 'transition',
        content: [{ type: 'text', text: lineText }],
      });
      prevWasCharacter = false;
      prevWasDialogueOrParen = false;
      continue;
    }

    if (lineText.startsWith('SHOT:') || lineText.startsWith('CAMERA:')) {
      content.push({
        type: 'shotDirection',
        content: [{ type: 'text', text: lineText }],
      });
      prevWasCharacter = false;
      prevWasDialogueOrParen = false;
      continue;
    }

    if (
      (prevWasCharacter || prevWasDialogueOrParen) &&
      lineText.startsWith('(') &&
      lineText.endsWith(')')
    ) {
      content.push({
        type: 'parenthetical',
        content: [{ type: 'text', text: lineText }],
      });
      prevWasCharacter = false;
      prevWasDialogueOrParen = true;
      continue;
    }

    if (prevWasCharacter || prevWasDialogueOrParen) {
      content.push({
        type: 'dialogue',
        content: [{ type: 'text', text: lineText }],
      });
      prevWasCharacter = false;
      prevWasDialogueOrParen = true;
      continue;
    }

    const nextNonEmpty = lines[i + 1]?.trim() ?? '';
    const looksLikeCharacter =
      (lineText.startsWith('@') ||
        (/^[A-Z][A-Z0-9\s.'()-]{1,38}$/.test(lineText) &&
          lineText === lineText.toUpperCase())) &&
      nextNonEmpty.length > 0;

    if (looksLikeCharacter) {
      const charName = lineText.startsWith('@')
        ? lineText.slice(1).trim()
        : lineText;
      content.push({
        type: 'character',
        content: [{ type: 'text', text: charName }],
      });
      prevWasCharacter = true;
      prevWasDialogueOrParen = false;
      continue;
    }

    content.push({
      type: 'action',
      content: [{ type: 'text', text: lineText }],
    });
    prevWasCharacter = false;
    prevWasDialogueOrParen = false;
  }

  return {
    doc: {
      type: 'doc',
      content:
        content.length > 0
          ? content
          : [{ type: 'action', content: [{ type: 'text', text: '' }] }],
    },
    report: {
      format: 'Fountain',
      direction: 'import',
      totalBlocks: content.length,
      warnings,
      unsupportedFeatures,
    },
  };
}

export function exportScreenplayJsonToFountain(doc: TiptapJSONContent): {
  fountain: string;
  report: ConversionReport;
} {
  const nodes = doc.content ?? [];
  const out: string[] = [];
  const warnings: string[] = [];
  const unsupportedFeatures: string[] = [];

  for (const node of nodes) {
    const text = extractNodeText(node).trim();
    if (!text) continue;

    switch (node.type) {
      case 'sceneHeading': {
        const prefixMatch = SCENE_PREFIX_RE.test(text);
        out.push('', prefixMatch ? text.toUpperCase() : `.${text.toUpperCase()}`, '');
        break;
      }
      case 'character':
        out.push('', text.toUpperCase());
        break;
      case 'parenthetical':
        out.push(text.startsWith('(') ? text : `(${text})`);
        break;
      case 'dialogue':
        out.push(text);
        break;
      case 'transition':
        out.push('', `> ${text.toUpperCase()}`, '');
        break;
      case 'shotDirection':
        warnings.push(`Shot direction "${text.slice(0, 32)}" exported as uppercase action cue.`);
        out.push('', text.toUpperCase(), '');
        break;
      default:
        out.push('', text);
        break;
    }
  }

  const fountain = out
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

  return {
    fountain,
    report: {
      format: 'Fountain',
      direction: 'export',
      totalBlocks: nodes.length,
      warnings,
      unsupportedFeatures,
    },
  };
}

export function exportDocumentToMarkdown(
  title: string,
  doc: TiptapJSONContent
): string {
  const lines: string[] = [`# ${title}`, ''];
  for (const node of doc.content ?? []) {
    const text = extractNodeText(node).trim();
    if (!text) continue;
    if (node.type === 'heading') {
      const lvl = Number(node.attrs?.level ?? 2);
      lines.push(`${'#'.repeat(Math.min(Math.max(lvl, 1), 4))} ${text}`, '');
    } else if (node.type === 'blockquote') {
      lines.push(`> ${text}`, '');
    } else if (node.type === 'bulletList') {
      for (const item of node.content ?? []) {
        lines.push(`- ${extractNodeText(item).trim()}`);
      }
      lines.push('');
    } else if (node.type === 'orderedList') {
      (node.content ?? []).forEach((item, idx) => {
        lines.push(`${idx + 1}. ${extractNodeText(item).trim()}`);
      });
      lines.push('');
    } else {
      lines.push(text, '');
    }
  }
  return lines.join('\n').trim();
}
