import React from 'react';
import { AlertCircle, Check, CloudOff, RefreshCw, Save } from 'lucide-react';
import type { AutosaveState } from '../types';

interface AutosaveStatusBadgeProps {
  state: AutosaveState;
  hasUnsavedBuffer?: boolean;
  onManualSave?: () => void;
  onRetrySave?: () => void;
}

export const AutosaveStatusBadge: React.FC<AutosaveStatusBadgeProps> = ({
  state,
  hasUnsavedBuffer = false,
  onManualSave,
  onRetrySave,
}) => {
  return (
    <div className="inline-flex items-center gap-2 text-[11px]">
      {state === 'saving' && (
        <span className="inline-flex items-center gap-1 text-[#A8C7FA]">
          <RefreshCw className="h-3 w-3 animate-spin" />
          <span>Saving...</span>
        </span>
      )}
      {state === 'saved' && (
        <span className="inline-flex items-center gap-1 text-[#81C995]">
          <Check className="h-3 w-3" />
          <span>Saved</span>
        </span>
      )}
      {state === 'offline' && (
        <span className="inline-flex items-center gap-1 text-[#F4C46D]">
          <CloudOff className="h-3 w-3" />
          <span>
            Offline{hasUnsavedBuffer ? ' · edits buffered locally' : ''}
          </span>
        </span>
      )}
      {state === 'reconnecting' && (
        <span className="inline-flex items-center gap-1 text-[#A8C7FA]">
          <RefreshCw className="h-3 w-3 animate-spin" />
          <span>Reconnecting & syncing buffer...</span>
        </span>
      )}
      {state === 'save_failed' && (
        <span className="inline-flex items-center gap-1.5 text-[#F2B8B5]">
          <AlertCircle className="h-3 w-3" />
          <span>Save failed</span>
          {onRetrySave && (
            <button
              type="button"
              onClick={onRetrySave}
              className="underline hover:text-white"
            >
              Retry
            </button>
          )}
        </span>
      )}

      {onManualSave && (
        <button
          type="button"
          onClick={onManualSave}
          title="Save now"
          aria-label="Save now"
          className="inline-flex h-7 items-center gap-1 rounded-full border border-white/10 bg-[#1B1C1E] px-2.5 text-[11px] text-[#C4C7C5] hover:bg-[#242629] hover:text-[#F1F3F4]"
        >
          <Save className="h-3 w-3" />
          <span>Save</span>
        </button>
      )}
    </div>
  );
};
