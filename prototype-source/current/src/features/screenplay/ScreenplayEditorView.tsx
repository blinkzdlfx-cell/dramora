import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  EditorContent,
  Node,
  mergeAttributes,
  useEditor,
} from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import {
  AlertTriangle,
  Download,
  Eye,
  Maximize2,
  Minimize2,
  Plus,
  Sparkles,
  Upload,
} from 'lucide-react';
import type {
  AutosaveState,
  EntityRecord,
  SceneRecord,
  ScreenplayDocument,
  TiptapJSONContent,
  WorkspaceSettings,
} from '../../types';
import {
  type ConversionReport,
  exportScreenplayJsonToFountain,
  extractNodeText,
  parseFountainToScreenplayJson,
  tiptapJsonToPlainText,
} from '../../lib/fountain';
import { countWordsFromText } from '../../lib/utils';
import { AutosaveStatusBadge } from '../../components/AutosaveStatusBadge';
import { DiffReviewModal } from '../../components/DiffReviewModal';
import { Button } from '../../components/ui/button';

// Custom Tiptap Screenplay Node Extensions (Item 20: stored strictly as structured JSON)
const createScreenplayNode = (
  name: string,
  cssClass: string,
  nextOnEnter: string
) =>
  Node.create({
    name,
    group: 'block',
    content: 'inline*',
    parseHTML() {
      return [{ tag: `div[data-sp-type="${name}"]` }];
    },
    renderHTML({ HTMLAttributes }) {
      return [
        'div',
        mergeAttributes(HTMLAttributes, {
          'data-sp-type': name,
          class: cssClass,
        }),
        0,
      ];
    },
    addKeyboardShortcuts() {
      return {
        Tab: () => {
          const cycle: Record<string, string> = {
            sceneHeading: 'action',
            action: 'character',
            character: 'dialogue',
            dialogue: 'parenthetical',
            parenthetical: 'transition',
            transition: 'shotDirection',
            shotDirection: 'sceneHeading',
          };
          const target = cycle[name] ?? 'action';
          return this.editor.commands.setNode(target);
        },
        Enter: () => {
          return this.editor
            .chain()
            .splitBlock()
            .setNode(nextOnEnter)
            .run();
        },
      };
    },
  });

const ScreenplayStarterKit = StarterKit.configure({
  blockquote: false,
  bold: false,
  bulletList: false,
  code: false,
  codeBlock: false,
  heading: false,
  horizontalRule: false,
  italic: false,
  listItem: false,
  orderedList: false,
  paragraph: false,
  strike: false,
});

const SceneHeadingNode = createScreenplayNode(
  'sceneHeading',
  'font-mono font-semibold uppercase tracking-wide text-[#F1F3F4] pt-5 pb-1',
  'action'
);
const ActionNode = createScreenplayNode(
  'action',
  'font-mono text-[#D2D5D9] leading-relaxed py-1',
  'action'
);
const CharacterNode = createScreenplayNode(
  'character',
  'font-mono font-semibold uppercase text-[#E3E3E3] pl-[26%] sm:pl-[32%] pt-3',
  'dialogue'
);
const DialogueNode = createScreenplayNode(
  'dialogue',
  'font-mono text-[#E3E3E3] pl-[12%] sm:pl-[18%] pr-[10%] sm:pr-[16%] leading-relaxed py-0.5',
  'action'
);
const ParentheticalNode = createScreenplayNode(
  'parenthetical',
  'font-mono text-[#9AA0A6] pl-[20%] sm:pl-[26%]',
  'dialogue'
);
const TransitionNode = createScreenplayNode(
  'transition',
  'font-mono uppercase text-[#9AA0A6] text-right pt-2',
  'sceneHeading'
);
const ShotDirectionNode = createScreenplayNode(
  'shotDirection',
  'font-mono text-[#A8C7FA] uppercase text-xs pt-2',
  'action'
);

interface ScreenplayEditorViewProps {
  projectTitle: string;
  screenplay: ScreenplayDocument;
  scenes: SceneRecord[];
  entities: EntityRecord[];
  settings: WorkspaceSettings;
  onUpdateScreenplay: (
    next: ScreenplayDocument,
    checkpointLabel?: string
  ) => void;
  onSyncScenesFromScript: (sluglines: string[]) => void;
}

const ELEMENT_BUTTONS: Array<{ type: string; label: string }> = [
  { type: 'sceneHeading', label: 'Scene Heading' },
  { type: 'action', label: 'Action' },
  { type: 'character', label: 'Character' },
  { type: 'dialogue', label: 'Dialogue' },
  { type: 'parenthetical', label: 'Parenthetical' },
  { type: 'transition', label: 'Transition' },
  { type: 'shotDirection', label: 'Shot' },
];

export const ScreenplayEditorView: React.FC<ScreenplayEditorViewProps> = ({
  projectTitle,
  screenplay,
  scenes,
  entities,
  settings,
  onUpdateScreenplay,
  onSyncScenesFromScript,
}) => {
  const [focusMode, setFocusMode] = useState(false);
  const [previewMode, setPreviewMode] = useState(false);
  const [autosaveState, setAutosaveState] = useState<AutosaveState>('saved');
  const [conversionReport, setConversionReport] =
    useState<ConversionReport | null>(null);
  const [diffProposal, setDiffProposal] = useState<{
    existingText: string;
    proposedText: string;
    proposedJson: TiptapJSONContent;
  } | null>(null);

  const autosaveTimerRef = useRef<number | null>(null);
  const bufferedRef = useRef<TiptapJSONContent | null>(null);

  const commitJson = (json: TiptapJSONContent) => {
    if (settings.simulateOffline) {
      bufferedRef.current = json;
      setAutosaveState('offline');
      return;
    }
    onUpdateScreenplay({
      ...screenplay,
      contentJson: json,
      updated_at: 'Just now',
    });
    bufferedRef.current = null;
    setAutosaveState('saved');
  };

  useEffect(() => {
    if (!settings.simulateOffline && bufferedRef.current) {
      setAutosaveState('reconnecting');
      const t = window.setTimeout(() => {
        if (bufferedRef.current) commitJson(bufferedRef.current);
      }, 450);
      return () => window.clearTimeout(t);
    }
    setAutosaveState(settings.simulateOffline ? 'offline' : 'saved');
  }, [settings.simulateOffline]);

  const editor = useEditor(
    {
      extensions: [
        ScreenplayStarterKit,
        SceneHeadingNode,
        ActionNode,
        CharacterNode,
        DialogueNode,
        ParentheticalNode,
        TransitionNode,
        ShotDirectionNode,
      ],
      content: screenplay.contentJson as Record<string, unknown>,
      editorProps: {
        attributes: {
          class: `min-h-[420px] focus:outline-none ${
            settings.screenplayFontSize === 'Comfortable (14pt)'
              ? 'text-[14px]'
              : 'text-[13px]'
          }`,
        },
      },
      onUpdate: ({ editor: ed }) => {
        const json = ed.getJSON() as TiptapJSONContent;
        bufferedRef.current = json;
        if (settings.simulateOffline) {
          setAutosaveState('offline');
          return;
        }
        setAutosaveState('saving');
        if (autosaveTimerRef.current !== null) {
          window.clearTimeout(autosaveTimerRef.current);
        }
        autosaveTimerRef.current = window.setTimeout(() => {
          commitJson(json);
        }, 1000);
      },
    },
    [screenplay.id]
  );

  useEffect(() => {
    return () => {
      if (autosaveTimerRef.current !== null) {
        window.clearTimeout(autosaveTimerRef.current);
      }
    };
  }, []);

  const currentJson: TiptapJSONContent = editor
    ? (editor.getJSON() as TiptapJSONContent)
    : screenplay.contentJson;

  // Derived scene index & character index
  const scriptScenes = useMemo(() => {
    const out: Array<{ num: string; heading: string; summary: string }> = [];
    const nodes = currentJson.content ?? [];
    for (let i = 0; i < nodes.length; i++) {
      if (nodes[i].type === 'sceneHeading') {
        const heading = extractNodeText(nodes[i]).trim();
        const nextAction = nodes[i + 1] ? extractNodeText(nodes[i + 1]).trim() : '';
        out.push({
          num: String(out.length + 1).padStart(2, '0'),
          heading,
          summary: nextAction.slice(0, 90),
        });
      }
    }
    return out;
  }, [currentJson]);

  // Item 42: detect change impact between screenplay headings and structured Scene records
  const unlinkedHeadings = useMemo(() => {
    const existingSlugSet = new Set(
      scenes.map((s) => (s.slugline || s.title).toUpperCase())
    );
    return scriptScenes
      .map((s) => s.heading.toUpperCase())
      .filter((h) => h && !existingSlugSet.has(h));
  }, [scriptScenes, scenes]);

  const plainText = tiptapJsonToPlainText(currentJson);
  const words = countWordsFromText(plainText);
  const approxPages = Math.max(1, Math.ceil(words / 180));
  const characterNames = useMemo(
    () =>
      Array.from(
        new Set(
          (currentJson.content ?? [])
            .filter((n) => n.type === 'character')
            .map((n) => extractNodeText(n).trim().toUpperCase())
            .filter(Boolean)
        )
      ),
    [currentJson]
  );

  const handleInsertElement = (type: string) => {
    if (!editor) return;
    const defaults: Record<string, string> = {
      sceneHeading: 'INT. NEW LOCATION - NIGHT',
      action: 'Describe physical action and acoustic texture.',
      character: entities[0]?.name.toUpperCase() || 'CHARACTER',
      dialogue: 'Dialogue line.',
      parenthetical: '(beat)',
      transition: 'CUT TO:',
      shotDirection: 'SHOT: CLOSE ON HANDS',
    };
    editor
      .chain()
      .focus()
      .insertContent({
        type,
        content: [{ type: 'text', text: defaults[type] ?? '' }],
      })
      .run();
  };

  const handleSceneAiReview = () => {
    const { fountain } = exportScreenplayJsonToFountain(currentJson);
    const proposed = `${fountain}\n\n> BEAT NOTE: Tighten opening action line by 15% and keep dialogue under two sentences per turn.`;
    setDiffProposal({
      existingText: fountain,
      proposedText: proposed,
      proposedJson: parseFountainToScreenplayJson(proposed).doc,
    });
  };

  const handleExport = (fmt: 'fountain' | 'md' | 'txt' | 'json' | 'pdf' | 'docx') => {
    if (fmt === 'pdf' || fmt === 'docx') {
      setConversionReport({
        format: fmt.toUpperCase() as 'PDF' | 'DOCX',
        direction: 'export',
        totalBlocks: currentJson.content?.length ?? 0,
        warnings: [
          `${fmt.toUpperCase()} pagination requires server-side export (needs backend conversion). Export as Fountain (.fountain) or JSON immediately.`,
        ],
        unsupportedFeatures: ['Server-side PDF/DOCX typesetting'],
        needsBackendConversion: true,
      });
      return;
    }

    let body = '';
    if (fmt === 'fountain') {
      const res = exportScreenplayJsonToFountain(currentJson);
      body = res.fountain;
      setConversionReport(res.report);
    } else if (fmt === 'json') {
      body = JSON.stringify(currentJson, null, 2);
    } else {
      body = plainText;
    }

    const blob = new Blob([body], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${projectTitle.toLowerCase().replace(/\s+/g, '-')}.${fmt}`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportFountain = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const ext = file.name.split('.').pop()?.toLowerCase();
    if (ext === 'pdf' || ext === 'docx') {
      setConversionReport({
        format: ext.toUpperCase() as 'PDF' | 'DOCX',
        direction: 'import',
        totalBlocks: 0,
        warnings: [
          `${file.name} needs backend conversion. Import .fountain, .txt, or .json directly on the client.`,
        ],
        unsupportedFeatures: [`Binary ${ext.toUpperCase()} import`],
        needsBackendConversion: true,
      });
      e.target.value = '';
      return;
    }

    const text = await file.text();
    const { doc, report } = parseFountainToScreenplayJson(text);
    editor?.commands.setContent(doc as Record<string, unknown>);
    commitJson(doc);
    setConversionReport(report);
    e.target.value = '';
  };

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.06] pb-3">
        <div className="flex flex-wrap items-center gap-1">
          {ELEMENT_BUTTONS.map((btn) => (
            <button
              key={btn.type}
              type="button"
              onClick={() => handleInsertElement(btn.type)}
              className="inline-flex h-7 items-center gap-1 rounded-full px-2.5 text-[11px] font-medium text-[#C4C7C5] hover:bg-[#242629] hover:text-[#F1F3F4]"
            >
              <Plus className="h-3 w-3 text-[#A8C7FA]" />
              <span>{btn.label}</span>
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <AutosaveStatusBadge
            state={autosaveState}
            onManualSave={() => {
              if (editor) commitJson(editor.getJSON() as TiptapJSONContent);
            }}
          />

          <button
            type="button"
            onClick={handleSceneAiReview}
            className="inline-flex h-8 items-center gap-1 rounded-full px-3 text-xs font-medium text-[#A8C7FA] hover:bg-[#1E1F20]"
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>Scene AI Review</span>
          </button>

          <button
            type="button"
            onClick={() => setPreviewMode((p) => !p)}
            aria-label="Toggle formatted screenplay preview"
            className={`inline-flex h-8 items-center gap-1 rounded-full px-3 text-xs font-medium ${
              previewMode
                ? 'bg-[#282A2C] text-[#F1F3F4]'
                : 'text-[#9AA0A6] hover:bg-[#242629]'
            }`}
          >
            <Eye className="h-3.5 w-3.5" />
            <span>Preview</span>
          </button>

          <button
            type="button"
            onClick={() => setFocusMode((f) => !f)}
            aria-label={focusMode ? 'Exit focus mode' : 'Focus mode'}
            className="flex h-8 w-8 items-center justify-center rounded-full text-[#9AA0A6] hover:bg-[#242629] hover:text-[#F1F3F4]"
          >
            {focusMode ? (
              <Minimize2 className="h-4 w-4" />
            ) : (
              <Maximize2 className="h-4 w-4" />
            )}
          </button>
        </div>
      </div>

      {/* Screenplay-to-Scene change-impact notice (Item 42) */}
      {unlinkedHeadings.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#A8C7FA]/25 bg-[#1B222E] px-4 py-2.5 text-xs">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-[#A8C7FA] shrink-0" />
            <span className="text-[#E3E3E3]">
              {unlinkedHeadings.length} script scene heading
              {unlinkedHeadings.length > 1 ? 's' : ''} not yet synced to Scene
              Breakdown ({unlinkedHeadings[0]}).
            </span>
          </div>
          <Button
            size="sm"
            onClick={() => onSyncScenesFromScript(unlinkedHeadings)}
          >
            Review & Sync Scenes
          </Button>
        </div>
      )}

      {/* Conversion Report */}
      {conversionReport && (
        <div className="rounded-xl border border-white/10 bg-[#18191B] p-3 text-xs space-y-1">
          <div className="flex items-center justify-between">
            <span className="font-medium text-[#F1F3F4]">
              Conversion Report — {conversionReport.format} (
              {conversionReport.direction})
            </span>
            <button
              type="button"
              onClick={() => setConversionReport(null)}
              className="text-[#80868B] hover:text-[#E3E3E3]"
            >
              Dismiss
            </button>
          </div>
          <p className="text-[#9AA0A6] tabular-nums">
            Blocks processed: {conversionReport.totalBlocks}
          </p>
          {conversionReport.warnings.map((w, idx) => (
            <p key={idx} className="text-[#F4C46D]">
              Warning: {w}
            </p>
          ))}
          {conversionReport.unsupportedFeatures.map((u, idx) => (
            <p key={idx} className="text-[#80868B]">
              Unsupported: {u}
            </p>
          ))}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Auto-numbered Scene Navigator */}
        {!focusMode && (
          <aside className="lg:col-span-4 space-y-4">
            <div className="space-y-2 rounded-2xl border border-white/[0.06] bg-[#18191B] p-4">
              <div className="flex items-baseline justify-between">
                <h3 className="font-display text-xs font-semibold text-[#F1F3F4]">
                  Scene Navigator ({scriptScenes.length})
                </h3>
                <span className="text-[11px] text-[#80868B] tabular-nums">
                  ~{approxPages} pgs · {words} words
                </span>
              </div>
              <div className="divide-y divide-white/[0.06]">
                {scriptScenes.map((sc) => (
                  <div key={`${sc.num}-${sc.heading}`} className="py-2.5 space-y-0.5">
                    <div className="flex items-baseline gap-2">
                      {settings.showSceneNumbersInScript && (
                        <span className="font-mono text-[11px] font-semibold text-[#A8C7FA] tabular-nums">
                          {sc.num}
                        </span>
                      )}
                      <span className="font-mono text-[11px] font-medium text-[#F1F3F4] truncate">
                        {sc.heading}
                      </span>
                    </div>
                    {sc.summary && (
                      <p className="text-[11px] text-[#80868B] line-clamp-1">
                        {sc.summary}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {characterNames.length > 0 && (
              <div className="rounded-2xl border border-white/[0.06] bg-[#18191B] p-4 space-y-2">
                <h3 className="font-display text-xs font-semibold text-[#F1F3F4]">
                  Speaking Characters
                </h3>
                <div className="flex flex-wrap gap-1.5">
                  {characterNames.map((c) => (
                    <span
                      key={c}
                      className="rounded-md bg-[#242629] px-2 py-0.5 font-mono text-[11px] text-[#C4C7C5]"
                    >
                      {c}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Import / Export */}
            <div className="rounded-2xl border border-white/[0.06] bg-[#18191B] p-4 space-y-3 text-xs">
              <p className="font-medium text-[#F1F3F4]">Fountain & Formats</p>
              <div className="flex flex-wrap gap-1.5">
                {(['fountain', 'md', 'txt', 'json', 'pdf', 'docx'] as const).map(
                  (fmt) => (
                    <button
                      key={fmt}
                      type="button"
                      onClick={() => handleExport(fmt)}
                      className="inline-flex items-center gap-1 rounded-full border border-white/10 px-2.5 py-1 text-[11px] uppercase text-[#C4C7C5] hover:bg-[#242629]"
                    >
                      <Download className="h-3 w-3" />
                      <span>{fmt}</span>
                    </button>
                  )
                )}
              </div>
              <label className="inline-flex items-center gap-1.5 text-[11px] text-[#A8C7FA] cursor-pointer hover:underline">
                <Upload className="h-3.5 w-3.5" />
                <span>Import .fountain / .txt</span>
                <input
                  type="file"
                  accept=".fountain,.txt,.pdf,.docx"
                  onChange={handleImportFountain}
                  className="hidden"
                />
              </label>
            </div>
          </aside>
        )}

        {/* Screenplay Page Canvas (Tiptap Structured JSON or Formatted Preview) */}
        <div className={focusMode ? 'lg:col-span-12' : 'lg:col-span-8'}>
          <div className="mx-auto max-w-[760px] rounded-2xl border border-white/[0.06] bg-[#18191B] px-6 py-8 sm:px-14 sm:py-12">
            <div className="mb-6 border-b border-white/[0.06] pb-3 flex items-baseline justify-between text-xs text-[#80868B]">
              <span className="font-mono uppercase tracking-wider">
                {screenplay.title}
              </span>
              <span className="font-mono tabular-nums">
                Tab cycles element · Structured JSON
              </span>
            </div>

            {previewMode ? (
              <div className="space-y-2">
                {(currentJson.content ?? []).map((node, idx) => {
                  const text = extractNodeText(node);
                  const cls =
                    node.type === 'sceneHeading'
                      ? 'font-mono font-semibold uppercase text-[#F1F3F4] pt-4'
                      : node.type === 'character'
                      ? 'font-mono font-semibold uppercase text-[#E3E3E3] pl-[32%] pt-3'
                      : node.type === 'parenthetical'
                      ? 'font-mono text-[#9AA0A6] pl-[26%]'
                      : node.type === 'dialogue'
                      ? 'font-mono text-[#E3E3E3] pl-[18%] pr-[16%]'
                      : node.type === 'transition'
                      ? 'font-mono uppercase text-[#9AA0A6] text-right pt-2'
                      : node.type === 'shotDirection'
                      ? 'font-mono uppercase text-xs text-[#A8C7FA] pt-2'
                      : 'font-mono text-[#D2D5D9]';
                  return (
                    <p key={idx} className={cls}>
                      {text}
                    </p>
                  );
                })}
              </div>
            ) : (
              <EditorContent editor={editor} />
            )}
          </div>
        </div>
      </div>

      <DiffReviewModal
        open={Boolean(diffProposal)}
        title="Screenplay Scene Review"
        subtitle="Inspect proposed script pacing notes before applying."
        existingText={diffProposal?.existingText ?? ''}
        proposedText={diffProposal?.proposedText ?? ''}
        onReject={() => setDiffProposal(null)}
        onAccept={() => {
          if (diffProposal) {
            editor?.commands.setContent(
              diffProposal.proposedJson as Record<string, unknown>
            );
            onUpdateScreenplay(
              {
                ...screenplay,
                contentJson: diffProposal.proposedJson,
                updated_at: 'Just now',
              },
              'Dramora Scene Review'
            );
          }
          setDiffProposal(null);
        }}
      />
    </div>
  );
};
