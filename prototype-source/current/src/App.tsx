import React, { useEffect, useMemo, useRef, useState } from 'react';
import { FileCheck2, Menu } from 'lucide-react';
import type {
  ActivityEvent,
  ApprovalCard,
  AuthSession,
  AutonomyMode,
  ChatMessage,
  ContinuityFinding,
  Conversation,
  DeliveryMode,
  DocumentFolder,
  EntityRecord,
  MainRoute,
  PlatformResearchNote,
  ProductionPack,
  Project,
  ProjectDocument,
  ReferenceCard,
  SceneRecord,
  ScreenplayDocument,
  SegmentRecord,
  ShotRecord,
  StudioType,
  TimelineEvent,
  VersionEntry,
  VisualIdentityProfile,
  WorkspaceSettings,
  WorkspaceSurface,
} from './types';
import {
  createUntitledProject,
  DEMO_USER,
  INITIAL_ACTIVITY,
  INITIAL_CONTINUITY_FINDINGS,
  INITIAL_CONVERSATIONS,
  INITIAL_DOCUMENTS,
  INITIAL_ENTITIES,
  INITIAL_FOLDERS,
  INITIAL_MESSAGES,
  INITIAL_PACKS,
  INITIAL_PLATFORM_RESEARCH,
  INITIAL_PROJECTS,
  INITIAL_REFERENCE_CARDS,
  INITIAL_SCENES,
  INITIAL_SCREENPLAYS,
  INITIAL_SEGMENTS,
  INITIAL_SETTINGS,
  INITIAL_SHOTS,
  INITIAL_TIMELINE_EVENTS,
  INITIAL_VERSIONS,
  INITIAL_VISUAL_PROFILES,
  loadPersistedSession,
  POLICY_VERSIONS,
  savePersistedSession,
} from './lib/mockService';
import { tiptapJsonToPlainText } from './lib/fountain';
import { restoreVersionNonDestructive } from './lib/workspaceLogic';
import { formatDateStamp, formatNowTime, uid } from './lib/utils';
import { buildDramoraTurn, type ChatRuntime } from './features/chat/chatRuntime';
import {
  DramoraFloating,
  type DramoraPresentationState,
} from './features/chat/DramoraFloating';
import { LandingPage } from './features/landing/LandingPage';
import { AuthViews } from './features/auth/AuthViews';
import { Sidebar } from './features/projects/Sidebar';
import { DashboardView } from './features/projects/DashboardView';
import { ProjectsView } from './features/projects/ProjectsView';
import { NewProjectDialog } from './features/projects/NewProjectDialog';
import { VersionHistoryDrawer } from './features/projects/VersionHistoryDrawer';
import { ProjectWorkspace } from './features/projects/ProjectWorkspace';
import { SettingsView } from './features/settings/SettingsView';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from './components/ui/dialog';
import { Button } from './components/ui/button';
import { DramoraMark } from './components/DramoraMark';

function createEmptyScreenplay(projectId: string, title: string): ScreenplayDocument {
  return {
    id: uid('sp'),
    project_id: projectId,
    title: `${title} — Script`,
    updated_at: 'Just now',
    contentJson: {
      type: 'doc',
      content: [
        {
          type: 'sceneHeading',
          content: [{ type: 'text', text: 'INT. LOCATION - NIGHT' }],
        },
        {
          type: 'action',
          content: [
            {
              type: 'text',
              text: 'Begin writing your scene action or import a .fountain script.',
            },
          ],
        },
      ],
    },
  };
}

export default function App() {
  const [session, setSession] = useState<AuthSession>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('autostart') === '1') {
        const auto: AuthSession = {
          signedIn: true,
          user: DEMO_USER,
          sessionExpired: false,
          tosAcceptedVersion: POLICY_VERSIONS.terms,
          privacyAcceptedVersion: POLICY_VERSIONS.privacy,
          policyAcceptedAt: formatDateStamp(),
        };
        savePersistedSession(auto);
        return auto;
      }
    }
    return loadPersistedSession();
  });

  const [route, setRoute] = useState<MainRoute>(() =>
    session.signedIn && !session.sessionExpired ? 'dashboard' : 'landing'
  );
  const [pendingNewProject, setPendingNewProject] = useState(false);

  // Core Workspace State
  const [projects, setProjects] = useState<Project[]>(INITIAL_PROJECTS);
  const [activeProjectId, setActiveProjectId] = useState<string>(
    INITIAL_PROJECTS[0].id
  );
  const [activeSurface, setActiveSurface] =
    useState<WorkspaceSurface>('overview');

  const [folders, setFolders] = useState<DocumentFolder[]>(INITIAL_FOLDERS);
  const [documents, setDocuments] =
    useState<ProjectDocument[]>(INITIAL_DOCUMENTS);
  const [screenplays, setScreenplays] =
    useState<Record<string, ScreenplayDocument>>(INITIAL_SCREENPLAYS);
  const [entities, setEntities] = useState<EntityRecord[]>(INITIAL_ENTITIES);
  const [profiles, setProfiles] = useState<VisualIdentityProfile[]>(
    INITIAL_VISUAL_PROFILES
  );
  const [cards, setCards] = useState<ReferenceCard[]>(INITIAL_REFERENCE_CARDS);
  const [packs, setPacks] = useState<ProductionPack[]>(INITIAL_PACKS);
  const [scenes, setScenes] = useState<SceneRecord[]>(INITIAL_SCENES);
  const [shots, setShots] = useState<ShotRecord[]>(INITIAL_SHOTS);
  const [segments, setSegments] = useState<SegmentRecord[]>(INITIAL_SEGMENTS);
  const [timelineEvents, setTimelineEvents] = useState<TimelineEvent[]>(
    INITIAL_TIMELINE_EVENTS
  );
  const [findings, setFindings] = useState<ContinuityFinding[]>(
    INITIAL_CONTINUITY_FINDINGS
  );
  const [platformResearch] = useState<PlatformResearchNote[]>(
    INITIAL_PLATFORM_RESEARCH
  );
  const [versions, setVersions] = useState<VersionEntry[]>(INITIAL_VERSIONS);
  const [activity, setActivity] = useState<ActivityEvent[]>(INITIAL_ACTIVITY);
  const [settings, setSettings] = useState<WorkspaceSettings>(INITIAL_SETTINGS);

  // Conversations & Chat Runtime
  const [conversations, setConversations] = useState<Conversation[]>(
    INITIAL_CONVERSATIONS
  );
  const [activeConversationByProject, setActiveConversationByProject] =
    useState<Record<string, string>>({
      'proj-midnight-transit': 'conv-mt-1',
      'proj-signal-social': 'conv-sig-1',
      'proj-salt-archive': 'conv-sa-1',
    });
  const [messagesByConv, setMessagesByConv] =
    useState<Record<string, ChatMessage[]>>(INITIAL_MESSAGES);
  const [autonomy, setAutonomy] = useState<AutonomyMode>(
    INITIAL_SETTINGS.defaultAutonomy
  );
  const [dramoraPresentation, setDramoraPresentation] =
    useState<DramoraPresentationState>('closed');

  const [runningConvId, setRunningConvId] = useState<string | null>(null);
  const [stopRequested, setStopRequested] = useState(false);
  const [activeTaskLabel, setActiveTaskLabel] = useState<string | null>(null);

  const streamTimerRef = useRef<number | null>(null);
  const stopFlagRef = useRef(false);

  // Shell UI
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [newProjectOpen, setNewProjectOpen] = useState(false);
  const [versionDrawerOpen, setVersionDrawerOpen] = useState(false);
  const [conversionReportModal, setConversionReportModal] = useState<
    string | null
  >(null);

  useEffect(() => {
    return () => {
      if (streamTimerRef.current !== null) {
        window.clearInterval(streamTimerRef.current);
      }
    };
  }, []);

  const activeProject =
    projects.find((p) => p.id === activeProjectId) ?? projects[0];

  const projectConversations = useMemo(
    () => conversations.filter((c) => c.project_id === activeProject.id),
    [conversations, activeProject.id]
  );

  const activeConversationId =
    activeConversationByProject[activeProject.id] ??
    projectConversations[0]?.id ??
    '';

  const projectDocuments = useMemo(
    () => documents.filter((d) => d.project_id === activeProject.id),
    [documents, activeProject.id]
  );
  const projectFolders = useMemo(
    () => folders.filter((f) => f.project_id === activeProject.id),
    [folders, activeProject.id]
  );
  const projectEntities = useMemo(
    () => entities.filter((e) => e.project_id === activeProject.id),
    [entities, activeProject.id]
  );
  const projectProfiles = useMemo(
    () => profiles.filter((p) => p.project_id === activeProject.id),
    [profiles, activeProject.id]
  );
  const projectCards = useMemo(
    () => cards.filter((c) => c.project_id === activeProject.id),
    [cards, activeProject.id]
  );
  const projectPacks = useMemo(
    () => packs.filter((p) => p.project_id === activeProject.id),
    [packs, activeProject.id]
  );
  const projectScenes = useMemo(
    () => scenes.filter((s) => s.project_id === activeProject.id),
    [scenes, activeProject.id]
  );
  const projectShots = useMemo(
    () => shots.filter((s) => s.project_id === activeProject.id),
    [shots, activeProject.id]
  );
  const projectSegments = useMemo(
    () => segments.filter((s) => s.project_id === activeProject.id),
    [segments, activeProject.id]
  );
  const projectTimeline = useMemo(
    () => timelineEvents.filter((t) => t.project_id === activeProject.id),
    [timelineEvents, activeProject.id]
  );
  const projectFindings = useMemo(
    () => findings.filter((f) => f.project_id === activeProject.id),
    [findings, activeProject.id]
  );
  const projectVersions = useMemo(
    () => versions.filter((v) => v.project_id === activeProject.id),
    [versions, activeProject.id]
  );

  const activeScreenplay: ScreenplayDocument =
    screenplays[activeProject.id] ??
    createEmptyScreenplay(activeProject.id, activeProject.title);

  // Wired Auto-Checkpoint Interval (Item 43)
  useEffect(() => {
    if (!session.signedIn || session.sessionExpired || route !== 'workspace') {
      return;
    }
    const ms = settings.autoCheckpointMinutes * 60_000;
    const timer = window.setInterval(() => {
      const sp = screenplays[activeProject.id];
      const lines = sp
        ? tiptapJsonToPlainText(sp.contentJson).split('\n').slice(0, 12)
        : [activeProject.title, activeProject.description];
      setVersions((prev) => [
        {
          id: uid('ver'),
          project_id: activeProject.id,
          targetKind: 'project',
          targetId: activeProject.id,
          label: `Autosaved working draft (${settings.autoCheckpointMinutes}m)`,
          kind: 'Autosaved working draft',
          timestamp: `Today, ${formatNowTime()}`,
          author: session.user?.name ?? 'Maya Lin',
          description: `Scheduled ${settings.autoCheckpointMinutes}-minute workspace checkpoint.`,
          snapshotJson: { title: activeProject.title, stage: activeProject.stage },
          snapshotLines: lines,
        },
        ...prev,
      ]);
    }, ms);
    return () => window.clearInterval(timer);
  }, [
    session.signedIn,
    session.sessionExpired,
    session.user?.name,
    route,
    settings.autoCheckpointMinutes,
    activeProject.id,
    activeProject.title,
    activeProject.description,
    activeProject.stage,
    screenplays,
  ]);

  const recordActivity = (project: Project, action: string) => {
    setActivity((prev) => [
      {
        id: uid('act'),
        project_id: project.id,
        projectTitle: project.title,
        studio: project.studio,
        action,
        timestamp: `Today, ${formatNowTime()}`,
      },
      ...prev.slice(0, 19),
    ]);
  };

  const handleCompleteSignIn = (payload: {
    name: string;
    email: string;
    tosVersion?: string;
    privacyVersion?: string;
  }) => {
    const nextSession: AuthSession = {
      signedIn: true,
      sessionExpired: false,
      user: {
        ...DEMO_USER,
        name: payload.name,
        email: payload.email,
      },
      tosAcceptedVersion:
        payload.tosVersion ??
        session.tosAcceptedVersion ??
        POLICY_VERSIONS.terms,
      privacyAcceptedVersion:
        payload.privacyVersion ??
        session.privacyAcceptedVersion ??
        POLICY_VERSIONS.privacy,
      policyAcceptedAt: session.policyAcceptedAt ?? formatDateStamp(),
    };
    setSession(nextSession);
    savePersistedSession(nextSession);
    setRoute('dashboard');
    if (pendingNewProject) {
      setPendingNewProject(false);
      setNewProjectOpen(true);
    }
  };

  const handleSignOut = () => {
    const cleared: AuthSession = {
      signedIn: false,
      user: null,
      sessionExpired: false,
    };
    setSession(cleared);
    savePersistedSession(cleared);
    setDramoraPresentation('closed');
    setRoute('landing');
  };

  const handleOpenProject = (projectId: string) => {
    const found = projects.find((p) => p.id === projectId);
    if (!found) return;
    setActiveProjectId(projectId);
    setActiveSurface('overview');
    setRoute('workspace');
  };

  const handleCreateProject = (studio: StudioType) => {
    const ownerId = session.user?.id ?? DEMO_USER.id;
    const created = createUntitledProject(studio, ownerId);
    const convId = uid('conv');
    const newConv: Conversation = {
      id: convId,
      owner_id: ownerId,
      project_id: created.id,
      title: 'Main production chat',
      status: 'active',
      updated_at: 'Just now',
      contextScopeSummary: `${created.title} · Overview`,
    };
    const introMsg: ChatMessage = {
      id: uid('msg'),
      conversation_id: convId,
      role: 'assistant',
      content: 'What would you like to create first?',
      timestamp: formatNowTime(),
      status: 'complete',
      contextUsed: ['New workspace'],
      discoveryChips:
        studio === 'ai_video'
          ? ['Turn my idea into scenes', 'Write a video prompt', 'Make a character sheet']
          : ['Develop my story idea', 'Draft a scene', 'Make a character profile'],
    };

    setProjects((prev) => [created, ...prev]);
    setScreenplays((prev) => ({
      ...prev,
      [created.id]: createEmptyScreenplay(created.id, created.title),
    }));
    setConversations((prev) => [newConv, ...prev]);
    setActiveConversationByProject((prev) => ({
      ...prev,
      [created.id]: convId,
    }));
    setMessagesByConv((prev) => ({
      ...prev,
      [convId]: [introMsg],
    }));
    setActiveProjectId(created.id);
    setActiveSurface('overview');
    setRoute('workspace');
    setDramoraPresentation('open');
    recordActivity(created, 'Created new workspace');
  };

  const handleUpdateProject = (updated: Project) => {
    setProjects((prev) =>
      prev.map((p) => (p.id === updated.id ? updated : p))
    );
  };

  const handleArchiveProject = (projectId: string) => {
    setProjects((prev) =>
      prev.map((p) =>
        p.id === projectId
          ? { ...p, status: 'archived', updated_at: 'Archived just now' }
          : p
      )
    );
    const remaining = projects.find(
      (p) => p.id !== projectId && p.status === 'active'
    );
    if (remaining) {
      setActiveProjectId(remaining.id);
    }
    setRoute('projects');
  };

  const handleNewConversation = () => {
    const convId = uid('conv');
    const num = projectConversations.length + 1;
    const conv: Conversation = {
      id: convId,
      owner_id: session.user?.id ?? DEMO_USER.id,
      project_id: activeProject.id,
      title: `Thread ${num} — ${activeSurface.replace('_', ' ')}`,
      status: 'active',
      updated_at: 'Just now',
    };
    setConversations((prev) => [conv, ...prev]);
    setActiveConversationByProject((prev) => ({
      ...prev,
      [activeProject.id]: convId,
    }));
    setMessagesByConv((prev) => ({
      ...prev,
      [convId]: [
        {
          id: uid('msg'),
          conversation_id: convId,
          role: 'assistant',
          content: `Started a fresh Dramora thread scoped to "${activeProject.title}".`,
          timestamp: formatNowTime(),
          status: 'complete',
          contextUsed: [`Project: ${activeProject.title}`],
        },
      ],
    }));
  };

  const handleRenameConversation = (convId: string, nextTitle: string) => {
    setConversations((prev) =>
      prev.map((c) => (c.id === convId ? { ...c, title: nextTitle } : c))
    );
  };

  const executeDramoraTurn = (
    promptText: string,
    convId: string,
    deliveryChoice?: DeliveryMode,
    skipUserEcho = false
  ) => {
    if (settings.simulateQuotaReached) {
      const quotaMsg: ChatMessage = {
        id: uid('msg'),
        conversation_id: convId,
        role: 'assistant',
        content:
          'AI quota reached – resets later. All editors, prompts, scenes, and exports remain fully usable while Dramora pauses new AI responses.',
        timestamp: formatNowTime(),
        status: 'complete',
        quotaReached: true,
      };
      setMessagesByConv((prev) => ({
        ...prev,
        [convId]: [...(prev[convId] ?? []), quotaMsg],
      }));
      return;
    }

    if (streamTimerRef.current !== null) {
      window.clearInterval(streamTimerRef.current);
      streamTimerRef.current = null;
    }

    const userMsg: ChatMessage | null = skipUserEcho
      ? null
      : {
          id: uid('msg'),
          conversation_id: convId,
          role: 'user',
          content: promptText,
          timestamp: formatNowTime(),
          status: 'complete',
        };

    const assistantMsgId = uid('msg');
    const contextTitles = [
      `Project: ${activeProject.title}`,
      `Surface: ${activeSurface.replace('_', ' ')}`,
      `${projectScenes.length} scenes · ${projectCards.length} ref cards`,
    ];

    const simulated = buildDramoraTurn({
      prompt: promptText,
      project: activeProject,
      autonomy,
      activeSurface,
      focusLabel: `${activeProject.title} · ${activeSurface.replace('_', ' ')}`,
      deliveryChoice,
      contextTitles,
    });

    const placeholderAssistant: ChatMessage = {
      id: assistantMsgId,
      conversation_id: convId,
      role: 'assistant',
      content: '',
      timestamp: formatNowTime(),
      status: 'complete',
      contextUsed: simulated.contextUsed,
      taskPlan: simulated.taskPlan
        ? {
            ...simulated.taskPlan,
            steps: simulated.taskPlan.steps.map((st, idx) => ({
              ...st,
              status: idx === 0 ? 'In progress' : 'Pending',
            })),
          }
        : undefined,
    };

    setMessagesByConv((prev) => ({
      ...prev,
      [convId]: [
        ...(prev[convId] ?? []),
        ...(userMsg ? [userMsg] : []),
        placeholderAssistant,
      ],
    }));

    stopFlagRef.current = false;
    setStopRequested(false);
    setRunningConvId(convId);
    setActiveTaskLabel(simulated.taskPlan?.title ?? 'Drafting response');

    const tokens = simulated.replyText.split(' ');
    let cursor = 0;

    streamTimerRef.current = window.setInterval(() => {
      if (stopFlagRef.current) {
        if (streamTimerRef.current !== null) {
          window.clearInterval(streamTimerRef.current);
          streamTimerRef.current = null;
        }
        const partial =
          tokens.slice(0, Math.max(4, cursor)).join(' ') +
          ' — Paused cleanly after finishing the current step.';
        setMessagesByConv((prev) => ({
          ...prev,
          [convId]: (prev[convId] ?? []).map((m) =>
            m.id === assistantMsgId
              ? {
                  ...m,
                  content: partial,
                  status: 'interrupted',
                  taskPlan: simulated.taskPlan
                    ? {
                        ...simulated.taskPlan,
                        steps: simulated.taskPlan.steps.map((st, idx) => ({
                          ...st,
                          status: idx === 0 ? 'Completed' : 'Pending',
                        })),
                      }
                    : undefined,
                }
              : m
          ),
        }));
        setRunningConvId(null);
        setStopRequested(false);
        setActiveTaskLabel(null);
        return;
      }

      cursor = Math.min(tokens.length, cursor + 3);
      const slice = tokens.slice(0, cursor).join(' ');

      if (cursor >= tokens.length) {
        if (streamTimerRef.current !== null) {
          window.clearInterval(streamTimerRef.current);
          streamTimerRef.current = null;
        }

        // Apply staged patch cleanly as proposal or direct update
        if (simulated.patch?.addReferenceCard) {
          setCards((prev) => [simulated.patch!.addReferenceCard!, ...prev]);
        }
        if (simulated.patch?.addScene) {
          setScenes((prev) => [...prev, simulated.patch!.addScene!]);
        }
        if (simulated.patch?.addShot) {
          const targetSceneId = projectScenes[0]?.id ?? simulated.patch.addShot.scene_id;
          setShots((prev) => [
            ...prev,
            { ...simulated.patch!.addShot!, scene_id: targetSceneId },
          ]);
        }
        if (simulated.patch?.addDocument) {
          setDocuments((prev) => [simulated.patch!.addDocument!, ...prev]);
        }
        if (simulated.patch?.addEntity) {
          setEntities((prev) => [...prev, simulated.patch!.addEntity!]);
        }

        setMessagesByConv((prev) => ({
          ...prev,
          [convId]: (prev[convId] ?? []).map((m) =>
            m.id === assistantMsgId
              ? {
                  ...m,
                  content: simulated.replyText,
                  status: simulated.status,
                  contextUsed: simulated.contextUsed,
                  taskPlan: simulated.taskPlan,
                  approvalCard: simulated.approvalCard,
                  assumptionsCard: simulated.assumptionsCard,
                  discoveryChips: simulated.discoveryChips,
                  deliveryChoice: simulated.deliveryChoice,
                  artifactLinks: simulated.artifactLinks,
                  failureReport: simulated.failureReport,
                  promptCard: simulated.patch?.addReferenceCard
                    ? {
                        cardId: simulated.patch.addReferenceCard.id,
                        title: simulated.patch.addReferenceCard.title,
                        mediaKind: simulated.patch.addReferenceCard.mediaKind,
                        aspectRatio: simulated.patch.addReferenceCard.aspectRatio,
                        preview: simulated.patch.addReferenceCard.previewSummary,
                        promptText: [
                          simulated.patch.addReferenceCard.generalPrompt,
                          simulated.patch.addReferenceCard.negativePrompt
                            ? `Negative prompt: ${simulated.patch.addReferenceCard.negativePrompt}`
                            : '',
                        ].filter(Boolean).join('\n\n'),
                      }
                    : undefined,
                }
              : m
          ),
        }));

        if (simulated.status === 'complete' && simulated.approvalCard) {
          recordActivity(
            activeProject,
            `Dramora staged "${simulated.approvalCard.title}" for review`
          );
        }

        setRunningConvId(null);
        setStopRequested(false);
        setActiveTaskLabel(null);
      } else {
        setMessagesByConv((prev) => ({
          ...prev,
          [convId]: (prev[convId] ?? []).map((m) =>
            m.id === assistantMsgId ? { ...m, content: slice } : m
          ),
        }));
      }
    }, 55);
  };

  const chatRuntime: ChatRuntime = {
    messages: messagesByConv[activeConversationId] ?? [],
    isRunning: runningConvId === activeConversationId,
    stopRequested,
    activeTaskLabel,
    sendMessage: (text, deliveryChoice) => {
      if (!activeConversationId) return;
      executeDramoraTurn(text, activeConversationId, deliveryChoice);
    },
    stop: () => {
      stopFlagRef.current = true;
      setStopRequested(true);
    },
    retry: (messageId) => {
      const list = messagesByConv[activeConversationId] ?? [];
      const idx = messageId
        ? list.findIndex((m) => m.id === messageId)
        : list.length - 1;
      const prevUser = [...list.slice(0, idx)]
        .reverse()
        .find((m) => m.role === 'user');
      executeDramoraTurn(
        prevUser && !prevUser.content.toLowerCase().includes('simulate failure')
          ? prevUser.content
          : 'Continue preparing the structured scene & prompt deliverable.',
        activeConversationId,
        undefined,
        true
      );
    },
    continueTask: () => {
      executeDramoraTurn(
        'Continue and finish the paused creative proposal cleanly.',
        activeConversationId,
        undefined,
        true
      );
    },
  };

  const handleApprovalAction = (
    messageId: string,
    card: ApprovalCard,
    action: 'approve' | 'edit' | 'regenerate'
  ) => {
    if (action === 'edit') {
      setActiveSurface(card.targetSurface);
      return;
    }

    if (action === 'approve') {
      setMessagesByConv((prev) => ({
        ...prev,
        [activeConversationId]: (prev[activeConversationId] ?? []).map((m) =>
          m.id === messageId && m.approvalCard
            ? {
                ...m,
                approvalCard: {
                  ...m.approvalCard,
                  status: 'Approved',
                  factClass: 'Established fact',
                },
                taskPlan: m.taskPlan
                  ? {
                      ...m.taskPlan,
                      steps: m.taskPlan.steps.map((s) => ({
                        ...s,
                        status: 'Completed',
                      })),
                    }
                  : undefined,
              }
            : m
        ),
      }));

      if (card.targetType === 'reference_card' && card.targetId) {
        setCards((prev) =>
          prev.map((c) =>
            c.id === card.targetId ? { ...c, status: 'Approved' } : c
          )
        );
      } else if (card.targetType === 'scene' && card.targetId) {
        setScenes((prev) =>
          prev.map((s) =>
            s.id === card.targetId ? { ...s, status: 'Canon' } : s
          )
        );
      }
      recordActivity(activeProject, `Approved "${card.title}"`);
      return;
    }

    // Regenerate
    setMessagesByConv((prev) => ({
      ...prev,
      [activeConversationId]: (prev[activeConversationId] ?? []).map((m) =>
        m.id === messageId && m.approvalCard
          ? {
              ...m,
              approvalCard: {
                ...m.approvalCard,
                status: 'Regenerate requested',
              },
            }
          : m
      ),
    }));
    executeDramoraTurn(
      `Regenerate an alternative approach for "${card.title}".`,
      activeConversationId
    );
  };

  const handleAssumptionsAction = (
    messageId: string,
    action: 'accept' | 'change' | 'proceed'
  ) => {
    setMessagesByConv((prev) => ({
      ...prev,
      [activeConversationId]: (prev[activeConversationId] ?? []).map((m) =>
        m.id === messageId && m.assumptionsCard
          ? {
              ...m,
              assumptionsCard: {
                ...m.assumptionsCard,
                status: action === 'change' ? 'Changed' : 'Accepted',
              },
            }
          : m
      ),
    }));

    if (action === 'accept' || action === 'proceed') {
      executeDramoraTurn(
        'Accept assumptions and proceed with staged creative material.',
        activeConversationId
      );
    }
  };

  const handleAskDramora = (prompt: string) => {
    setDramoraPresentation('open');
    if (activeConversationId) {
      executeDramoraTurn(prompt, activeConversationId);
    }
  };

  const handleRestoreVersion = (versionId: string) => {
    const res = restoreVersionNonDestructive(
      versions,
      versionId,
      `Today, ${formatNowTime()}`,
      session.user?.name ?? 'Maya Lin'
    );
    if (!res.restoredEntry) return;
    setVersions(res.versions);
    recordActivity(activeProject, `Restored checkpoint "${res.restoredEntry.label}"`);
  };

  const handleSaveNamedVersion = (
    label: string,
    description: string,
    targetKind: VersionEntry['targetKind']
  ) => {
    const spLines = tiptapJsonToPlainText(activeScreenplay.contentJson)
      .split('\n')
      .slice(0, 14);
    const entry: VersionEntry = {
      id: uid('ver'),
      project_id: activeProject.id,
      targetKind,
      targetId: activeProject.id,
      label,
      kind: 'Named version',
      timestamp: `Today, ${formatNowTime()}`,
      author: session.user?.name ?? 'Maya Lin',
      description: description || 'Manual snapshot created by user.',
      snapshotJson: { projectTitle: activeProject.title },
      snapshotLines:
        spLines.length > 0
          ? spLines
          : [activeProject.title, activeProject.description],
    };
    setVersions((prev) => [entry, ...prev]);
    recordActivity(activeProject, `Saved named version "${label}"`);
  };

  const handleSyncScenesFromScript = (sluglines: string[]) => {
    if (sluglines.length === 0) return;
    const existingSet = new Set(
      projectScenes.map((s) => (s.slugline ?? s.title).toUpperCase())
    );
    const additions: SceneRecord[] = sluglines
      .filter((sl) => !existingSet.has(sl.toUpperCase()))
      .map((sl, idx) => ({
        id: uid('scene'),
        project_id: activeProject.id,
        title: sl.replace(/^(INT\.|EXT\.|INT\.\/EXT\.)\s*/i, '').slice(0, 48),
        slugline: sl,
        location: sl.split('-')[0]?.replace(/^(INT\.|EXT\.)\s*/i, '').trim() || sl,
        timeOfDay: sl.includes('NIGHT')
          ? 'Night'
          : sl.includes('DAWN')
          ? 'Dawn'
          : 'Day',
        mood: 'Synced from Screenplay',
        summary: 'Created from screenplay scene heading.',
        durationSec: 20,
        status: 'Draft',
        entity_ids: [],
        reference_card_ids: [],
        linked_document_ids: [],
        storyOrder: projectScenes.length + idx + 1,
        shootingOrder: projectScenes.length + idx + 1,
        provenance: 'User',
      }));
    if (additions.length > 0) {
      setScenes((prev) => [...prev, ...additions]);
      recordActivity(
        activeProject,
        `Synced ${additions.length} new scene(s) from Screenplay`
      );
    }
  };

  const handleExportJsonBackup = () => {
    const bundle = {
      exportedAt: new Date().toISOString(),
      product: 'Dramora',
      projects,
      documents,
      screenplays,
      entities,
      cards,
      profiles,
      packs,
      scenes,
      shots,
      segments,
      timelineEvents,
      settings,
    };
    const blob = new Blob([JSON.stringify(bundle, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `dramora-backup-${formatDateStamp()}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  // Unauthenticated / Legal Views
  if (
    route === 'landing' ||
    route === 'signin' ||
    route === 'signup' ||
    route === 'terms' ||
    route === 'privacy'
  ) {
    return (
      <>
        {route === 'landing' ? (
          <LandingPage
            session={session}
            onNavigate={(next) => setRoute(next)}
            onStartNewProject={() => {
              if (session.signedIn && !session.sessionExpired) {
                setRoute('dashboard');
                setNewProjectOpen(true);
              } else {
                setPendingNewProject(true);
                setRoute('signin');
              }
            }}
          />
        ) : (
          <AuthViews
            route={route}
            sessionExpired={session.sessionExpired}
            onNavigate={(next) => setRoute(next)}
            onCompleteSignIn={handleCompleteSignIn}
          />
        )}
      </>
    );
  }

  // Signed-in session expired recovery screen
  if (session.sessionExpired) {
    return (
      <AuthViews
        route="signin"
        sessionExpired
        onNavigate={(next) => setRoute(next)}
        onCompleteSignIn={handleCompleteSignIn}
      />
    );
  }

  const contextChipLabel =
    route === 'workspace'
      ? `${activeProject.title} · ${activeSurface.replace('_', ' ')}`
      : 'All Projects · Dashboard';

  return (
    <div className="flex h-screen overflow-hidden bg-[#131314] text-[#E3E3E3]">
      <Sidebar
        activeRoute={route}
        activeProject={route === 'workspace' ? activeProject : null}
        activeSurface={activeSurface}
        projects={projects}
        conversations={projectConversations}
        activeConversationId={activeConversationId}
        session={session}
        collapsed={sidebarCollapsed}
        mobileOpen={mobileSidebarOpen}
        onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
        onCloseMobile={() => setMobileSidebarOpen(false)}
        onNavigate={(next) => setRoute(next)}
        onOpenProject={handleOpenProject}
        onSelectSurface={(surface) => {
          setRoute('workspace');
          setActiveSurface(surface);
        }}
        onSelectConversation={(convId) => {
          setActiveConversationByProject((prev) => ({
            ...prev,
            [activeProject.id]: convId,
          }));
          setDramoraPresentation('open');
        }}
        onNewConversation={() => {
          handleNewConversation();
          setDramoraPresentation('open');
        }}
        onRenameConversation={handleRenameConversation}
        onOpenVersionHistory={() => setVersionDrawerOpen(true)}
        onOpenNewProject={() => setNewProjectOpen(true)}
        onSignOut={handleSignOut}
      />

      <div className="flex flex-1 flex-col min-w-0 overflow-hidden">
        {/* Mobile Header for Non-Workspace Routes */}
        {route !== 'workspace' && (
          <header className="flex h-14 items-center justify-between border-b border-white/[0.06] bg-[#131314] px-4 lg:hidden">
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => setMobileSidebarOpen(true)}
                aria-label="Open navigation menu"
                className="flex h-9 w-9 items-center justify-center rounded-full text-[#9AA0A6] hover:bg-[#282A2C] hover:text-[#F1F3F4]"
              >
                <Menu className="h-4 w-4" />
              </button>
              <DramoraMark size={18} className="text-[#E3E3E3]" />
              <span className="font-display text-sm font-semibold text-[#F1F3F4]">
                DRAMORA
              </span>
            </div>
            {dramoraPresentation === 'closed' && (
              <button
                type="button"
                onClick={() => setDramoraPresentation('open')}
                className="rounded-full bg-[#A8C7FA] px-3 py-1 text-xs font-semibold text-[#131314]"
              >
                Open Dramora
              </button>
            )}
          </header>
        )}

        <div className="flex-1 overflow-y-auto">
          {route === 'dashboard' && (
            <DashboardView
              user={session.user ?? DEMO_USER}
              projects={projects}
              activity={activity}
              onOpenNewProject={() => setNewProjectOpen(true)}
              onOpenProject={handleOpenProject}
              onOpenStudioOverview={(studio) =>
                setRoute(studio === 'ai_video' ? 'ai_video_studio' : 'film_studio')
              }
              onStartWithPrompt={(prompt, studio) => {
                const target =
                  projects.find(
                    (p) => p.studio === studio && p.status === 'active'
                  ) ?? projects[0];
                if (target) {
                  setActiveProjectId(target.id);
                  setRoute('workspace');
                  setActiveSurface('overview');
                  setDramoraPresentation('open');
                  const targetConv =
                    activeConversationByProject[target.id] ??
                    conversations.find((c) => c.project_id === target.id)?.id;
                  if (targetConv) {
                    executeDramoraTurn(prompt, targetConv);
                  }
                }
              }}
            />
          )}

          {route === 'ai_video_studio' && (
            <ProjectsView
              projects={projects}
              initialFilter="ai_video"
              heading="AI Video Studio"
              subtitle="Scenes, shot breakdowns, generation segments, visual reference cards, and external platform notes."
              onOpenProject={handleOpenProject}
              onOpenNewProject={() => setNewProjectOpen(true)}
            />
          )}

          {route === 'film_studio' && (
            <ProjectsView
              projects={projects}
              initialFilter="film"
              heading="Film Studio"
              subtitle="Story architecture, screenplay editor, Fountain import/export, worldbuilding, and production prep."
              onOpenProject={handleOpenProject}
              onOpenNewProject={() => setNewProjectOpen(true)}
            />
          )}

          {route === 'projects' && (
            <ProjectsView
              projects={projects}
              initialFilter="all"
              onOpenProject={handleOpenProject}
              onOpenNewProject={() => setNewProjectOpen(true)}
            />
          )}

          {route === 'settings' && (
            <SettingsView
              session={session}
              settings={settings}
              activeProject={activeProject}
              projectCount={projects.filter((p) => p.status === 'active').length}
              documentCount={documents.filter((d) => !d.archived).length}
              cardCount={cards.filter((c) => c.status !== 'Archived').length}
              onUpdateSettings={(patch) => {
                setSettings((prev) => ({ ...prev, ...patch }));
                if (patch.defaultAutonomy) {
                  setAutonomy(patch.defaultAutonomy);
                }
              }}
              onExportJsonBackup={handleExportJsonBackup}
              onArchiveProject={handleArchiveProject}
              onSimulateSessionExpired={() => {
                const expired: AuthSession = {
                  ...session,
                  sessionExpired: true,
                };
                setSession(expired);
                savePersistedSession(expired);
              }}
              onDeleteAccount={() => {
                const cleared: AuthSession = {
                  signedIn: false,
                  user: null,
                  sessionExpired: false,
                };
                setSession(cleared);
                savePersistedSession(cleared);
                setRoute('landing');
              }}
              onNavigate={(next) => setRoute(next)}
            />
          )}

          {route === 'workspace' && (
            <ProjectWorkspace
              project={activeProject}
              activeSurface={activeSurface}
              settings={settings}
              dramoraPresentation={dramoraPresentation}
              documents={projectDocuments}
              folders={projectFolders}
              screenplay={activeScreenplay}
              cards={projectCards}
              profiles={projectProfiles}
              packs={projectPacks}
              entities={projectEntities}
              scenes={projectScenes}
              shots={projectShots}
              segments={projectSegments}
              timelineEvents={projectTimeline}
              findings={projectFindings}
              platformResearch={platformResearch}
              onSelectSurface={(surface) => setActiveSurface(surface)}
              onOpenMobileSidebar={() => setMobileSidebarOpen(true)}
              onOpenVersionHistory={() => setVersionDrawerOpen(true)}
              onOpenDramora={() => setDramoraPresentation('open')}
              onAskDramora={handleAskDramora}
              onUpdateProject={handleUpdateProject}
              onArchiveProject={handleArchiveProject}
              onCreateDocument={(doc) => {
                setDocuments((prev) => [doc, ...prev]);
                recordActivity(activeProject, `Created document "${doc.title}"`);
              }}
              onUpdateDocument={(doc, checkpointLabel) => {
                setDocuments((prev) =>
                  prev.map((d) => (d.id === doc.id ? doc : d))
                );
                if (checkpointLabel) {
                  setVersions((prev) => [
                    {
                      id: uid('ver'),
                      project_id: activeProject.id,
                      targetKind: 'document',
                      targetId: doc.id,
                      label: checkpointLabel,
                      kind: 'AI checkpoint',
                      timestamp: `Today, ${formatNowTime()}`,
                      author: session.user?.name ?? 'Maya Lin',
                      description: `Accepted diff on "${doc.title}".`,
                      snapshotJson: doc.contentJson,
                      snapshotLines: tiptapJsonToPlainText(doc.contentJson).split('\n'),
                    },
                    ...prev,
                  ]);
                }
              }}
              onDuplicateDocument={(doc) => {
                const copy: ProjectDocument = {
                  ...doc,
                  id: uid('doc'),
                  title: `${doc.title} (Copy)`,
                  updated_at: 'Just now',
                  provenance: 'User',
                };
                setDocuments((prev) => [copy, ...prev]);
              }}
              onCreateFolder={(name) =>
                setFolders((prev) => [
                  ...prev,
                  { id: uid('fld'), project_id: activeProject.id, name },
                ])
              }
              onOpenConversionReport={(text) => setConversionReportModal(text)}
              onUpdateScreenplay={(sp, checkpointLabel) => {
                setScreenplays((prev) => ({
                  ...prev,
                  [activeProject.id]: sp,
                }));
                if (checkpointLabel) {
                  setVersions((prev) => [
                    {
                      id: uid('ver'),
                      project_id: activeProject.id,
                      targetKind: 'screenplay',
                      targetId: sp.id,
                      label: checkpointLabel,
                      kind: 'AI checkpoint',
                      timestamp: `Today, ${formatNowTime()}`,
                      author: session.user?.name ?? 'Maya Lin',
                      description: 'Screenplay checkpoint saved.',
                      snapshotJson: sp.contentJson,
                      snapshotLines: tiptapJsonToPlainText(sp.contentJson).split('\n'),
                    },
                    ...prev,
                  ]);
                }
              }}
              onSyncScenesFromScript={handleSyncScenesFromScript}
              onCreateCard={(card) => {
                setCards((prev) => [card, ...prev]);
                recordActivity(activeProject, `Created reference card "${card.title}"`);
              }}
              onUpdateCard={(card) =>
                setCards((prev) =>
                  prev.map((c) => (c.id === card.id ? card : c))
                )
              }
              onCreateProfile={(profile) =>
                setProfiles((prev) => [...prev, profile])
              }
              onCreatePack={(pack) => {
                setPacks((prev) => [pack, ...prev]);
                recordActivity(activeProject, `Built pack "${pack.title}"`);
              }}
              onCreateEntity={(entity) => {
                setEntities((prev) => [...prev, entity]);
                recordActivity(activeProject, `Added entity "${entity.name}"`);
              }}
              onUpdateEntity={(entity) =>
                setEntities((prev) =>
                  prev.map((e) => (e.id === entity.id ? entity : e))
                )
              }
              onCreateTimelineEvent={(ev) =>
                setTimelineEvents((prev) => [...prev, ev])
              }
              onCreateScene={(sc) => setScenes((prev) => [...prev, sc])}
              onUpdateScene={(sc) =>
                setScenes((prev) => prev.map((s) => (s.id === sc.id ? sc : s)))
              }
              onDeleteScene={(scId) => {
                setScenes((prev) => prev.filter((s) => s.id !== scId));
                setShots((prev) => prev.filter((sh) => sh.scene_id !== scId));
              }}
              onCreateShot={(sh) => setShots((prev) => [...prev, sh])}
              onUpdateShot={(sh) =>
                setShots((prev) => prev.map((s) => (s.id === sh.id ? sh : s)))
              }
              onDeleteShot={(shId) =>
                setShots((prev) => prev.filter((s) => s.id !== shId))
              }
              onReorderShots={(reorderedForScene) => {
                const sceneId = reorderedForScene[0]?.scene_id;
                if (!sceneId) return;
                setShots((prev) => {
                  const others = prev.filter((s) => s.scene_id !== sceneId);
                  return [...others, ...reorderedForScene];
                });
              }}
              onCreateSegment={(seg) => setSegments((prev) => [...prev, seg])}
              onUpdateSegment={(seg) =>
                setSegments((prev) =>
                  prev.map((s) => (s.id === seg.id ? seg : s))
                )
              }
              onDeleteSegment={(segId) =>
                setSegments((prev) => prev.filter((s) => s.id !== segId))
              }
              onReplaceFindings={(nextFindings) => {
                setFindings((prev) => [
                  ...prev.filter((f) => f.project_id !== activeProject.id),
                  ...nextFindings,
                ]);
              }}
              onUpdateFindingStatus={(findingId, status) =>
                setFindings((prev) =>
                  prev.map((f) =>
                    f.id === findingId ? { ...f, status } : f
                  )
                )
              }
              onUpdateSettings={(patch) =>
                setSettings((prev) => ({ ...prev, ...patch }))
              }
            />
          )}
        </div>
      </div>

      {/* Floating Dramora (Closed / Open / Minimised) */}
      <DramoraFloating
        presentation={dramoraPresentation}
        projectTitle={activeProject.title}
        studio={activeProject.studio}
        activeSurface={activeSurface}
        contextChipLabel={contextChipLabel}
        conversations={projectConversations}
        activeConversationId={activeConversationId}
        runtime={chatRuntime}
        autonomy={autonomy}
        quotaReached={settings.simulateQuotaReached}
        onChangePresentation={setDramoraPresentation}
        onSelectConversation={(convId) =>
          setActiveConversationByProject((prev) => ({
            ...prev,
            [activeProject.id]: convId,
          }))
        }
        onNewConversation={handleNewConversation}
        onRenameConversation={handleRenameConversation}
        onChangeAutonomy={setAutonomy}
        onNavigateSurface={(surface) => {
          setRoute('workspace');
          setActiveSurface(surface);
        }}
        onApprovalAction={handleApprovalAction}
        onAssumptionsAction={handleAssumptionsAction}
      />

      {/* Two-Choice New Project Dialog */}
      <NewProjectDialog
        open={newProjectOpen}
        onClose={() => setNewProjectOpen(false)}
        onSelectStudio={handleCreateProject}
      />

      {/* Version History Drawer */}
      <VersionHistoryDrawer
        open={versionDrawerOpen}
        projectTitle={activeProject.title}
        versions={projectVersions}
        onClose={() => setVersionDrawerOpen(false)}
        onRestoreVersion={handleRestoreVersion}
        onSaveNamedVersion={handleSaveNamedVersion}
      />

      {/* Conversion Report Modal */}
      <Dialog
        open={Boolean(conversionReportModal)}
        onOpenChange={(open) => !open && setConversionReportModal(null)}
      >
        <DialogContent
          onClose={() => setConversionReportModal(null)}
          className="max-w-md"
        >
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <FileCheck2 className="h-4 w-4 text-[#A8C7FA]" />
              <span>Conversion & Export Report</span>
            </DialogTitle>
            <DialogDescription>
              Summary of lossless and simplified elements during document
              conversion.
            </DialogDescription>
          </DialogHeader>
          <p className="mt-3 rounded-xl border border-white/10 bg-[#131314] p-3 text-xs text-[#C4C7C5] leading-relaxed">
            {conversionReportModal}
          </p>
          <div className="mt-4 flex justify-end">
            <Button
              type="button"
              size="sm"
              onClick={() => setConversionReportModal(null)}
            >
              Done
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
