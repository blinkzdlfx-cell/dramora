import React, { useState } from 'react';
import {
  CheckCircle2,
  GitCompare,
  History,
  Plus,
  RotateCcw,
  X,
} from 'lucide-react';
import type { VersionEntry } from '../../types';
import { computeLineDiff } from '../../lib/diff';
import { Sheet } from '../../components/ui/sheet';

interface VersionHistoryDrawerProps {
  open: boolean;
  projectTitle: string;
  versions: VersionEntry[];
  onClose: () => void;
  onRestoreVersion: (versionId: string) => void;
  onSaveNamedVersion: (
    label: string,
    description: string,
    targetKind: VersionEntry['targetKind']
  ) => void;
}

const TARGET_FILTERS: Array<{
  id: 'all' | VersionEntry['targetKind'];
  label: string;
}> = [
  { id: 'all', label: 'All' },
  { id: 'project', label: 'Project' },
  { id: 'screenplay', label: 'Screenplay' },
  { id: 'document', label: 'Documents' },
  { id: 'scene', label: 'Scenes' },
  { id: 'shot', label: 'Shots' },
  { id: 'prompt', label: 'Prompts' },
  { id: 'reference_card', label: 'Cards' },
];

export const VersionHistoryDrawer: React.FC<VersionHistoryDrawerProps> = ({
  open,
  projectTitle,
  versions,
  onClose,
  onRestoreVersion,
  onSaveNamedVersion,
}) => {
  const [targetFilter, setTargetFilter] = useState<
    'all' | VersionEntry['targetKind']
  >('all');
  const [selectedId, setSelectedId] = useState<string>(versions[0]?.id ?? '');
  const [compareTargetId, setCompareTargetId] = useState<string>(
    versions[1]?.id ?? versions[0]?.id ?? ''
  );
  const [compareMode, setCompareMode] = useState(false);
  const [namedLabel, setNamedLabel] = useState('');
  const [namedDesc, setNamedDesc] = useState('');
  const [namedKind, setNamedKind] =
    useState<VersionEntry['targetKind']>('project');
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [restoreNotice, setRestoreNotice] = useState<string | null>(null);

  const visibleVersions =
    targetFilter === 'all'
      ? versions
      : versions.filter((v) => v.targetKind === targetFilter);

  React.useEffect(() => {
    if (open && visibleVersions.length > 0) {
      setSelectedId(visibleVersions[0].id);
      setCompareTargetId(visibleVersions[1]?.id ?? visibleVersions[0].id);
      setRestoreNotice(null);
    }
  }, [open, targetFilter]);

  const selectedVersion =
    visibleVersions.find((v) => v.id === selectedId) ?? visibleVersions[0];
  const compareBaseVersion =
    visibleVersions.find((v) => v.id === compareTargetId) ??
    visibleVersions[1] ??
    visibleVersions[0];

  const diffLines =
    selectedVersion && compareBaseVersion
      ? computeLineDiff(
          compareBaseVersion.snapshotLines,
          selectedVersion.snapshotLines
        )
      : [];

  const handleSaveCheckpoint = (e: React.FormEvent) => {
    e.preventDefault();
    if (!namedLabel.trim()) return;
    onSaveNamedVersion(
      namedLabel.trim(),
      namedDesc.trim() || 'Manual named production checkpoint.',
      namedKind
    );
    setNamedLabel('');
    setNamedDesc('');
    setShowCreateForm(false);
  };

  const handleRestore = (version: VersionEntry) => {
    onRestoreVersion(version.id);
    setRestoreNotice(
      `Restored "${version.label}" non-destructively as a new "Restored" version at the top of the timeline.`
    );
  };

  return (
    <Sheet
      open={open}
      onOpenChange={(next) => !next && onClose()}
      side="right"
      ariaLabel="Version History"
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.06] px-5 py-4">
        <div className="flex items-center gap-3 min-w-0">
          <History className="h-4 w-4 text-[#A8C7FA] shrink-0" />
          <div className="min-w-0">
            <h2 className="font-display text-base font-semibold text-[#F1F3F4] truncate">
              Version History — {projectTitle}
            </h2>
            <p className="text-xs text-[#9AA0A6]">
              Non-destructive timeline · Autosaved working drafts, Named
              versions, AI checkpoints, Restored
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => setShowCreateForm((v) => !v)}
            className="inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-xs font-medium text-[#A8C7FA] hover:bg-[#242629] transition-colors whitespace-nowrap"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Save Named Version</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close version history"
            className="flex h-8 w-8 items-center justify-center rounded-full text-[#9AA0A6] hover:bg-[#282A2C] hover:text-[#F1F3F4]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Target Type Filter Strip */}
      <div className="flex items-center gap-1 overflow-x-auto border-b border-white/[0.06] px-5 py-2">
        {TARGET_FILTERS.map((f) => (
          <button
            key={f.id}
            type="button"
            onClick={() => setTargetFilter(f.id)}
            className={`rounded-full px-2.5 py-1 text-[11px] font-medium whitespace-nowrap ${
              targetFilter === f.id
                ? 'bg-[#282A2C] text-[#F1F3F4]'
                : 'text-[#80868B] hover:text-[#E3E3E3]'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {showCreateForm && (
        <form
          onSubmit={handleSaveCheckpoint}
          className="border-b border-white/[0.06] bg-[#1E1F20] px-5 py-4 space-y-3"
        >
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <input
              type="text"
              value={namedLabel}
              onChange={(e) => setNamedLabel(e.target.value)}
              placeholder="Version title (e.g. Director Cut Pass)"
              aria-label="Version title"
              className="rounded-xl border border-white/10 bg-[#131314] px-3 py-2 text-xs text-[#E3E3E3] placeholder-[#757B82] focus:border-[#A8C7FA] focus:outline-none"
            />
            <input
              type="text"
              value={namedDesc}
              onChange={(e) => setNamedDesc(e.target.value)}
              placeholder="Summary of changes"
              aria-label="Summary of changes"
              className="rounded-xl border border-white/10 bg-[#131314] px-3 py-2 text-xs text-[#E3E3E3] placeholder-[#757B82] focus:border-[#A8C7FA] focus:outline-none"
            />
            <select
              value={namedKind}
              onChange={(e) =>
                setNamedKind(e.target.value as VersionEntry['targetKind'])
              }
              aria-label="Snapshot target type"
              className="rounded-xl border border-white/10 bg-[#131314] px-3 py-2 text-xs text-[#E3E3E3] focus:border-[#A8C7FA] focus:outline-none"
            >
              <option value="project">Project</option>
              <option value="document">Document</option>
              <option value="screenplay">Screenplay</option>
              <option value="scene">Scene</option>
              <option value="shot">Shot</option>
              <option value="prompt">Prompt</option>
              <option value="reference_card">Reference Card</option>
            </select>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowCreateForm(false)}
              className="rounded-full px-3 py-1.5 text-xs text-[#9AA0A6] hover:text-[#E3E3E3]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-full bg-[#E3E3E3] px-4 py-1.5 text-xs font-medium text-[#131314] hover:bg-white"
            >
              Save Version
            </button>
          </div>
        </form>
      )}

      {restoreNotice && (
        <div className="flex items-center gap-2 border-b border-white/[0.06] bg-[#19231D] px-5 py-2.5 text-xs text-[#81C995]">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{restoreNotice}</span>
        </div>
      )}

      <div className="flex flex-1 min-h-0 flex-col md:flex-row">
        {/* Timeline */}
        <div className="w-full md:w-[310px] shrink-0 overflow-y-auto border-b md:border-b-0 md:border-r border-white/[0.06] p-3 space-y-1">
          <p className="px-2.5 py-1 text-[11px] font-medium text-[#80868B]">
            Timeline ({visibleVersions.length})
          </p>
          <div className="divide-y divide-white/[0.06]">
            {visibleVersions.map((ver, index) => {
              const isSelected = selectedVersion?.id === ver.id;
              return (
                <button
                  key={ver.id}
                  type="button"
                  onClick={() => setSelectedId(ver.id)}
                  className={`w-full rounded-xl px-3 py-3 text-left transition-colors ${
                    isSelected ? 'bg-[#282A2C]' : 'hover:bg-[#1E1F20]'
                  }`}
                >
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-xs font-medium text-[#F1F3F4] truncate">
                      {ver.label}
                    </span>
                    {index === 0 && (
                      <span className="text-[11px] font-medium text-[#A8C7FA] shrink-0">
                        Latest
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-[11px] text-[#80868B] tabular-nums">
                    {ver.kind} · {ver.targetKind} · {ver.timestamp}
                  </p>
                  <p className="mt-1 line-clamp-2 text-xs text-[#9AA0A6] leading-relaxed">
                    {ver.description}
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Inspector */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {selectedVersion ? (
            <>
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between border-b border-white/[0.06] pb-4">
                <div className="space-y-1">
                  <h3 className="font-display text-base font-semibold text-[#F1F3F4]">
                    {selectedVersion.label}
                  </h3>
                  <p className="text-xs text-[#9AA0A6] tabular-nums">
                    {selectedVersion.kind} · Target: {selectedVersion.targetKind}{' '}
                    · {selectedVersion.author} · {selectedVersion.timestamp}
                  </p>
                  <p className="pt-1 text-sm text-[#C4C7C5]">
                    {selectedVersion.description}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => setCompareMode((m) => !m)}
                    className={`inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-xs font-medium transition-colors whitespace-nowrap ${
                      compareMode
                        ? 'bg-[#282A2C] text-[#A8C7FA]'
                        : 'text-[#9AA0A6] hover:bg-[#242629] hover:text-[#E3E3E3]'
                    }`}
                  >
                    <GitCompare className="h-3.5 w-3.5" />
                    <span>
                      {compareMode ? 'Viewing Comparison' : 'Compare Versions'}
                    </span>
                  </button>

                  {visibleVersions[0]?.id !== selectedVersion.id && (
                    <button
                      type="button"
                      onClick={() => handleRestore(selectedVersion)}
                      className="inline-flex h-8 items-center gap-1.5 rounded-full bg-[#E3E3E3] px-3.5 text-xs font-medium text-[#131314] hover:bg-white whitespace-nowrap"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      <span>Restore This Version</span>
                    </button>
                  )}
                </div>
              </div>

              {compareMode ? (
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-medium text-[#9AA0A6]">
                      Comparing against baseline:
                    </span>
                    <select
                      value={compareBaseVersion?.id ?? ''}
                      onChange={(e) => setCompareTargetId(e.target.value)}
                      aria-label="Compare baseline version"
                      className="rounded-full border border-white/10 bg-[#1E1F20] px-3 py-1.5 text-xs text-[#E3E3E3] focus:border-[#A8C7FA] focus:outline-none"
                    >
                      {visibleVersions.map((v) => (
                        <option key={v.id} value={v.id}>
                          {v.label} ({v.timestamp})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="rounded-2xl bg-[#131314] p-4 font-mono text-xs space-y-1.5">
                    {diffLines.map((line, idx) => (
                      <div
                        key={`${idx}-${line.text}`}
                        className={`rounded-lg px-2.5 py-1.5 leading-relaxed ${
                          line.type === 'added'
                            ? 'bg-[#17281D] text-[#8DE0A7]'
                            : line.type === 'removed'
                            ? 'bg-[#2B1719] text-[#F2B8B5] line-through'
                            : 'text-[#9AA0A6]'
                        }`}
                      >
                        <span className="mr-2 inline-block w-3 select-none opacity-70">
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
              ) : (
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-[#9AA0A6]">
                      Captured Snapshot
                    </span>
                    <span className="text-[11px] text-[#80868B]">
                      Restoring creates a new current version and keeps all
                      history
                    </span>
                  </div>
                  <div className="rounded-2xl bg-[#131314] p-4 font-mono text-xs text-[#C4C7C5] space-y-2">
                    {selectedVersion.snapshotLines.map((line, idx) => (
                      <div key={idx} className="leading-relaxed">
                        {line}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          ) : (
            <p className="text-sm text-[#9AA0A6]">
              No versions recorded for this filter yet.
            </p>
          )}
        </div>
      </div>
    </Sheet>
  );
};
