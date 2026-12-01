import React from 'react';
import { Clapperboard, Film } from 'lucide-react';
import type { StudioType } from '../../types';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '../../components/ui/dialog';

interface NewProjectDialogProps {
  open: boolean;
  onClose: () => void;
  onSelectStudio: (studio: StudioType) => void;
}

/**
 * Item 3: "New Project" presents ONLY two choices — AI Video Studio or Film Studio.
 * Choosing either immediately creates "Untitled project" and opens its workspace.
 */
export const NewProjectDialog: React.FC<NewProjectDialogProps> = ({
  open,
  onClose,
  onSelectStudio,
}) => {
  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent onClose={onClose} className="max-w-md">
        <DialogHeader>
          <DialogTitle>New Project</DialogTitle>
          <DialogDescription>
            Choose a studio to open an untitled workspace immediately.
          </DialogDescription>
        </DialogHeader>

        <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <button
            type="button"
            data-testid="create-ai-video-project"
            onClick={() => {
              onSelectStudio('ai_video');
              onClose();
            }}
            className="group flex flex-col items-start gap-2 rounded-2xl border border-white/10 bg-[#131314] p-4 text-left transition-colors hover:border-[#A8C7FA]/70 hover:bg-[#242629] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#A8C7FA]"
          >
            <Film className="h-5 w-5 text-[#A8C7FA]" />
            <div>
              <p className="font-display text-sm font-semibold text-[#F1F3F4]">
                AI Video Studio
              </p>
              <p className="mt-1 text-xs text-[#9AA0A6] leading-relaxed">
                Scenes, shots, segments, prompts, and visual reference packs.
              </p>
            </div>
          </button>

          <button
            type="button"
            data-testid="create-film-project"
            onClick={() => {
              onSelectStudio('film');
              onClose();
            }}
            className="group flex flex-col items-start gap-2 rounded-2xl border border-white/10 bg-[#131314] p-4 text-left transition-colors hover:border-[#A8C7FA]/70 hover:bg-[#242629] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#A8C7FA]"
          >
            <Clapperboard className="h-5 w-5 text-[#A8C7FA]" />
            <div>
              <p className="font-display text-sm font-semibold text-[#F1F3F4]">
                Film Studio
              </p>
              <p className="mt-1 text-xs text-[#9AA0A6] leading-relaxed">
                Story, screenplay editor, documents, and production prep.
              </p>
            </div>
          </button>
        </div>
      </DialogContent>
    </Dialog>
  );
};
