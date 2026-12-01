/**
 * Advanced workspace surfaces are opt-in during the simplified first-run flow.
 * The complete feature implementations remain in the prototype source.
 */
export const ADVANCED_FEATURE_FLAGS = {
  bible: false,
  timeline: false,
  relationshipMap: false,
  platformResearch: false,
  productionPrep: false,
  packs: false,
  continuity: false,
} as const;

export type AdvancedFeatureKey = keyof typeof ADVANCED_FEATURE_FLAGS;

export function getAdvancedFeatureFlags(): Record<AdvancedFeatureKey, boolean> {
  if (typeof window === 'undefined') return { ...ADVANCED_FEATURE_FLAGS };
  try {
    const stored = window.localStorage.getItem('dramora.advanced-tools');
    if (stored === 'enabled') {
      return Object.fromEntries(
        Object.keys(ADVANCED_FEATURE_FLAGS).map((key) => [key, true])
      ) as Record<AdvancedFeatureKey, boolean>;
    }
  } catch {
    // Storage can be unavailable in restricted browsing contexts.
  }
  return { ...ADVANCED_FEATURE_FLAGS };
}

export function setAdvancedToolsEnabled(enabled: boolean): void {
  try {
    window.localStorage.setItem(
      'dramora.advanced-tools',
      enabled ? 'enabled' : 'disabled'
    );
    window.dispatchEvent(new CustomEvent('dramora:advanced-tools-changed'));
  } catch {
    // Keep the app usable when local storage is unavailable.
  }
}
