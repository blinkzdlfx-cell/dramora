import React from 'react';
import { Archive, Lock, Sparkles, X } from 'lucide-react';
import type { AspectRatioPreset, Project } from '../../types';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { Select } from '../../components/ui/select';
import { Textarea } from '../../components/ui/textarea';

interface ProjectSettingsPanelProps {
  project: Project;
  onUpdateProject: (updated: Project) => void;
  onArchiveProject: (projectId: string) => void;
}

const ASPECT_PRESETS: AspectRatioPreset[] = [
  '16:9',
  '9:16',
  '1:1',
  '4:3',
  '21:9',
  'Custom',
];

export const ProjectSettingsPanel: React.FC<ProjectSettingsPanelProps> = ({
  project,
  onUpdateProject,
  onArchiveProject,
}) => {
  const { settings } = project;

  const updateSettings = (patch: Partial<Project['settings']>) => {
    onUpdateProject({
      ...project,
      updated_at: 'Just now',
      settings: { ...settings, ...patch },
    });
  };

  return (
    <div className="max-w-3xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.06] pb-4">
        <div>
          <h2 className="font-display text-base font-semibold text-[#F1F3F4]">
            Project Settings
          </h2>
          <p className="text-xs text-[#80868B]">
            Optional creative framing and production parameters. Unset defaults
            stay flexible until you lock them.
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-[#1B1C1E] px-3 py-1 text-[11px] text-[#C4C7C5]">
          <Lock className="h-3 w-3 text-[#A8C7FA]" />
          <span>Visibility: {project.visibility}</span>
        </span>
      </div>

      {!settings.aspectRatio &&
        !settings.recommendationDismissed &&
        settings.recommendedAspectRatio && (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-[#A8C7FA]/25 bg-[#1B222E] px-4 py-3 text-xs">
            <div className="flex items-start gap-2.5">
              <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-[#A8C7FA]" />
              <div className="space-y-0.5">
                <p className="font-medium text-[#F1F3F4]">
                  Dramora suggestion: {settings.recommendedAspectRatio}
                </p>
                <p className="text-[#C4C7C5]">
                  {settings.recommendationReason}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <Button
                size="sm"
                onClick={() =>
                  updateSettings({
                    aspectRatio: settings.recommendedAspectRatio,
                    recommendationDismissed: true,
                  })
                }
              >
                Apply {settings.recommendedAspectRatio}
              </Button>
              <button
                type="button"
                aria-label="Dismiss recommendation"
                onClick={() => updateSettings({ recommendationDismissed: true })}
                className="flex h-8 w-8 items-center justify-center rounded-full text-[#9AA0A6] hover:bg-white/10 hover:text-[#F1F3F4]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        )}

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <div className="space-y-1.5">
          <label
            htmlFor="ps-aspect"
            className="block text-xs font-medium text-[#C4C7C5]"
          >
            Aspect Ratio (optional)
          </label>
          <Select
            id="ps-aspect"
            value={settings.aspectRatio ?? ''}
            onChange={(e) =>
              updateSettings({
                aspectRatio: (e.target.value || undefined) as
                  | AspectRatioPreset
                  | undefined,
              })
            }
            className="w-full"
          >
            <option value="">Not set</option>
            {ASPECT_PRESETS.map((preset) => (
              <option key={preset} value={preset}>
                {preset}
              </option>
            ))}
          </Select>
          {settings.aspectRatio === 'Custom' && (
            <Input
              value={settings.customAspectRatio ?? ''}
              onChange={(e) =>
                updateSettings({ customAspectRatio: e.target.value })
              }
              placeholder="e.g. 2.35:1 or 4:5"
              aria-label="Custom aspect ratio"
              className="mt-2"
            />
          )}
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="ps-genre"
            className="block text-xs font-medium text-[#C4C7C5]"
          >
            Genre
          </label>
          <Input
            id="ps-genre"
            value={settings.genre ?? ''}
            onChange={(e) => updateSettings({ genre: e.target.value })}
            placeholder="e.g. Neo-Noir, Documentary, Product Teaser"
          />
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="ps-duration"
            className="block text-xs font-medium text-[#C4C7C5]"
          >
            Target Duration / Scope
          </label>
          <Input
            id="ps-duration"
            value={settings.duration ?? ''}
            onChange={(e) => updateSettings({ duration: e.target.value })}
            placeholder="e.g. 60s sequence, 100 pages"
          />
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="ps-language"
            className="block text-xs font-medium text-[#C4C7C5]"
          >
            Language
          </label>
          <Input
            id="ps-language"
            value={settings.language ?? ''}
            onChange={(e) => updateSettings({ language: e.target.value })}
            placeholder="e.g. English"
          />
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="ps-format"
            className="block text-xs font-medium text-[#C4C7C5]"
          >
            Production Format
          </label>
          <Input
            id="ps-format"
            value={settings.productionFormat ?? ''}
            onChange={(e) =>
              updateSettings({ productionFormat: e.target.value })
            }
            placeholder="e.g. Vertical Social Short, Feature Screenplay"
          />
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="ps-stage"
            className="block text-xs font-medium text-[#C4C7C5]"
          >
            Production Stage
          </label>
          <Input
            id="ps-stage"
            value={project.stage}
            onChange={(e) =>
              onUpdateProject({
                ...project,
                updated_at: 'Just now',
                stage: e.target.value,
              })
            }
            placeholder="e.g. Prompt Prep, Second Draft"
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <label
          htmlFor="ps-style"
          className="block text-xs font-medium text-[#C4C7C5]"
        >
          Visual Style Notes
        </label>
        <Textarea
          id="ps-style"
          rows={2}
          value={settings.visualStyle ?? ''}
          onChange={(e) => updateSettings({ visualStyle: e.target.value })}
          placeholder="Describe lens texture, lighting temperature, or framing grammar..."
        />
      </div>

      <div className="space-y-1.5">
        <label
          htmlFor="ps-desc"
          className="block text-xs font-medium text-[#C4C7C5]"
        >
          Project Summary
        </label>
        <Textarea
          id="ps-desc"
          rows={2}
          value={project.description}
          onChange={(e) =>
            onUpdateProject({
              ...project,
              updated_at: 'Just now',
              description: e.target.value,
            })
          }
          placeholder="Concise description of this production..."
        />
      </div>

      <div className="flex items-center justify-between border-t border-white/[0.06] pt-5">
        <div className="text-xs text-[#80868B]">
          Archive removes this project from active lists without deleting its
          data.
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => onArchiveProject(project.id)}
        >
          <Archive className="h-3.5 w-3.5" />
          <span>Archive project</span>
        </Button>
      </div>
    </div>
  );
};
