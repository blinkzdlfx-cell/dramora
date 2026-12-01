import React, { useState } from 'react';
import {
  ArrowUp,
  ArrowUpRight,
  Clapperboard,
  Film,
  Plus,
} from 'lucide-react';
import type {
  ActivityEvent,
  Project,
  StudioType,
  UserProfile,
} from '../../types';
import { DramoraMark } from '../../components/DramoraMark';

interface DashboardViewProps {
  user: UserProfile;
  projects: Project[];
  activity: ActivityEvent[];
  onOpenNewProject: () => void;
  onOpenProject: (projectId: string) => void;
  onOpenStudioOverview: (studio: StudioType) => void;
  onStartWithPrompt: (prompt: string, studio: StudioType) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  user,
  projects,
  activity,
  onOpenNewProject,
  onOpenProject,
  onOpenStudioOverview,
  onStartWithPrompt,
}) => {
  const [quickPrompt, setQuickPrompt] = useState('');
  const [quickStudio, setQuickStudio] = useState<StudioType>('ai_video');

  const activeProjects = projects.filter((p) => p.status === 'active');
  const aiVideoCount = activeProjects.filter((p) => p.studio === 'ai_video').length;
  const filmCount = activeProjects.filter((p) => p.studio === 'film').length;

  const handleQuickSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = quickPrompt.trim();
    if (!trimmed) return;
    onStartWithPrompt(trimmed, quickStudio);
    setQuickPrompt('');
  };

  return (
    <div className="mx-auto max-w-[980px] px-4 py-8 sm:px-8 sm:py-12 space-y-12">
      {/* Sleek Google Flow Chat-Centric Opening Bar */}
      <section className="mx-auto max-w-[740px] space-y-6 text-center">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 text-xs font-medium text-[#9AA0A6]">
            <DramoraMark size={16} className="text-[#E3E3E3]" />
            <span>{user.workspaceName}</span>
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-[#F1F3F4] text-balance">
            What are we producing today, {user.name.split(' ')[0]}?
          </h1>
          <p className="text-sm text-[#9AA0A6]">
            Plan scenes, draft scripts, or prepare external video prompts in one
            workspace.
          </p>
        </div>

        <form
          onSubmit={handleQuickSubmit}
          className="rounded-2xl border border-white/10 bg-[#1B1C1E] p-3 text-left transition-colors focus-within:border-[#A8C7FA]/50"
        >
          <input
            type="text"
            value={quickPrompt}
            onChange={(e) => setQuickPrompt(e.target.value)}
            placeholder="Describe a scene, shot prompt, or script direction to start with Dramora..."
            aria-label="Start a creative direction with Dramora"
            className="w-full bg-transparent px-2 py-1.5 text-sm text-[#E3E3E3] placeholder-[#757B82] focus:outline-none"
          />

          <div className="mt-2 flex items-center justify-between gap-2 pt-2 border-t border-white/[0.06]">
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setQuickStudio('ai_video')}
                aria-label="Select AI Video Studio"
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  quickStudio === 'ai_video'
                    ? 'bg-[#282A2C] text-[#A8C7FA]'
                    : 'text-[#9AA0A6] hover:bg-[#242629] hover:text-[#E3E3E3]'
                }`}
              >
                <Film className="h-3.5 w-3.5" />
                <span>AI Video Studio</span>
              </button>

              <button
                type="button"
                onClick={() => setQuickStudio('film')}
                aria-label="Select Film Studio"
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  quickStudio === 'film'
                    ? 'bg-[#282A2C] text-[#A8C7FA]'
                    : 'text-[#9AA0A6] hover:bg-[#242629] hover:text-[#E3E3E3]'
                }`}
              >
                <Clapperboard className="h-3.5 w-3.5" />
                <span>Film Studio</span>
              </button>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={onOpenNewProject}
                aria-label="New Project"
                title="New Project"
                className="flex h-8 w-8 items-center justify-center rounded-full text-[#9AA0A6] hover:bg-[#282A2C] hover:text-[#E3E3E3] transition-colors"
              >
                <Plus className="h-4 w-4" />
              </button>
              <button
                type="submit"
                disabled={!quickPrompt.trim()}
                aria-label="Launch with Dramora"
                title="Launch with Dramora"
                className="flex h-8 w-8 items-center justify-center rounded-full bg-[#E3E3E3] text-[#131314] hover:bg-white disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
              >
                <ArrowUp className="h-4 w-4" />
              </button>
            </div>
          </div>
        </form>

        {/* Sleek Icon-First Studio Strip */}
        <div className="flex flex-wrap items-center justify-center gap-6 pt-1 text-xs">
          <button
            type="button"
            onClick={() => onOpenStudioOverview('ai_video')}
            className="group inline-flex items-center gap-2 text-[#C4C7C5] hover:text-[#F1F3F4] transition-colors"
          >
            <Film className="h-4 w-4 text-[#A8C7FA]" />
            <span className="font-medium">AI Video Studio</span>
            <span className="text-[#80868B] tabular-nums">({aiVideoCount})</span>
            <ArrowUpRight className="h-3.5 w-3.5 text-[#80868B] group-hover:text-[#A8C7FA]" />
          </button>

          <span className="text-white/10" aria-hidden="true">
            |
          </span>

          <button
            type="button"
            onClick={() => onOpenStudioOverview('film')}
            className="group inline-flex items-center gap-2 text-[#C4C7C5] hover:text-[#F1F3F4] transition-colors"
          >
            <Clapperboard className="h-4 w-4 text-[#A8C7FA]" />
            <span className="font-medium">Film Studio</span>
            <span className="text-[#80868B] tabular-nums">({filmCount})</span>
            <ArrowUpRight className="h-3.5 w-3.5 text-[#80868B] group-hover:text-[#A8C7FA]" />
          </button>

          <span className="text-white/10" aria-hidden="true">
            |
          </span>

          <button
            type="button"
            onClick={onOpenNewProject}
            className="inline-flex items-center gap-1.5 text-[#9AA0A6] hover:text-[#F1F3F4] transition-colors"
          >
            <Plus className="h-3.5 w-3.5 text-[#A8C7FA]" />
            <span>New Project</span>
          </button>
        </div>
      </section>

      {/* Unboxed Hairline-Aligned Recent Projects & Activity */}
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 border-t border-white/[0.06] pt-8">
        <section
          aria-labelledby="recent-projects-heading"
          className="lg:col-span-7 space-y-3"
        >
          <div className="flex items-baseline justify-between px-2">
            <h2
              id="recent-projects-heading"
              className="font-display text-sm font-semibold text-[#E3E3E3]"
            >
              Recent Projects
            </h2>
            <span className="text-xs text-[#80868B]">Click to open</span>
          </div>

          <div className="divide-y divide-white/[0.06]">
            {activeProjects.map((project) => {
              const StudioIcon =
                project.studio === 'ai_video' ? Film : Clapperboard;
              return (
                <button
                  key={project.id}
                  type="button"
                  onClick={() => onOpenProject(project.id)}
                  className="group flex w-full items-center gap-3.5 rounded-xl px-2.5 py-3 text-left transition-colors hover:bg-[#1B1C1E] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#A8C7FA]"
                >
                  <div
                    className={`flex h-11 w-16 shrink-0 items-center justify-center rounded-lg border border-white/[0.06] bg-gradient-to-br ${project.coverTone} text-[#9AA0A6]`}
                  >
                    <StudioIcon className="h-4 w-4 text-[#A8C7FA]" />
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline justify-between gap-2">
                      <h3 className="truncate font-display text-sm font-medium text-[#F1F3F4] group-hover:text-[#A8C7FA] transition-colors">
                        {project.title}
                      </h3>
                      <span className="shrink-0 text-[11px] text-[#80868B] tabular-nums">
                        {project.updated_at}
                      </span>
                    </div>
                    <p className="truncate text-xs text-[#9AA0A6]">
                      {project.description}
                    </p>
                    <p className="mt-0.5 text-[11px] text-[#757B82] tabular-nums">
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
        </section>

        <section
          aria-labelledby="activity-heading"
          className="lg:col-span-5 space-y-3"
        >
          <div className="flex items-baseline justify-between px-2">
            <h2
              id="activity-heading"
              className="font-display text-sm font-semibold text-[#E3E3E3]"
            >
              Project Activity
            </h2>
            <span className="text-xs text-[#80868B]">Timeline</span>
          </div>

          <div className="divide-y divide-white/[0.06]">
            {activity.map((item) => {
              const StudioIcon =
                item.studio === 'ai_video' ? Film : Clapperboard;
              return (
                <div
                  key={item.id}
                  className="flex items-start gap-3 px-2 py-3 transition-colors hover:bg-[#1B1C1E]/60 rounded-xl"
                >
                  <StudioIcon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#80868B]" />
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <div className="flex items-baseline justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => onOpenProject(item.project_id)}
                        className="text-left text-[13px] font-medium text-[#E3E3E3] hover:text-[#A8C7FA] transition-colors"
                      >
                        {item.projectTitle}
                      </button>
                      <span className="shrink-0 text-[11px] text-[#757B82] tabular-nums">
                        {item.timestamp}
                      </span>
                    </div>
                    <p className="text-xs text-[#9AA0A6] leading-relaxed">
                      {item.action}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
};
