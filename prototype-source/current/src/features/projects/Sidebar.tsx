import React from 'react';
import {
  BookOpen,
  CalendarClock,
  Check,
  Clapperboard,
  Compass,
  FileText,
  Film,
  FolderKanban,
  GitBranch,
  History,
  Image as ImageIcon,
  Layers,
  LayoutDashboard,
  MessageSquare,
  PanelLeftClose,
  PanelLeftOpen,
  Pencil,
  Plus,
  ScrollText,
  Settings,
  SlidersHorizontal,
  Sparkles,
  X,
} from 'lucide-react';
import type {
  AuthSession,
  Conversation,
  MainRoute,
  Project,
  WorkspaceSurface,
} from '../../types';
import { DramoraMark } from '../../components/DramoraMark';
import { getAdvancedFeatureFlags } from '../../lib/featureFlags';
import { ProfileMenu } from '../auth/ProfileMenu';

interface SidebarProps {
  activeRoute: MainRoute;
  activeProject: Project | null;
  activeSurface: WorkspaceSurface;
  projects: Project[];
  conversations: Conversation[];
  activeConversationId: string;
  session: AuthSession;
  collapsed: boolean;
  mobileOpen: boolean;
  onToggleCollapse: () => void;
  onCloseMobile: () => void;
  onNavigate: (route: MainRoute) => void;
  onOpenProject: (projectId: string) => void;
  onSelectSurface: (surface: WorkspaceSurface) => void;
  onSelectConversation: (convId: string) => void;
  onNewConversation: () => void;
  onRenameConversation: (convId: string, nextTitle: string) => void;
  onOpenVersionHistory: () => void;
  onOpenNewProject: () => void;
  onSignOut: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeRoute,
  activeProject,
  activeSurface,
  projects,
  conversations,
  activeConversationId,
  session,
  collapsed,
  mobileOpen,
  onToggleCollapse,
  onCloseMobile,
  onNavigate,
  onOpenProject,
  onSelectSurface,
  onSelectConversation,
  onNewConversation,
  onRenameConversation,
  onOpenVersionHistory,
  onOpenNewProject,
  onSignOut,
}) => {
  const [advancedToolsEnabled, setAdvancedToolsEnabled] = React.useState(() =>
    Object.values(getAdvancedFeatureFlags()).some(Boolean)
  );
  React.useEffect(() => {
    const syncAdvancedTools = () =>
      setAdvancedToolsEnabled(Object.values(getAdvancedFeatureFlags()).some(Boolean));
    window.addEventListener('dramora:advanced-tools-changed', syncAdvancedTools);
    return () => window.removeEventListener('dramora:advanced-tools-changed', syncAdvancedTools);
  }, []);

  const [editingConvId, setEditingConvId] = React.useState<string | null>(null);
  const [editingTitle, setEditingTitle] = React.useState('');

  const navItems: Array<{
    id: MainRoute;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'ai_video_studio', label: 'AI Video Studio', icon: Film },
    { id: 'film_studio', label: 'Film Studio', icon: Clapperboard },
    { id: 'projects', label: 'Projects', icon: FolderKanban },
  ];

  const activeProjects = projects
    .filter((p) => p.status === 'active')
    .slice(0, 5);

  const projectSurfaces: Array<{
    id: WorkspaceSurface;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = activeProject
    ? activeProject.studio === 'ai_video'
      ? [
          { id: 'overview', label: 'Overview', icon: Compass },
          { id: 'scenes', label: 'Scenes', icon: Layers },
          { id: 'references', label: 'Prompts', icon: ImageIcon },
          { id: 'documents', label: 'Documents', icon: FileText },
        ]
      : [
          { id: 'overview', label: 'Overview', icon: Compass },
          { id: 'screenplay', label: 'Screenplay', icon: ScrollText },
          { id: 'references', label: 'Prompts', icon: ImageIcon },
          { id: 'documents', label: 'Documents', icon: FileText },
        ]
    : [];
  const advancedSurfaces: Array<{
    id: WorkspaceSurface;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = activeProject
    ? [
        { id: 'entities', label: 'Bible & Entities', icon: BookOpen },
        { id: 'timeline', label: 'Timeline', icon: CalendarClock },
        { id: 'relationship_map', label: 'Relationship Map', icon: GitBranch },
        ...(activeProject.studio === 'ai_video'
          ? [{ id: 'platform_research' as const, label: 'Platform Research', icon: Sparkles }]
          : [{ id: 'production_prep' as const, label: 'Production Prep', icon: Clapperboard }]),
        { id: 'project_settings', label: 'Project Settings', icon: SlidersHorizontal },
      ]
    : [];

  const renderContent = (isMobileDrawer: boolean) => {
    const isCompact = collapsed && !isMobileDrawer;

    return (
      <div className="flex h-full flex-col justify-between bg-[#18191B] text-[#E3E3E3] border-r border-white/[0.06]">
        <div className="flex-1 overflow-y-auto">
          {/* Top Brand + Collapse */}
          <div
            className={`flex h-14 items-center ${
              isCompact ? 'justify-center px-2' : 'justify-between px-4'
            }`}
          >
            <button
              type="button"
              onClick={() => {
                onNavigate('dashboard');
                if (isMobileDrawer) onCloseMobile();
              }}
              className="flex items-center gap-2.5 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#A8C7FA] rounded-full px-1 py-1"
              aria-label="Dramora Dashboard"
            >
              <DramoraMark size={20} className="text-[#E3E3E3] shrink-0" />
              {!isCompact && (
                <span className="font-display text-[15px] font-semibold tracking-tight text-[#F1F3F4] whitespace-nowrap">
                  DRAMORA
                </span>
              )}
            </button>

            {isMobileDrawer ? (
              <button
                type="button"
                onClick={onCloseMobile}
                className="flex h-9 w-9 items-center justify-center rounded-full text-[#9AA0A6] hover:bg-[#282A2C] hover:text-[#E3E3E3]"
                aria-label="Close navigation menu"
              >
                <X className="h-4 w-4" />
              </button>
            ) : (
              !isCompact && (
                <button
                  type="button"
                  onClick={onToggleCollapse}
                  className="flex h-8 w-8 items-center justify-center rounded-full text-[#9AA0A6] hover:bg-[#282A2C] hover:text-[#E3E3E3] transition-colors"
                  aria-label="Collapse sidebar"
                  title="Collapse sidebar"
                >
                  <PanelLeftClose className="h-4 w-4" />
                </button>
              )
            )}
          </div>

          {isCompact && !isMobileDrawer && (
            <div className="flex justify-center pb-2">
              <button
                type="button"
                onClick={onToggleCollapse}
                className="flex h-9 w-9 items-center justify-center rounded-full text-[#9AA0A6] hover:bg-[#282A2C] hover:text-[#E3E3E3] transition-colors"
                aria-label="Expand sidebar"
                title="Expand sidebar"
              >
                <PanelLeftOpen className="h-4 w-4" />
              </button>
            </div>
          )}

          {/* New Project */}
          <div className={`px-3 pb-2 ${isCompact ? 'flex justify-center px-2' : ''}`}>
            <button
              type="button"
              onClick={() => {
                onOpenNewProject();
                if (isMobileDrawer) onCloseMobile();
              }}
              aria-label="New Project"
              title="New Project"
              className={`flex items-center gap-2.5 rounded-full bg-[#242629] hover:bg-[#2E3034] text-[#E3E3E3] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#A8C7FA] ${
                isCompact ? 'h-9 w-9 justify-center' : 'w-full px-3.5 py-2 text-xs font-medium'
              }`}
            >
              <Plus className="h-4 w-4 text-[#A8C7FA] shrink-0" />
              {!isCompact && <span>New Project</span>}
            </button>
          </div>

          {/* Primary Navigation */}
          <nav className="px-2.5 py-2 space-y-0.5" aria-label="Main navigation">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeRoute === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    onNavigate(item.id);
                    if (isMobileDrawer) onCloseMobile();
                  }}
                  title={isCompact ? item.label : undefined}
                  aria-label={item.label}
                  aria-current={isActive ? 'page' : undefined}
                  className={`flex w-full items-center gap-3 rounded-full px-3.5 py-2 text-[13px] font-medium transition-colors whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-[#A8C7FA] ${
                    isCompact ? 'justify-center px-0 h-9 w-9 mx-auto' : ''
                  } ${
                    isActive
                      ? 'bg-[#282A2C] text-[#F1F3F4]'
                      : 'text-[#9AA0A6] hover:bg-[#202124] hover:text-[#E3E3E3]'
                  }`}
                >
                  <Icon
                    className={`h-4 w-4 shrink-0 ${
                      isActive ? 'text-[#A8C7FA]' : 'text-[#80868B]'
                    }`}
                  />
                  {!isCompact && <span className="truncate">{item.label}</span>}
                </button>
              );
            })}
          </nav>

          {/* Active Project Workspace Navigation (Item 6) */}
          {!isCompact && activeRoute === 'workspace' && activeProject && (
            <div className="mt-2 border-t border-white/[0.06] px-2.5 pt-3 space-y-3">
              <div>
                <p className="px-3 text-[11px] font-medium text-[#A8C7FA] truncate">
                  {activeProject.title}
                </p>
                <div className="mt-1.5 space-y-0.5">
                  {projectSurfaces.map((surf) => {
                    const Icon = surf.icon;
                    const active = activeSurface === surf.id;
                    return (
                      <button
                        key={surf.id}
                        type="button"
                        onClick={() => {
                          onSelectSurface(surf.id);
                          if (isMobileDrawer) onCloseMobile();
                        }}
                        className={`flex w-full items-center gap-2.5 rounded-full px-3 py-1.5 text-left text-xs transition-colors ${
                          active
                            ? 'bg-[#282A2C] text-[#F1F3F4] font-medium'
                            : 'text-[#9AA0A6] hover:bg-[#202124] hover:text-[#E3E3E3]'
                        }`}
                      >
                        <Icon
                          className={`h-3.5 w-3.5 shrink-0 ${
                            active ? 'text-[#A8C7FA]' : 'text-[#80868B]'
                          }`}
                        />
                        <span className="truncate">{surf.label}</span>
                      </button>
                    );
                  })}
                  {advancedToolsEnabled && <details className="group">
                    <summary className="flex min-h-11 cursor-pointer list-none items-center rounded-full px-3 text-sm text-[#9AA0A6] hover:bg-[#202124]">
                      More
                    </summary>
                    <div className="mt-1 space-y-0.5 pl-2">
                      {advancedSurfaces.map((surf) => {
                        const Icon = surf.icon;
                        return (
                          <button
                            key={surf.id}
                            type="button"
                            onClick={() => {
                              onSelectSurface(surf.id);
                              if (isMobileDrawer) onCloseMobile();
                            }}
                            className={`flex min-h-11 w-full items-center gap-2.5 rounded-full px-3 text-left text-sm transition-colors ${
                              activeSurface === surf.id
                                ? 'bg-[#282A2C] text-[#F1F3F4] font-medium'
                                : 'text-[#9AA0A6] hover:bg-[#202124] hover:text-[#E3E3E3]'
                            }`}
                          >
                            <Icon className="h-4 w-4 shrink-0" />
                            <span className="truncate">{surf.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </details>}
                  <button
                    type="button"
                    onClick={() => {
                      onOpenVersionHistory();
                      if (isMobileDrawer) onCloseMobile();
                    }}
                    className="flex w-full items-center gap-2.5 rounded-full px-3 py-1.5 text-left text-xs text-[#9AA0A6] hover:bg-[#202124] hover:text-[#E3E3E3]"
                  >
                    <History className="h-3.5 w-3.5 shrink-0 text-[#80868B]" />
                    <span>Version History</span>
                  </button>
                </div>
              </div>

              {/* Project Conversations (multiple per project, separate histories, inline rename) */}
              <div className="border-t border-white/[0.06] pt-2.5">
                <div className="flex items-center justify-between px-3">
                  <p className="text-[11px] font-medium text-[#80868B]">
                    Conversations
                  </p>
                  <button
                    type="button"
                    onClick={onNewConversation}
                    aria-label="New conversation"
                    title="New conversation"
                    className="flex h-6 w-6 items-center justify-center rounded-full text-[#9AA0A6] hover:bg-[#282A2C] hover:text-[#F1F3F4]"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>
                <div className="mt-1 space-y-0.5">
                  {conversations.map((conv) => {
                    const active = conv.id === activeConversationId;
                    if (editingConvId === conv.id) {
                      return (
                        <form
                          key={conv.id}
                          onSubmit={(e) => {
                            e.preventDefault();
                            if (editingTitle.trim()) {
                              onRenameConversation(conv.id, editingTitle.trim());
                            }
                            setEditingConvId(null);
                          }}
                          className="flex items-center gap-1 px-2 py-1"
                        >
                          <input
                            value={editingTitle}
                            onChange={(e) => setEditingTitle(e.target.value)}
                            autoFocus
                            aria-label="Conversation title"
                            className="w-full rounded-lg border border-[#A8C7FA]/50 bg-[#131314] px-2 py-1 text-[11px] text-[#F1F3F4] focus:outline-none"
                          />
                          <button
                            type="submit"
                            aria-label="Save title"
                            className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[#81C995]"
                          >
                            <Check className="h-3 w-3" />
                          </button>
                        </form>
                      );
                    }
                    return (
                      <div
                        key={conv.id}
                        className={`group flex items-center justify-between rounded-full px-3 py-1.5 text-xs transition-colors ${
                          active
                            ? 'bg-[#242629] text-[#F1F3F4]'
                            : 'text-[#9AA0A6] hover:bg-[#202124] hover:text-[#E3E3E3]'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => {
                            onSelectConversation(conv.id);
                            if (isMobileDrawer) onCloseMobile();
                          }}
                          className="flex min-w-0 flex-1 items-center gap-2 text-left"
                        >
                          <MessageSquare className="h-3 w-3 shrink-0 text-[#80868B]" />
                          <span className="truncate text-[12px]">
                            {conv.title}
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingConvId(conv.id);
                            setEditingTitle(conv.title);
                          }}
                          aria-label={`Rename ${conv.title}`}
                          className="opacity-0 group-hover:opacity-100 focus:opacity-100 flex h-5 w-5 items-center justify-center rounded-full text-[#80868B] hover:text-[#F1F3F4]"
                        >
                          <Pencil className="h-2.5 w-2.5" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* Recent Projects */}
          {!isCompact && (
            <div className="mt-3 border-t border-white/[0.06] px-2.5 pt-3.5 pb-3">
              <p className="px-3 text-[11px] font-medium text-[#80868B]">
                Recent
              </p>
              <div className="mt-1.5 space-y-0.5">
                {activeProjects.map((project) => {
                  const isProjectOpen =
                    activeRoute === 'workspace' &&
                    activeProject?.id === project.id;
                  const StudioIcon =
                    project.studio === 'ai_video' ? Film : Clapperboard;
                  return (
                    <button
                      key={project.id}
                      type="button"
                      onClick={() => {
                        onOpenProject(project.id);
                        if (isMobileDrawer) onCloseMobile();
                      }}
                      className={`group flex w-full items-center gap-2.5 rounded-full px-3 py-1.5 text-left transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#A8C7FA] ${
                        isProjectOpen
                          ? 'bg-[#282A2C] text-[#F1F3F4]'
                          : 'text-[#9AA0A6] hover:bg-[#202124] hover:text-[#E3E3E3]'
                      }`}
                    >
                      <StudioIcon
                        className={`h-3.5 w-3.5 shrink-0 ${
                          isProjectOpen ? 'text-[#A8C7FA]' : 'text-[#6C7177]'
                        }`}
                      />
                      <span className="truncate text-[13px] font-normal">
                        {project.title}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Bottom Settings + State-Aware Profile */}
        <div className="border-t border-white/[0.06] p-2.5 space-y-1.5">
          <button
            type="button"
            onClick={() => {
              onNavigate('settings');
              if (isMobileDrawer) onCloseMobile();
            }}
            title={isCompact ? 'Settings' : undefined}
            aria-label="Settings"
            aria-current={activeRoute === 'settings' ? 'page' : undefined}
            className={`flex w-full items-center gap-3 rounded-full px-3.5 py-2 text-[13px] font-medium transition-colors whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-[#A8C7FA] ${
              isCompact ? 'justify-center px-0 h-9 w-9 mx-auto' : ''
            } ${
              activeRoute === 'settings'
                ? 'bg-[#282A2C] text-[#F1F3F4]'
                : 'text-[#9AA0A6] hover:bg-[#202124] hover:text-[#E3E3E3]'
            }`}
          >
            <Settings
              className={`h-4 w-4 shrink-0 ${
                activeRoute === 'settings' ? 'text-[#A8C7FA]' : 'text-[#80868B]'
              }`}
            />
            {!isCompact && <span>Settings</span>}
          </button>

          <div className={isCompact ? 'flex justify-center' : 'px-1'}>
            <ProfileMenu
              session={session}
              onNavigate={(r) => {
                onNavigate(r);
                if (isMobileDrawer) onCloseMobile();
              }}
              onSignOut={onSignOut}
              compact={isCompact}
            />
          </div>
        </div>
      </div>
    );
  };

  return (
    <>
      <aside
        className={`hidden md:block shrink-0 transition-[width] duration-200 ease-out ${
          collapsed ? 'w-[64px]' : 'w-[252px]'
        }`}
      >
        {renderContent(false)}
      </aside>

      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 flex md:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Workspace navigation"
        >
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-[2px]"
            onClick={onCloseMobile}
          />
          <div className="relative z-10 w-[276px] max-w-[85vw] h-full">
            {renderContent(true)}
          </div>
        </div>
      )}
    </>
  );
};
