import React from 'react';
import { Check, GitCompare, X } from 'lucide-react';
import { computeTextDiff } from '../lib/diff';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from './ui/dialog';
import { Button } from './ui/button';

interface DiffReviewModalProps {
  open: boolean;
  title: string;
  subtitle: string;
  existingText: string;
  proposedText: string;
  onAccept: () => void;
  onReject: () => void;
}

export const DiffReviewModal: React.FC<DiffReviewModalProps> = ({
  open,
  title,
  subtitle,
  existingText,
  proposedText,
  onAccept,
  onReject,
}) => {
  const diff = computeTextDiff(existingText, proposedText);

  return (
    <Dialog open={open} onOpenChange={(next) => !next && onReject()}>
      <DialogContent onClose={onReject} className="max-w-3xl">
        <DialogHeader>
          <div className="flex items-center gap-2 text-xs text-[#A8C7FA]">
            <GitCompare className="h-4 w-4" />
            <span>Proposed Revision Review</span>
          </div>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{subtitle}</DialogDescription>
        </DialogHeader>

        <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="space-y-1.5">
            <p className="text-[11px] font-medium text-[#80868B]">
              Existing Content
            </p>
            <div className="max-h-48 overflow-y-auto rounded-xl border border-white/10 bg-[#131314] p-3 font-mono text-xs text-[#9AA0A6] whitespace-pre-wrap">
              {existingText || '(Empty)'}
            </div>
          </div>
          <div className="space-y-1.5">
            <p className="text-[11px] font-medium text-[#A8C7FA]">
              Proposed Content
            </p>
            <div className="max-h-48 overflow-y-auto rounded-xl border border-[#A8C7FA]/25 bg-[#131314] p-3 font-mono text-xs text-[#E3E3E3] whitespace-pre-wrap">
              {proposedText}
            </div>
          </div>
        </div>

        <div className="mt-4 space-y-1.5">
          <p className="text-[11px] font-medium text-[#80868B]">Line Diff</p>
          <div className="max-h-48 overflow-y-auto rounded-xl bg-[#131314] p-3 font-mono text-xs space-y-1">
            {diff.map((line, idx) => (
              <div
                key={`${idx}-${line.text}`}
                className={`rounded px-2 py-1 ${
                  line.type === 'added'
                    ? 'bg-[#17281D] text-[#8DE0A7]'
                    : line.type === 'removed'
                    ? 'bg-[#2B1719] text-[#F2B8B5] line-through'
                    : 'text-[#9AA0A6]'
                }`}
              >
                <span className="mr-2 select-none opacity-70">
                  {line.type === 'added'
                    ? '+'
                    : line.type === 'removed'
                    ? '-'
                    : ' '}
                </span>
                <span>{line.text}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-5 flex items-center justify-end gap-2 border-t border-white/[0.06] pt-4">
          <Button variant="ghost" onClick={onReject}>
            <X className="h-3.5 w-3.5" />
            <span>Reject</span>
          </Button>
          <Button onClick={onAccept}>
            <Check className="h-3.5 w-3.5" />
            <span>Accept & Apply</span>
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};
