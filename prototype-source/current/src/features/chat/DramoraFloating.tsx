import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowUp,
  ArrowUpRight,
  Check,
  ChevronDown,
  ChevronRight,
  Dock,
  Edit3,
  Maximize2,
  Mic,
  MicOff,
  Minimize2,
  Move,
  Pencil,
  Play,
  Plus,
  RefreshCw,
  RotateCcw,
  Square,
  X,
} from 'lucide-react';
import {
  AssistantRuntimeProvider,
  useExternalStoreRuntime,
  type ThreadMessageLike,
} from '@assistant-ui/react';
import type {
  ApprovalCard,
  AutonomyMode,
  ChatMessage,
  Conversation,
  DeliveryMode,
  StudioType,
  WorkspaceSurface,
} from '../../types';
import type { ChatRuntime } from './chatRuntime';
import { clampViewportPosition } from '../../lib/workspaceLogic';
import { DramoraMark } from '../../components/DramoraMark';

export type DramoraPresentationState = 'closed' | 'open' | 'minimised';

interface DramoraFloatingProps {
  presentation: DramoraPresentationState;
  projectTitle: string;
  studio: StudioType;
  activeSurface: WorkspaceSurface;
  contextChipLabel: string;
  conversations: Conversation[];
  activeConversationId: string;
  runtime: ChatRuntime;
  autonomy: AutonomyMode;
  quotaReached: boolean;
  onChangePresentation: (state: DramoraPresentationState) => void;
  onSelectConversation: (convId: string) => void;
  onNewConversation: () => void;
  onRenameConversation: (convId: string, nextTitle: string) => void;
  onChangeAutonomy: (mode: AutonomyMode) => void;
  onNavigateSurface: (surface: WorkspaceSurface, targetId?: string) => void;
  onApprovalAction: (
    messageId: string,
    card: ApprovalCard,
    action: 'approve' | 'edit' | 'regenerate'
  ) => void;
  onAssumptionsAction: (
    messageId: string,
    action: 'accept' | 'change' | 'proceed'
  ) => void;
}

const BUBBLE_W = 196;
const BUBBLE_H = 44;
const PANEL_W = 440;
const PANEL_H = 628;

const DELIVERY_MODES: DeliveryMode[] = [
  'Complete text response',
  'One document',
  'Multiple organised documents',
  'Progressive delivery',
];

function toThreadMessageLike(msg: ChatMessage): ThreadMessageLike {
  return {
    id: msg.id,
    role: msg.role,
    content: [{ type: 'text', text: msg.content || ' ' }],
    createdAt: new Date(),
  };
}

export const DramoraFloating: React.FC<DramoraFloatingProps> = ({
  presentation,
  projectTitle,
  studio,
  activeSurface,
  contextChipLabel,
  conversations,
  activeConversationId,
  runtime,
  autonomy,
  quotaReached,
  onChangePresentation,
  onSelectConversation,
  onNewConversation,
  onRenameConversation,
  onChangeAutonomy,
  onNavigateSurface,
  onApprovalAction,
  onAssumptionsAction,
}) => {
  const [composerText, setComposerText] = useState('');
  const [deliveryChoice, setDeliveryChoice] = useState<DeliveryMode>(
    'Complete text response'
  );
  const [isListening, setIsListening] = useState(false);
  const [dockedRight, setDockedRight] = useState(false);
  const [autonomyNotice, setAutonomyNotice] = useState(false);
  const [renamingConv, setRenamingConv] = useState(false);
  const [convDraftTitle, setConvDraftTitle] = useState('');
  const [expandedContextIds, setExpandedContextIds] = useState<
    Record<string, boolean>
  >({});
  const [isMobile, setIsMobile] = useState(
    typeof window !== 'undefined' ? window.innerWidth < 768 : false
  );

  // @assistant-ui/react ExternalStoreRuntime bridge wired to our ChatRuntime interface
  const auiRuntime = useExternalStoreRuntime({
    isRunning: runtime.isRunning,
    messages: useMemo(
      () => runtime.messages.map(toThreadMessageLike),
      [runtime.messages]
    ),
    convertMessage: (m) => m,
    onNew: async (message) => {
      const text = message.content
        .filter((p): p is { type: 'text'; text: string } => p.type === 'text')
        .map((p) => p.text)
        .join('\n')
        .trim();
      if (text) runtime.sendMessage(text, deliveryChoice);
    },
    onCancel: async () => {
      runtime.stop();
    },
  });

  const [bubblePos, setBubblePos] = useState<{ x: number; y: number }>(() => {
    if (typeof window === 'undefined') return { x: 1180, y: 800 };
    return clampViewportPosition(
      window.innerWidth - BUBBLE_W - 24,
      window.innerHeight - BUBBLE_H - 24,
      BUBBLE_W,
      BUBBLE_H,
      window.innerWidth,
      window.innerHeight,
      16
    );
  });

  const [panelPos, setPanelPos] = useState<{ x: number; y: number }>(() => {
    if (typeof window === 'undefined') return { x: 940, y: 200 };
    return clampViewportPosition(
      window.innerWidth - PANEL_W - 24,
      window.innerHeight - PANEL_H - 24,
      PANEL_W,
      PANEL_H,
      window.innerWidth,
      window.innerHeight,
      16
    );
  });

  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const panelRef = useRef<HTMLElement | null>(null);
  const lastTriggerRef = useRef<HTMLElement | null>(null);

  const bubbleDragRef = useRef<{
    startX: number;
    startY: number;
    origX: number;
    origY: number;
    moved: boolean;
  } | null>(null);
  const panelDragRef = useRef<{
    startX: number;
    startY: number;
    origX: number;
    origY: number;
  } | null>(null);

  const activeConversation =
    conversations.find((c) => c.id === activeConversationId) ??
    conversations[0];

  useEffect(() => {
    const handleResize = () => {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      setIsMobile(vw < 768);
      setBubblePos((prev) =>
        clampViewportPosition(prev.x, prev.y, BUBBLE_W, BUBBLE_H, vw, vh, 16)
      );
      setPanelPos((prev) =>
        clampViewportPosition(prev.x, prev.y, PANEL_W, PANEL_H, vw, vh, 16)
      );
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    if (presentation === 'open') {
      if (document.activeElement instanceof HTMLElement) {
        lastTriggerRef.current = document.activeElement;
      }
      messagesEndRef.current?.scrollIntoView({ behavior: 'auto' });
      const timer = window.setTimeout(() => {
        const input = panelRef.current?.querySelector('textarea');
        input?.focus();
      }, 40);
      return () => window.clearTimeout(timer);
    } else if (lastTriggerRef.current) {
      lastTriggerRef.current.focus();
      lastTriggerRef.current = null;
    }
  }, [presentation]);

  useEffect(() => {
    if (presentation === 'open') {
      messagesEndRef.current?.scrollIntoView({ behavior: 'auto' });
    }
  }, [presentation, runtime.messages.length, runtime.isRunning]);

  // Task status badge on minimised bubble
  const pendingApprovalCount = runtime.messages.filter(
    (m) => m.approvalCard?.status === 'Proposed idea'
  ).length;
  const lastMsg = runtime.messages[runtime.messages.length - 1];
  const bubbleStatusText = quotaReached
    ? 'Paused'
    : runtime.isRunning
    ? runtime.stopRequested
      ? 'Stopping'
      : 'Working'
    : pendingApprovalCount > 0
    ? `${pendingApprovalCount} review`
    : lastMsg?.status === 'interrupted'
    ? 'Stopped'
    : null;

  const handleBubblePointerDown = (
    e: React.PointerEvent<HTMLButtonElement>
  ) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    bubbleDragRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      origX: bubblePos.x,
      origY: bubblePos.y,
      moved: false,
    };
  };

  const handleBubblePointerMove = (
    e: React.PointerEvent<HTMLButtonElement>
  ) => {
    const drag = bubbleDragRef.current;
    if (!drag) return;
    const dx = e.clientX - drag.startX;
    const dy = e.clientY - drag.startY;
    if (Math.abs(dx) > 5 || Math.abs(dy) > 5) {
      drag.moved = true;
    }
    setBubblePos(
      clampViewportPosition(
        drag.origX + dx,
        drag.origY + dy,
        BUBBLE_W,
        BUBBLE_H,
        window.innerWidth,
        window.innerHeight,
        16
      )
    );
  };

  const handleBubblePointerUp = (e: React.PointerEvent<HTMLButtonElement>) => {
    const drag = bubbleDragRef.current;
    bubbleDragRef.current = null;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    if (drag && !drag.moved) {
      onChangePresentation('open');
    }
  };

  const handlePanelPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (isMobile || dockedRight) return;
    if ((e.target as HTMLElement).closest('button, select, input')) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    panelDragRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      origX: panelPos.x,
      origY: panelPos.y,
    };
  };

  const handlePanelPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = panelDragRef.current;
    if (!drag) return;
    const dx = e.clientX - drag.startX;
    const dy = e.clientY - drag.startY;
    setPanelPos(
      clampViewportPosition(
        drag.origX + dx,
        drag.origY + dy,
        PANEL_W,
        PANEL_H,
        window.innerWidth,
        window.innerHeight,
        16
      )
    );
  };

  const handlePanelPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    panelDragRef.current = null;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  };

  const handleSubmit = (e?: React.FormEvent) => {
    e?.preventDefault();
    const trimmed = composerText.trim();
    if (!trimmed || runtime.isRunning || quotaReached) return;
    runtime.sendMessage(trimmed, deliveryChoice);
    setComposerText('');
    setIsListening(false);
  };

  const toggleVoiceDictation = () => {
    if (isListening) {
      setIsListening(false);
      // Places dictated transcript into the composer for review & editing (never auto-sends)
      const transcript =
        studio === 'ai_video'
          ? 'Prepare a 6s video prompt card with 2200K sodium rim light for this scene.'
          : 'Compile an acoustic & blocking brief document for the next scene.';
      setComposerText((prev) => (prev.trim() ? `${prev.trim()} ${transcript}` : transcript));
    } else {
      setIsListening(true);
    }
  };

  if (presentation === 'closed') {
    return null;
  }

  if (presentation === 'minimised') {
    return (
      <button
        type="button"
        data-testid="dramora-minimised-bubble"
        aria-label="Reopen Dramora conversation"
        onPointerDown={handleBubblePointerDown}
        onPointerMove={handleBubblePointerMove}
        onPointerUp={handleBubblePointerUp}
        style={{
          transform: `translate3d(${bubblePos.x}px, ${bubblePos.y}px, 0)`,
          width: `${BUBBLE_W}px`,
          height: `${BUBBLE_H}px`,
          touchAction: 'none',
        }}
        className="fixed left-0 top-0 z-40 flex items-center justify-between gap-2 rounded-full border border-white/15 bg-[#1E1F20]/95 px-3.5 text-xs font-medium text-[#F1F3F4] shadow-2xl backdrop-blur-md hover:border-[#A8C7FA]/60 cursor-grab active:cursor-grabbing transition-[border-color] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#A8C7FA]"
      >
        <span className="flex items-center gap-2 min-w-0">
          <DramoraMark size={16} className="text-[#E3E3E3] shrink-0" />
          <span className="font-display tracking-tight">DRAMORA</span>
        </span>
        {bubbleStatusText ? (
          <span className="rounded-full bg-[#242B38] px-2 py-0.5 text-[10px] font-medium text-[#A8C7FA] shrink-0">
            {bubbleStatusText}
          </span>
        ) : (
          <Move className="h-3.5 w-3.5 text-[#80868B] shrink-0" />
        )}
      </button>
    );
  }

  const containerStyle: React.CSSProperties = isMobile
    ? {}
    : dockedRight
    ? {
        top: '16px',
        right: '16px',
        bottom: '16px',
        width: '420px',
      }
    : {
        transform: `translate3d(${panelPos.x}px, ${panelPos.y}px, 0)`,
        left: 0,
        top: 0,
        width: `${PANEL_W}px`,
        height: `${PANEL_H}px`,
      };

  const quickChips =
    activeSurface === 'screenplay'
      ? [
          'Tighten dialogue subtext in current scene',
          'Prepare acoustic & blocking brief document',
        ]
      : activeSurface === 'references'
      ? [
          'Prepare 16:9 character sheet spec',
          'Create video prompt card for Shot 01A',
        ]
      : studio === 'ai_video'
      ? [
          'Prepare Shot & Veo 3 video prompt card',
          'Add Scene breakdown proposal',
          'Create environment look reference card',
        ]
      : [
          'Compile Director treatment document',
          'Propose next scene blocking notes',
        ];

  return (
    <AssistantRuntimeProvider runtime={auiRuntime}>
      {isMobile && (
        <div
          className="fixed inset-0 z-30 bg-black/55 backdrop-blur-[1px] md:hidden"
          onClick={() => onChangePresentation('minimised')}
          aria-hidden="true"
        />
      )}

      <section
        ref={panelRef}
        data-testid="dramora-open-panel"
        role="dialog"
        aria-modal={isMobile}
        aria-label="Dramora"
        style={containerStyle}
        className={`fixed z-40 flex flex-col overflow-hidden border border-white/10 bg-[#1B1C1E] text-[#E3E3E3] shadow-2xl ${
          isMobile
            ? 'inset-x-2 bottom-2 top-14 rounded-2xl pb-[env(safe-area-inset-bottom)]'
            : 'rounded-2xl'
        }`}
      >
        {/* Header */}
        <div
          onPointerDown={handlePanelPointerDown}
          onPointerMove={handlePanelPointerMove}
          onPointerUp={handlePanelPointerUp}
          className={`flex items-center justify-between gap-2 border-b border-white/[0.06] px-4 py-3 ${
            !isMobile && !dockedRight ? 'cursor-grab active:cursor-grabbing' : ''
          }`}
        >
          <div className="flex items-center gap-2 min-w-0">
            <DramoraMark size={18} className="text-[#E3E3E3] shrink-0" />
            <h2 className="font-display text-sm font-semibold tracking-tight text-[#F1F3F4]">
              DRAMORA
            </h2>
            <span className="truncate text-[11px] text-[#80868B]">
              · {projectTitle}
            </span>
          </div>

          <div className="flex items-center gap-0.5 shrink-0">
            <button
              type="button"
              onClick={onNewConversation}
              title="New conversation"
              aria-label="New conversation"
              className="flex h-9 w-9 sm:h-8 sm:w-8 items-center justify-center rounded-full text-[#9AA0A6] hover:bg-[#282A2C] hover:text-[#F1F3F4]"
            >
              <Plus className="h-4 w-4" />
            </button>

            {!isMobile && (
              <button
                type="button"
                onClick={() => setDockedRight((d) => !d)}
                title={dockedRight ? 'Float window' : 'Dock to right side'}
                aria-label={
                  dockedRight ? 'Float Dramora window' : 'Dock Dramora to right'
                }
                className="flex h-8 w-8 items-center justify-center rounded-full text-[#9AA0A6] hover:bg-[#282A2C] hover:text-[#F1F3F4]"
              >
                {dockedRight ? (
                  <Maximize2 className="h-3.5 w-3.5" />
                ) : (
                  <Dock className="h-3.5 w-3.5" />
                )}
              </button>
            )}

            <button
              type="button"
              onClick={() => onChangePresentation('minimised')}
              title="Minimise Dramora"
              aria-label="Minimise Dramora"
              className="flex h-9 w-9 sm:h-8 sm:w-8 items-center justify-center rounded-full text-[#9AA0A6] hover:bg-[#282A2C] hover:text-[#F1F3F4]"
            >
              <Minimize2 className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => onChangePresentation('closed')}
              title="Close Dramora"
              aria-label="Close Dramora"
              className="flex h-9 w-9 sm:h-8 sm:w-8 items-center justify-center rounded-full text-[#9AA0A6] hover:bg-[#282A2C] hover:text-[#F1F3F4]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Conversation Switcher + Autonomy Mode */}
        <div className="space-y-1.5 border-b border-white/[0.06] bg-[#161719] px-3.5 py-2">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-1 min-w-0">
              {renamingConv && activeConversation ? (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (convDraftTitle.trim()) {
                      onRenameConversation(
                        activeConversation.id,
                        convDraftTitle.trim()
                      );
                    }
                    setRenamingConv(false);
                  }}
                  className="flex items-center gap-1 flex-1"
                >
                  <input
                    value={convDraftTitle}
                    onChange={(e) => setConvDraftTitle(e.target.value)}
                    aria-label="Rename conversation"
                    autoFocus
                    className="w-36 rounded-lg border border-[#A8C7FA]/50 bg-[#1E1F20] px-2 py-1 text-[11px] text-[#F1F3F4] focus:outline-none"
                  />
                  <button
                    type="submit"
                    aria-label="Save conversation name"
                    className="flex h-6 w-6 items-center justify-center rounded-full text-[#81C995] hover:bg-[#282A2C]"
                  >
                    <Check className="h-3.5 w-3.5" />
                  </button>
                </form>
              ) : (
                <>
                  <select
                    value={activeConversation?.id ?? ''}
                    onChange={(e) => onSelectConversation(e.target.value)}
                    aria-label="Select conversation"
                    className="w-full sm:max-w-[165px] truncate rounded-full border border-white/10 bg-[#1E1F20] px-2.5 py-1 text-[11px] font-medium text-[#C4C7C5] focus:border-[#A8C7FA] focus:outline-none"
                  >
                    {conversations.map((conv) => (
                      <option key={conv.id} value={conv.id}>
                        {conv.title}
                      </option>
                    ))}
                  </select>
                  {activeConversation && (
                    <button
                      type="button"
                      onClick={() => {
                        setConvDraftTitle(activeConversation.title);
                        setRenamingConv(true);
                      }}
                      title="Rename conversation"
                      aria-label="Rename conversation"
                      className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[#80868B] hover:bg-[#282A2C] hover:text-[#E3E3E3]"
                    >
                      <Pencil className="h-3 w-3" />
                    </button>
                  )}
                </>
              )}
            </div>

            <div
              className="inline-flex w-full sm:w-auto items-center justify-between sm:justify-start rounded-full border border-white/10 bg-[#1E1F20] p-0.5"
              role="group"
              aria-label="Autonomy mode"
            >
              {(['Guided', 'Balanced', 'Autonomous'] as AutonomyMode[]).map(
                (mode) => {
                  const active = autonomy === mode;
                  return (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => {
                        onChangeAutonomy(mode);
                        setAutonomyNotice(true);
                      }}
                      className={`flex-1 sm:flex-initial rounded-full px-2.5 py-1 text-[11px] font-medium transition-colors whitespace-nowrap ${
                        active
                          ? 'bg-[#2D2F31] text-[#F1F3F4]'
                          : 'text-[#80868B] hover:text-[#E3E3E3]'
                      }`}
                    >
                      {mode}
                    </button>
                  );
                }
              )}
            </div>
          </div>

          {autonomyNotice && (
            <div className="flex items-center justify-between gap-2 text-[10px] text-[#A8C7FA]">
              <span>
                Applies to new tasks; a running task keeps its approved scope.
              </span>
              <button
                type="button"
                onClick={() => setAutonomyNotice(false)}
                className="text-[#80868B] hover:text-[#E3E3E3]"
              >
                Dismiss
              </button>
            </div>
          )}
        </div>

        {/* Message Canvas */}
        <div className="flex-1 overflow-y-auto px-4 py-4 space-y-5">
          {quotaReached && (
            <div
              role="status"
              className="rounded-xl border border-[#F4C46D]/30 bg-[#252015] p-3 text-xs space-y-1"
            >
              <p className="font-medium text-[#F4C46D]">
                AI quota reached – resets later
              </p>
              <p className="text-[#D8C395] leading-relaxed">
                New Dramora replies are paused until the free quota resets. All
                manual editing, version history, and exports remain fully usable.
              </p>
            </div>
          )}

          {runtime.messages.length === 0 ? (
            <div className="space-y-4 py-2">
              <div className="space-y-1.5">
                <p className="font-display text-sm font-semibold text-[#F1F3F4]">
                  Dramora is ready for {projectTitle}
                </p>
                <p className="text-xs text-[#9AA0A6] leading-relaxed">
                  Conversation history stays isolated per thread while reading
                  shared project context ({contextChipLabel}).
                </p>
              </div>
              <div className="divide-y divide-white/[0.06] border-t border-b border-white/[0.06]">
                {quickChips.map((chip) => (
                  <button
                    key={chip}
                    type="button"
                    disabled={quotaReached}
                    onClick={() => runtime.sendMessage(chip, deliveryChoice)}
                    className="flex w-full items-center justify-between py-2.5 px-1 text-left text-xs text-[#C4C7C5] hover:text-[#A8C7FA] disabled:opacity-40 transition-colors"
                  >
                    <span>{chip}</span>
                    <ArrowUpRight className="h-3.5 w-3.5 text-[#80868B]" />
                  </button>
                ))}
              </div>
            </div>
          ) : (
            runtime.messages.map((msg) => {
              const isUser = msg.role === 'user';
              if (isUser) {
                return (
                  <div key={msg.id} className="flex flex-col items-end space-y-1">
                    <div className="max-w-[85%] rounded-2xl bg-[#282A2C] px-3.5 py-2.5 text-xs leading-relaxed text-[#F1F3F4]">
                      <p className="whitespace-pre-wrap">{msg.content}</p>
                    </div>
                  </div>
                );
              }

              const showContext = Boolean(expandedContextIds[msg.id]);
              const isStreamingThis =
                runtime.isRunning && lastMsg?.id === msg.id;

              return (
                <div key={msg.id} className="flex items-start gap-2.5">
                  <DramoraMark
                    size={16}
                    className="mt-0.5 text-[#E3E3E3] shrink-0"
                  />
                  <div className="min-w-0 flex-1 space-y-2.5">
                    <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#80868B]">
                      <span className="font-medium text-[#C4C7C5]">
                        Dramora
                      </span>
                      <span className="tabular-nums">{msg.timestamp}</span>
                      {msg.status === 'interrupted' && (
                        <span className="rounded bg-[#2D2516] px-1.5 py-0.5 text-[10px] font-medium text-[#F4C46D]">
                          Interrupted
                        </span>
                      )}
                      {msg.status === 'failed' && (
                        <span className="rounded bg-[#331B1E] px-1.5 py-0.5 text-[10px] font-medium text-[#F2B8B5]">
                          Failed
                        </span>
                      )}
                    </div>

                    <p className="whitespace-pre-wrap text-xs leading-relaxed text-[#E3E3E3]">
                      {msg.content}
                      {isStreamingThis && (
                        <span className="ml-1 inline-block h-3 w-1.5 align-middle bg-[#A8C7FA]" />
                      )}
                    </p>

                    {msg.status === 'interrupted' && (
                      <div className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#161719] px-3 py-2 text-[11px] text-[#C4C7C5]">
                        <span>Interrupted – completed work saved</span>
                        <button
                          type="button"
                          onClick={() => runtime.continueTask(msg.id)}
                          className="inline-flex items-center gap-1 rounded-full bg-[#282A2C] px-2.5 py-1 text-[11px] font-medium text-[#A8C7FA] hover:bg-[#323539]"
                        >
                          <Play className="h-3 w-3" />
                          <span>Continue</span>
                        </button>
                      </div>
                    )}

                    {/* Task Plan Card */}
                    {msg.taskPlan && (
                      <div className="rounded-xl border border-white/[0.08] bg-[#161719] p-3 space-y-2">
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="font-medium text-[#F1F3F4]">
                            Task plan · {msg.taskPlan.title}
                          </span>
                          <span className="text-[#80868B]">
                            {msg.taskPlan.autonomyAtStart}
                          </span>
                        </div>
                        <div className="space-y-1.5">
                          {msg.taskPlan.steps.map((step) => (
                            <div
                              key={step.id}
                              className="flex items-start justify-between gap-2 text-[11px]"
                            >
                              <span className="text-[#C4C7C5]">{step.label}</span>
                              <span
                                className={`shrink-0 font-medium ${
                                  step.status === 'Completed'
                                    ? 'text-[#81C995]'
                                    : step.status === 'Needs your approval'
                                    ? 'text-[#A8C7FA]'
                                    : step.status === 'Failed – retry available'
                                    ? 'text-[#F2B8B5]'
                                    : 'text-[#80868B]'
                                }`}
                              >
                                {step.status}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Assumptions Card (Conversational Discovery) */}
                    {msg.assumptionsCard && (
                      <div className="rounded-xl border border-[#A8C7FA]/25 bg-[#19202B] p-3 space-y-2">
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="font-medium text-[#F1F3F4]">
                            Assumptions I’m making
                          </span>
                          <span className="text-[#A8C7FA]">
                            {msg.assumptionsCard.status}
                          </span>
                        </div>
                        <ul className="list-disc pl-4 space-y-1 text-[11px] text-[#C4C7C5]">
                          {msg.assumptionsCard.assumptions.map((a, idx) => (
                            <li key={idx}>{a}</li>
                          ))}
                        </ul>
                        {msg.assumptionsCard.status === 'Pending' && (
                          <div className="flex flex-wrap gap-1.5 pt-1">
                            <button
                              type="button"
                              onClick={() =>
                                onAssumptionsAction(msg.id, 'accept')
                              }
                              className="rounded-full bg-[#E3E3E3] px-2.5 py-1 text-[11px] font-medium text-[#131314] hover:bg-white"
                            >
                              Accept
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                onAssumptionsAction(msg.id, 'change')
                              }
                              className="rounded-full border border-white/15 px-2.5 py-1 text-[11px] text-[#E3E3E3] hover:bg-white/10"
                            >
                              Change
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                onAssumptionsAction(msg.id, 'proceed')
                              }
                              className="rounded-full border border-[#A8C7FA]/40 px-2.5 py-1 text-[11px] text-[#A8C7FA] hover:bg-[#A8C7FA]/10"
                            >
                              Proceed
                            </button>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Discovery Quick-Answer Chips */}
                    {msg.discoveryChips && msg.discoveryChips.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {msg.discoveryChips.map((chip) => (
                          <button
                            key={chip}
                            type="button"
                            onClick={() =>
                              runtime.sendMessage(chip, deliveryChoice)
                            }
                            className="rounded-full border border-white/10 bg-[#242629] px-2.5 py-1 text-[11px] text-[#C4C7C5] hover:border-[#A8C7FA]/60 hover:text-[#F1F3F4]"
                          >
                            {chip}
                          </button>
                        ))}
                      </div>
                    )}

                    {/* Approval Card */}
                    {msg.approvalCard && (
                      <div className="rounded-xl border border-white/10 bg-[#161719] p-3 space-y-2">
                        <div className="flex items-center justify-between gap-2 text-[11px]">
                          <span className="font-medium text-[#F1F3F4] truncate">
                            {msg.approvalCard.title}
                          </span>
                          <span
                            className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] font-medium ${
                              msg.approvalCard.status === 'Approved'
                                ? 'bg-[#192A20] text-[#81C995]'
                                : msg.approvalCard.factClass ===
                                  'Unresolved decision'
                                ? 'bg-[#2D2516] text-[#F4C46D]'
                                : 'bg-[#1F2D42] text-[#A8C7FA]'
                            }`}
                          >
                            {msg.approvalCard.status === 'Approved'
                              ? 'Established fact'
                              : msg.approvalCard.factClass}
                          </span>
                        </div>
                        <p className="text-[11px] text-[#9AA0A6]">
                          {msg.approvalCard.summary}
                        </p>
                        <p className="rounded-lg bg-[#131314] p-2 font-mono text-[11px] text-[#C4C7C5] line-clamp-3">
                          {msg.approvalCard.previewDetail}
                        </p>
                        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                          <div className="flex items-center gap-1.5">
                            {msg.approvalCard.status !== 'Approved' && (
                              <button
                                type="button"
                                onClick={() =>
                                  onApprovalAction(
                                    msg.id,
                                    msg.approvalCard!,
                                    'approve'
                                  )
                                }
                                className="inline-flex items-center gap-1 rounded-full bg-[#E3E3E3] px-2.5 py-1 text-[11px] font-medium text-[#131314] hover:bg-white"
                              >
                                <Check className="h-3 w-3" />
                                <span>Approve</span>
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() =>
                                onApprovalAction(
                                  msg.id,
                                  msg.approvalCard!,
                                  'edit'
                                )
                              }
                              className="inline-flex items-center gap-1 rounded-full border border-white/10 px-2.5 py-1 text-[11px] text-[#E3E3E3] hover:bg-[#242629]"
                            >
                              <Edit3 className="h-3 w-3" />
                              <span>Edit</span>
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                onApprovalAction(
                                  msg.id,
                                  msg.approvalCard!,
                                  'regenerate'
                                )
                              }
                              className="inline-flex items-center gap-1 rounded-full border border-white/10 px-2.5 py-1 text-[11px] text-[#9AA0A6] hover:bg-[#242629] hover:text-[#E3E3E3]"
                            >
                              <RefreshCw className="h-3 w-3" />
                              <span>Regenerate</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* 4-Part Failure Report */}
                    {msg.failureReport && (
                      <div className="rounded-xl border border-[#F2B8B5]/30 bg-[#26181A] p-3 text-[11px] space-y-1.5">
                        <div className="flex items-center gap-1.5 font-medium text-[#F2B8B5]">
                          <AlertTriangle className="h-3.5 w-3.5" />
                          <span>Task Failure Report</span>
                        </div>
                        <p className="text-[#E3E3E3]">
                          <span className="text-[#9AA0A6]">Completed:</span>{' '}
                          {msg.failureReport.completed}
                        </p>
                        <p className="text-[#E3E3E3]">
                          <span className="text-[#9AA0A6]">Not completed:</span>{' '}
                          {msg.failureReport.notCompleted}
                        </p>
                        <p className="text-[#E3E3E3]">
                          <span className="text-[#9AA0A6]">Cause:</span>{' '}
                          {msg.failureReport.cause}
                        </p>
                        <p className="text-[#E3E3E3]">
                          <span className="text-[#9AA0A6]">
                            Proposed next step:
                          </span>{' '}
                          {msg.failureReport.proposedNextStep}
                        </p>
                        {msg.failureReport.retryable && (
                          <button
                            type="button"
                            onClick={() => runtime.retry(msg.id)}
                            className="mt-1 inline-flex items-center gap-1 rounded-full bg-[#3A2224] px-3 py-1 text-[11px] font-medium text-[#F2B8B5] hover:bg-[#492B2D]"
                          >
                            <RotateCcw className="h-3 w-3" />
                            <span>Retry</span>
                          </button>
                        )}
                      </div>
                    )}

                    {/* Artifact Links */}
                    {msg.artifactLinks &&
                      msg.artifactLinks.length > 0 &&
                      !isStreamingThis && (
                        <div className="space-y-1 border-t border-white/[0.08] pt-2">
                          {msg.artifactLinks.map((link, idx) => (
                            <button
                              key={idx}
                              type="button"
                              onClick={() =>
                                onNavigateSurface(
                                  link.targetSurface,
                                  link.targetId
                                )
                              }
                              className="group flex w-full items-center justify-between gap-2 text-left"
                            >
                              <div className="min-w-0">
                                <p className="text-[11px] font-medium text-[#A8C7FA] group-hover:underline truncate">
                                  {link.label}
                                </p>
                                <p className="text-[11px] text-[#80868B] truncate">
                                  {link.summary}
                                </p>
                              </div>
                              <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-[#A8C7FA]" />
                            </button>
                          ))}
                        </div>
                      )}

                    {/* Context Used Disclosure */}
                    {msg.contextUsed && msg.contextUsed.length > 0 && (
                      <div>
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedContextIds((prev) => ({
                              ...prev,
                              [msg.id]: !prev[msg.id],
                            }))
                          }
                          className="inline-flex items-center gap-1 text-[10px] text-[#80868B] hover:text-[#C4C7C5]"
                        >
                          {showContext ? (
                            <ChevronDown className="h-3 w-3" />
                          ) : (
                            <ChevronRight className="h-3 w-3" />
                          )}
                          <span>
                            Context used ({msg.contextUsed.length})
                          </span>
                        </button>
                        {showContext && (
                          <ul className="mt-1 pl-4 text-[10px] text-[#80868B] list-disc space-y-0.5">
                            {msg.contextUsed.map((item, idx) => (
                              <li key={idx}>{item}</li>
                            ))}
                          </ul>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              );
            })
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Composer + Context Chip + Delivery Selector + Contextual Notices */}
        <form onSubmit={handleSubmit} className="p-3 pt-1.5 space-y-2 border-t border-white/[0.06]">
          {/* Context Chip & Delivery Choice */}
          <div className="flex flex-wrap items-center justify-between gap-2 px-1">
            <span
              title={`Context: ${contextChipLabel}`}
              className="inline-flex items-center gap-1 rounded-full bg-[#242629] px-2.5 py-0.5 text-[10px] text-[#C4C7C5] max-w-[215px]"
            >
              <span className="truncate">Context: {contextChipLabel}</span>
            </span>
            <select
              value={deliveryChoice}
              onChange={(e) =>
                setDeliveryChoice(e.target.value as DeliveryMode)
              }
              aria-label="Delivery preference"
              className="rounded-full border border-white/10 bg-[#161719] px-2 py-0.5 text-[10px] text-[#9AA0A6] focus:border-[#A8C7FA] focus:outline-none"
            >
              {DELIVERY_MODES.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>

          <div className="rounded-2xl border border-white/10 bg-[#242528] p-2.5 focus-within:border-[#A8C7FA]/50 transition-colors">
            {isListening && (
              <div className="mb-1.5 flex items-center justify-between rounded-lg bg-[#1B1C1E] px-2.5 py-1 text-xs text-[#A8C7FA]">
                <span>Recording voice note to text...</span>
                <button
                  type="button"
                  onClick={toggleVoiceDictation}
                  className="font-medium hover:underline"
                >
                  Insert transcript
                </button>
              </div>
            )}

            <textarea
              rows={2}
              value={composerText}
              disabled={quotaReached}
              onChange={(e) => setComposerText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleSubmit();
                }
              }}
              placeholder={
                quotaReached
                  ? 'AI quota reached – resets later'
                  : 'Ask Dramora...'
              }
              aria-label="Message Dramora"
              className="w-full resize-none bg-transparent px-1.5 py-1 text-xs text-[#F1F3F4] placeholder-[#80868B] focus:outline-none disabled:opacity-50"
            />

            <div className="mt-1 flex items-center justify-between gap-2">
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  disabled={quotaReached}
                  onClick={toggleVoiceDictation}
                  aria-label={
                    isListening ? 'Insert voice transcript' : 'Dictate into composer'
                  }
                  title={
                    isListening
                      ? 'Stop & insert transcript for review'
                      : 'Voice note to composer text'
                  }
                  className={`flex h-9 w-9 sm:h-8 sm:w-8 items-center justify-center rounded-full transition-colors disabled:opacity-40 ${
                    isListening
                      ? 'bg-[#A8C7FA]/20 text-[#A8C7FA]'
                      : 'text-[#9AA0A6] hover:bg-[#303236] hover:text-[#E3E3E3]'
                  }`}
                >
                  {isListening ? (
                    <MicOff className="h-4 w-4" />
                  ) : (
                    <Mic className="h-4 w-4" />
                  )}
                </button>
              </div>

              {runtime.isRunning ? (
                <button
                  type="button"
                  onClick={runtime.stop}
                  aria-label="Stop"
                  title={
                    runtime.stopRequested
                      ? 'Stop requested – finishing step safely'
                      : 'Stop'
                  }
                  className="inline-flex h-9 sm:h-8 items-center gap-1.5 rounded-full bg-[#3A2828] px-3 text-[11px] font-medium text-[#F2B8B5] hover:bg-[#493232] transition-colors"
                >
                  <Square className="h-3 w-3 fill-current" />
                  <span>
                    {runtime.stopRequested ? 'Stopping...' : 'Stop'}
                  </span>
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={!composerText.trim() || quotaReached}
                  aria-label="Send"
                  title="Send"
                  className="flex h-9 w-9 sm:h-8 sm:w-8 items-center justify-center rounded-full bg-[#E3E3E3] text-[#131314] hover:bg-white disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                >
                  <ArrowUp className="h-4 w-4" />
                </button>
              )}
            </div>
          </div>

          {!runtime.isRunning && (
            <div className="flex flex-wrap gap-1 px-1">
              {quickChips.slice(0, 2).map((chip) => (
                <button
                  key={chip}
                  type="button"
                  disabled={quotaReached}
                  onClick={() => setComposerText(chip)}
                  className="rounded-full bg-[#161719] px-2.5 py-0.5 text-[10px] text-[#9AA0A6] hover:text-[#E3E3E3] disabled:opacity-40"
                >
                  {chip}
                </button>
              ))}
            </div>
          )}

          {/* Required Contextual Notices (Item 17) */}
          <div className="space-y-0.5 px-1 text-[10px] text-[#757B82] leading-tight">
            <p>AI-generated content can be inaccurate – review before use.</p>
            <p>
              Your project content is processed by external AI providers; Dramora
              does not use your private projects to train its own AI.
            </p>
          </div>
        </form>
      </section>
    </AssistantRuntimeProvider>
  );
};
