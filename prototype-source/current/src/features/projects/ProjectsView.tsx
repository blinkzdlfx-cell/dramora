import React, { useState } from 'react';
import { ArrowUpRight, Clapperboard, Film, Plus, Search } from 'lucide-react';
import type { Project, StudioType } from '../../types';
import { filterProjects } from '../../lib/workspaceLogic';

interface ProjectsViewProps {
  projects: Project[];
  initialFilter?: 'all' | StudioType;
  heading?: string;
  subtitle?: string;
  onOpenProject: (projectId: string) => void;
  onOpenNewProject: () => void;
}

export const ProjectsView: React.FC<ProjectsViewProps> = ({
  projects,
  initialFilter = 'all',
  heading = 'Projects',
  subtitle = 'All creative productions across AI Video Studio and Film Studio.',
  onOpenProject,
  onOpenNewProject,
}) => {
  const [query, setQuery] = useState('');
  const [studioFilter, setStudioFilter] = useState<'all' | StudioType>(
    initialFilter
  );
  const [showArchived, setShowArchived] = useState(false);

  React.useEffect(() => {
    setStudioFilter(initialFilter);
  }, [initialFilter]);

  const filtered = filterProjects(projects, query, studioFilter, showArchived);

  return (
    <div className="mx-auto max-w-[1060px] px-4 py-6 sm:px-8 sm:py-8 space-y-6">
      <div className="flex items-end justify-between gap-4 border-b border-white/[0.06] pb-5">
        <div className="space-y-1">
          <h1 className="font-display text-2xl font-semibold tracking-tight text-[#F1F3F4]">
            {heading}
          </h1>
          <p className="text-sm text-[#9AA0A6]">{subtitle}</p>
        </div>

        <button
          type="button"
          onClick={onOpenNewProject}
          aria-label="New Project"
          className="inline-flex h-9 items-center gap-2 rounded-full bg-[#242629] px-4 text-xs font-medium text-[#E3E3E3] hover:bg-[#2F3236] transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="h-4 w-4 text-[#A8C7FA]" />
          <span>New Project</span>
        </button>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div
          className="inline-flex items-center gap-1 self-start flex-wrap"
          role="group"
          aria-label="Filter by studio"
        >
          {(
            [
              { id: 'all', label: 'All' },
              { id: 'ai_video', label: 'AI Video Studio' },
              { id: 'film', label: 'Film Studio' },
            ] as const
          ).map((tab) => {
            const active = studioFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStudioFilter(tab.id)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-[#282A2C] text-[#F1F3F4]'
                    : 'text-[#9AA0A6] hover:bg-[#1B1C1E] hover:text-[#E3E3E3]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}

          <label className="ml-2 inline-flex items-center gap-1.5 text-xs text-[#80868B] cursor-pointer">
            <input
              type="checkbox"
              checked={showArchived}
              onChange={(e) => setShowArchived(e.target.checked)}
              className="rounded border-white/20 bg-[#1B1C1E]"
            />
            <span>Show archived</span>
          </label>
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#80868B]" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter productions..."
            aria-label="Search projects"
            className="w-full rounded-full border border-white/10 bg-[#1B1C1E] py-1.5 pl-8 pr-3 text-xs text-[#E3E3E3] placeholder-[#757B82] focus:border-[#A8C7FA]/60 focus:outline-none"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="py-12 text-center space-y-2 border-t border-white/[0.06]">
          <p className="font-display text-sm font-medium text-[#E3E3E3]">
            No matching productions found
          </p>
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setStudioFilter('all');
              setShowArchived(false);
            }}
            className="text-xs text-[#A8C7FA] hover:underline"
          >
            Reset filters
          </button>
        </div>
      ) : (
        <div className="divide-y divide-white/[0.06] border-t border-white/[0.06]">
          {filtered.map((project) => {
            const StudioIcon =
              project.studio === 'ai_video' ? Film : Clapperboard;
            return (
              <button
                key={project.id}
                type="button"
                onClick={() => onOpenProject(project.id)}
                className="group flex w-full items-center gap-4 px-2 py-4 text-left transition-colors hover:bg-[#1B1C1E] rounded-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-[#A8C7FA]"
              >
                <div
                  className={`flex h-14 w-24 shrink-0 items-center justify-center rounded-lg border border-white/[0.06] bg-gradient-to-br ${project.coverTone}`}
                >
                  <StudioIcon className="h-5 w-5 text-[#A8C7FA]" />
                </div>

                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-baseline justify-between gap-2">
                    <h2 className="font-display text-sm font-medium text-[#F1F3F4] group-hover:text-[#A8C7FA] transition-colors">
                      {project.title}
                      {project.status === 'archived' && (
                        <span className="ml-2 text-[11px] text-[#80868B]">
                          (Archived)
                        </span>
                      )}
                    </h2>
                    <span className="text-xs text-[#80868B] tabular-nums shrink-0">
                      {project.updated_at}
                    </span>
                  </div>
                  <p className="text-xs text-[#9AA0A6] line-clamp-1">
                    {project.description}
                  </p>
                  <p className="text-[11px] text-[#757B82] tabular-nums">
                    {project.studio === 'ai_video'
                      ? 'AI Video Studio'
                      : 'Film Studio'}{' '}
                    · {project.stage}
                    {project.settings.aspectRatio
                      ? ` · ${project.settings.aspectRatio}`
                      : ''}
                  </p>
                </div>

                <ArrowUpRight className="h-4 w-4 shrink-0 text-[#5F6368] group-hover:text-[#A8C7FA] transition-colors" />
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
