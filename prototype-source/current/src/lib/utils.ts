import { type ClassValue } from './utils-types';

export function cn(...inputs: Array<ClassValue>): string {
  const out: string[] = [];
  for (const item of inputs) {
    if (!item) continue;
    if (typeof item === 'string') {
      out.push(item);
    } else if (Array.isArray(item)) {
      const nested = cn(...item);
      if (nested) out.push(nested);
    } else if (typeof item === 'object') {
      for (const [k, v] of Object.entries(item)) {
        if (v) out.push(k);
      }
    }
  }
  return out.join(' ');
}

export function uid(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

export function formatNowTime(): string {
  return new Date().toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatDateStamp(): string {
  return new Date().toLocaleString([], {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function countWordsFromText(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
}
