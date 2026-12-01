import React, { useEffect, useRef, useState } from 'react';
import { EditorContent, useEditor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import {
  Archive,
  Bold,
  Copy,
  Download,
  FilePlus2,
  FolderPlus,
  Heading2,
  Italic,
  List,
  ListOrdered,
  Pin,
  Quote,
  Redo2,
  Search,
  Sparkles,
  Undo2,
  Upload,
} from 'lucide-react';
import type {
  AutosaveState,
  DocumentCategory,
  DocumentFolder,
  EntityRecord,
  ProjectDocument,
  TiptapJSONContent,
} from '../../types';
import {
  exportDocumentToMarkdown,
  plainTextToTiptapDoc,
  tiptapJsonToPlainText,
} from '../../lib/fountain';
import { countWordsFromText, uid } from '../../lib/utils';
import { AutosaveStatusBadge } from '../../components/AutosaveStatusBadge';
import { DiffReviewModal } from '../../components/DiffReviewModal';
import { Badge } from '../../components/ui/badge';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';

interface DocumentEditorViewProps {
  projectId: string;
  documents: ProjectDocument[];
  folders: DocumentFolder[];
  entities: EntityRecord[];
  simulateOffline: boolean;
  onCreateDocument: (doc: ProjectDocument) => void;
  onUpdateDocument: (doc: ProjectDocument, createCheckpointLabel?: string) => void;
  onDuplicateDocument: (doc: ProjectDocument) => void;
  onCreateFolder: (name: string) => void;
  onOpenConversionReport: (reportText: string) => void;
}

const CATEGORIES: DocumentCategory[] = [
  'Development',
  'Characters',
  'Screenplay',
  'Production',
  'Reference',
];

export const DocumentEditorView: React.FC<DocumentEditorViewProps> = ({
  projectId,
  documents,
  folders,
  entities,
  simulateOffline,
  onCreateDocument,
  onUpdateDocument,
  onDuplicateDocument,
  onCreateFolder,
  onOpenConversionReport,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedFolderId, setSelectedFolderId] = useState<string>('all');
  const [showArchived, setShowArchived] = useState(false);
  const [activeDocId, setActiveDocId] = useState<string>(documents[0]?.id ?? '');
  const [autosaveState, setAutosaveState] = useState<AutosaveState>('saved');
  const [hasUnsavedBuffer, setHasUnsavedBuffer] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');
  const [showNewFolder, setShowNewFolder] = useState(false);

  // Search & Replace inside editor
  const [findTerm, setFindTerm] = useState('');
  const [replaceTerm, setReplaceTerm] = useState('');
  const [showFindBar, setShowFindBar] = useState(false);

  // AI revision diff review
  const [diffProposal, setDiffProposal] = useState<{
    actionLabel: string;
    existingText: string;
    proposedText: string;
    proposedJson: TiptapJSONContent;
  } | null>(null);

  const autosaveTimerRef = useRef<number | null>(null);
  const bufferedJsonRef = useRef<TiptapJSONContent | null>(null);

  const visibleDocs = documents
    .filter((d) => (showArchived ? true : !d.archived))
    .filter((d) =>
      selectedFolderId === 'all' ? true : d.folder_id === selectedFolderId
    )
    .filter((d) =>
      searchQuery.trim()
        ? d.title.toLowerCase().includes(searchQuery.trim().toLowerCase()) ||
          d.excerpt.toLowerCase().includes(searchQuery.trim().toLowerCase())
        : true
    )
    .sort((a, b) => Number(b.pinned) - Number(a.pinned));

  const activeDoc =
    documents.find((d) => d.id === activeDocId) ?? visibleDocs[0] ?? null;

  useEffect(() => {
    if (!activeDoc && visibleDocs[0]) {
      setActiveDocId(visibleDocs[0].id);
    }
  }, [activeDoc, visibleDocs]);

  const flushSave = (jsonToSave: TiptapJSONContent) => {
    if (!activeDoc) return;
    if (simulateOffline) {
      bufferedJsonRef.current = jsonToSave;
      setHasUnsavedBuffer(true);
      setAutosaveState('offline');
      return;
    }
    const plain = tiptapJsonToPlainText(jsonToSave);
    onUpdateDocument({
      ...activeDoc,
      contentJson: jsonToSave,
      excerpt: plain.slice(0, 140) || activeDoc.excerpt,
      updated_at: 'Just now',
    });
    bufferedJsonRef.current = null;
    setHasUnsavedBuffer(false);
    setAutosaveState('saved');
  };

  // Recover buffered edits when back online
  useEffect(() => {
    if (!simulateOffline && hasUnsavedBuffer && bufferedJsonRef.current) {
      setAutosaveState('reconnecting');
      const t = window.setTimeout(() => {
        if (bufferedJsonRef.current) {
          flushSave(bufferedJsonRef.current);
        }
      }, 450);
      return () => window.clearTimeout(t);
    } else if (simulateOffline) {
      setAutosaveState('offline');
    } else if (!hasUnsavedBuffer) {
      setAutosaveState('saved');
    }
  }, [simulateOffline]);

  const editor = useEditor(
    {
      extensions: [StarterKit],
      content: (activeDoc?.contentJson ?? {
        type: 'doc',
        content: [{ type: 'paragraph', content: [] }],
      }) as Record<string, unknown>,
      editorProps: {
        attributes: {
          class:
            'prose prose-invert prose-sm max-w-none min-h-[300px] focus:outline-none text-[#E3E3E3] leading-relaxed',
        },
      },
      onUpdate: ({ editor: ed }) => {
        const json = ed.getJSON() as TiptapJSONContent;
        bufferedJsonRef.current = json;
        if (simulateOffline) {
          setHasUnsavedBuffer(true);
          setAutosaveState('offline');
          return;
        }
        setAutosaveState('saving');
        if (autosaveTimerRef.current !== null) {
          window.clearTimeout(autosaveTimerRef.current);
        }
        autosaveTimerRef.current = window.setTimeout(() => {
          flushSave(json);
        }, 1000);
      },
    },
    [activeDoc?.id]
  );

  useEffect(() => {
    return () => {
      if (autosaveTimerRef.current !== null) {
        window.clearTimeout(autosaveTimerRef.current);
      }
    };
  }, []);

  const currentPlainText = editor
    ? tiptapJsonToPlainText(editor.getJSON() as TiptapJSONContent)
    : activeDoc
    ? tiptapJsonToPlainText(activeDoc.contentJson)
    : '';
  const wordCount = countWordsFromText(currentPlainText);
  const charCount = currentPlainText.length;

  const handleNewDocument = () => {
    const created: ProjectDocument = {
      id: uid('doc'),
      project_id: projectId,
      folder_id: selectedFolderId === 'all' ? undefined : selectedFolderId,
      category: 'Development',
      title: 'Untitled document',
      excerpt: 'Empty production document.',
      contentJson: {
        type: 'doc',
        content: [
          {
            type: 'paragraph',
            content: [{ type: 'text', text: '' }],
          },
        ],
      },
      related_entity_ids: [],
      related_card_ids: [],
      pinned: false,
      archived: false,
      updated_at: 'Just now',
      provenance: 'User',
    };
    onCreateDocument(created);
    setActiveDocId(created.id);
  };

  const handleAiDocumentAction = (
    action: 'Rewrite' | 'Expand' | 'Summarise' | 'Refine'
  ) => {
    if (!activeDoc) return;
    const baseText = currentPlainText || activeDoc.excerpt;
    let proposedText = baseText;
    if (action === 'Rewrite') {
      proposedText = `${baseText}\n\n[Revised for tighter production clarity — sensory cues prioritized, redundant exposition removed.]`;
    } else if (action === 'Expand') {
      proposedText = `${baseText}\n\nAdditional Production Notes:\n- Acoustic anchor: keep diegetic room tone continuous across cuts.\n- Continuity check: verify prop placement against Scene Workspace.`;
    } else if (action === 'Summarise') {
      const firstLine = baseText.split('\n')[0] ?? baseText;
      proposedText = `Summary: ${firstLine.slice(0, 180)}`;
    } else {
      proposedText = baseText
        .split('\n')
        .map((l) => l.trim())
        .filter(Boolean)
        .join('\n\n');
    }

    setDiffProposal({
      actionLabel: `Dramora ${action}`,
      existingText: baseText,
      proposedText,
      proposedJson: plainTextToTiptapDoc(proposedText),
    });
  };

  const handleReplaceAll = () => {
    if (!editor || !findTerm.trim()) return;
    const current = tiptapJsonToPlainText(editor.getJSON() as TiptapJSONContent);
    const updated = current.split(findTerm).join(replaceTerm);
    const nextJson = plainTextToTiptapDoc(updated);
    editor.commands.setContent(nextJson as Record<string, unknown>);
    flushSave(nextJson);
  };

  const handleExport = (fmt: 'md' | 'txt' | 'json' | 'pdf' | 'docx') => {
    if (!activeDoc) return;
    if (fmt === 'pdf' || fmt === 'docx') {
      onOpenConversionReport(
        `${fmt.toUpperCase()} export requires server-side rendering (needs backend conversion). Export as Markdown, TXT, or structured JSON immediately in this local build.`
      );
      return;
    }
    const content =
      fmt === 'json'
        ? JSON.stringify(activeDoc.contentJson, null, 2)
        : fmt === 'md'
        ? exportDocumentToMarkdown(activeDoc.title, activeDoc.contentJson)
        : currentPlainText;
    const mime =
      fmt === 'json' ? 'application/json' : 'text/plain;charset=utf-8';
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activeDoc.title.toLowerCase().replace(/\s+/g, '-')}.${fmt}`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const ext = file.name.split('.').pop()?.toLowerCase();
    if (ext === 'pdf' || ext === 'docx') {
      onOpenConversionReport(
        `${file.name} (${ext.toUpperCase()}) needs backend conversion. Import .md, .txt, or .json directly on the client.`
      );
      e.target.value = '';
      return;
    }
    const text = await file.text();
    let docJson: TiptapJSONContent;
    if (ext === 'json') {
      try {
        docJson = JSON.parse(text) as TiptapJSONContent;
      } catch {
        docJson = plainTextToTiptapDoc(text);
      }
    } else {
      docJson = plainTextToTiptapDoc(text);
    }
    const created: ProjectDocument = {
      id: uid('doc'),
      project_id: projectId,
      category: 'Reference',
      title: file.name.replace(/\.[^.]+$/, ''),
      excerpt: tiptapJsonToPlainText(docJson).slice(0, 120),
      contentJson: docJson,
      related_entity_ids: [],
      related_card_ids: [],
      pinned: false,
      archived: false,
      updated_at: 'Just now',
      provenance: 'User',
    };
    onCreateDocument(created);
    setActiveDocId(created.id);
    e.target.value = '';
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* Left Document & Folder Navigator */}
      <div className="lg:col-span-4 space-y-3 border-b lg:border-b-0 lg:border-r border-white/[0.06] pb-4 lg:pb-0 lg:pr-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display text-sm font-semibold text-[#F1F3F4]">
            Documents ({visibleDocs.length})
          </h2>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setShowNewFolder((v) => !v)}
              title="New folder"
              aria-label="New folder"
              className="flex h-8 w-8 items-center justify-center rounded-full text-[#9AA0A6] hover:bg-[#242629] hover:text-[#F1F3F4]"
            >
              <FolderPlus className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={handleNewDocument}
              title="New document"
              aria-label="New document"
              className="flex h-8 w-8 items-center justify-center rounded-full text-[#A8C7FA] hover:bg-[#242629]"
            >
              <FilePlus2 className="h-4 w-4" />
            </button>
          </div>
        </div>

        {showNewFolder && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!newFolderName.trim()) return;
              onCreateFolder(newFolderName.trim());
              setNewFolderName('');
              setShowNewFolder(false);
            }}
            className="flex gap-1.5"
          >
            <Input
              value={newFolderName}
              onChange={(e) => setNewFolderName(e.target.value)}
              placeholder="Folder name..."
              aria-label="New folder name"
            />
            <Button type="submit" size="sm">
              Add
            </Button>
          </form>
        )}

        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#80868B]" />
          <Input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search documents..."
            aria-label="Search documents"
            className="pl-8"
          />
        </div>

        {/* Folder pills */}
        <div className="flex flex-wrap gap-1">
          <button
            type="button"
            onClick={() => setSelectedFolderId('all')}
            className={`rounded-full px-2.5 py-1 text-[11px] ${
              selectedFolderId === 'all'
                ? 'bg-[#282A2C] text-[#F1F3F4]'
                : 'text-[#80868B] hover:text-[#E3E3E3]'
            }`}
          >
            All
          </button>
          {folders.map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setSelectedFolderId(f.id)}
              className={`rounded-full px-2.5 py-1 text-[11px] ${
                selectedFolderId === f.id
                  ? 'bg-[#282A2C] text-[#F1F3F4]'
                  : 'text-[#80868B] hover:text-[#E3E3E3]'
              }`}
            >
              {f.name}
            </button>
          ))}
        </div>

        <div className="divide-y divide-white/[0.06] border-t border-white/[0.06]">
          {visibleDocs.map((doc) => {
            const active = activeDoc?.id === doc.id;
            return (
              <button
                key={doc.id}
                type="button"
                onClick={() => setActiveDocId(doc.id)}
                className={`w-full rounded-xl px-2.5 py-3 text-left transition-colors ${
                  active ? 'bg-[#242629]' : 'hover:bg-[#1B1C1E]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate text-xs font-medium text-[#F1F3F4]">
                    {doc.pinned && <Pin className="mr-1 inline h-3 w-3 text-[#A8C7FA]" />}
                    {doc.title}
                  </span>
                  <span className="text-[10px] text-[#80868B] shrink-0">
                    {doc.category}
                  </span>
                </div>
                <p className="mt-1 line-clamp-1 text-[11px] text-[#9AA0A6]">
                  {doc.excerpt}
                </p>
                <p className="mt-1 text-[10px] text-[#757B82] tabular-nums">
                  {doc.provenance} · {doc.updated_at}
                </p>
              </button>
            );
          })}
        </div>

        <div className="flex items-center justify-between pt-1 text-[11px] text-[#80868B]">
          <label className="inline-flex items-center gap-1.5 cursor-pointer">
            <input
              type="checkbox"
              checked={showArchived}
              onChange={(e) => setShowArchived(e.target.checked)}
              className="rounded border-white/20 bg-[#1B1C1E]"
            />
            <span>Show archived</span>
          </label>
          <label className="inline-flex items-center gap-1 text-[#A8C7FA] cursor-pointer hover:underline">
            <Upload className="h-3 w-3" />
            <span>Import file</span>
            <input
              type="file"
              accept=".md,.txt,.json,.pdf,.docx"
              onChange={handleImportFile}
              className="hidden"
            />
          </label>
        </div>
      </div>

      {/* Right Tiptap Document Workspace */}
      <div className="lg:col-span-8 space-y-4">
        {activeDoc ? (
          <>
            {/* Title, Metadata & Document Actions */}
            <div className="space-y-3 border-b border-white/[0.06] pb-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <input
                  value={activeDoc.title}
                  onChange={(e) =>
                    onUpdateDocument({
                      ...activeDoc,
                      title: e.target.value,
                      updated_at: 'Just now',
                    })
                  }
                  aria-label="Document title"
                  className="min-w-0 flex-1 bg-transparent font-display text-lg font-semibold text-[#F1F3F4] focus:outline-none focus:ring-1 focus:ring-[#A8C7FA]/50 rounded px-1"
                />

                <AutosaveStatusBadge
                  state={autosaveState}
                  hasUnsavedBuffer={hasUnsavedBuffer}
                  onManualSave={() => {
                    if (editor) {
                      flushSave(editor.getJSON() as TiptapJSONContent);
                    }
                  }}
                  onRetrySave={() => {
                    if (bufferedJsonRef.current) {
                      flushSave(bufferedJsonRef.current);
                    }
                  }}
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={activeDoc.category}
                    onChange={(e) =>
                      onUpdateDocument({
                        ...activeDoc,
                        category: e.target.value as DocumentCategory,
                      })
                    }
                    aria-label="Document category"
                    className="rounded-full border border-white/10 bg-[#1B1C1E] px-2.5 py-1 text-[11px] text-[#C4C7C5]"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>

                  <select
                    value={activeDoc.folder_id ?? ''}
                    onChange={(e) =>
                      onUpdateDocument({
                        ...activeDoc,
                        folder_id: e.target.value || undefined,
                      })
                    }
                    aria-label="Document folder"
                    className="rounded-full border border-white/10 bg-[#1B1C1E] px-2.5 py-1 text-[11px] text-[#C4C7C5]"
                  >
                    <option value="">No folder</option>
                    {folders.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.name}
                      </option>
                    ))}
                  </select>

                  <Badge variant="outline">{activeDoc.provenance}</Badge>
                  {activeDoc.originating_conversation_id && (
                    <Badge variant="accent">Linked to Conversation</Badge>
                  )}
                </div>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateDocument({
                        ...activeDoc,
                        pinned: !activeDoc.pinned,
                      })
                    }
                    title={activeDoc.pinned ? 'Unpin' : 'Pin'}
                    aria-label="Pin document"
                    className={`flex h-8 w-8 items-center justify-center rounded-full ${
                      activeDoc.pinned
                        ? 'text-[#A8C7FA] bg-[#242629]'
                        : 'text-[#9AA0A6] hover:bg-[#242629]'
                    }`}
                  >
                    <Pin className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDuplicateDocument(activeDoc)}
                    title="Duplicate document"
                    aria-label="Duplicate document"
                    className="flex h-8 w-8 items-center justify-center rounded-full text-[#9AA0A6] hover:bg-[#242629]"
                  >
                    <Copy className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateDocument({
                        ...activeDoc,
                        archived: !activeDoc.archived,
                      })
                    }
                    title={activeDoc.archived ? 'Restore' : 'Archive'}
                    aria-label="Archive document"
                    className="flex h-8 w-8 items-center justify-center rounded-full text-[#9AA0A6] hover:bg-[#242629]"
                  >
                    <Archive className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>

            {/* Tiptap Formatting + AI Actions + Export Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#18191B] px-2.5 py-1.5">
              <div className="flex flex-wrap items-center gap-0.5">
                <button
                  type="button"
                  onClick={() =>
                    editor?.chain().focus().toggleHeading({ level: 2 }).run()
                  }
                  aria-label="Heading"
                  className="flex h-7 w-7 items-center justify-center rounded-lg text-[#9AA0A6] hover:bg-[#282A2C] hover:text-[#F1F3F4]"
                >
                  <Heading2 className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => editor?.chain().focus().toggleBold().run()}
                  aria-label="Bold"
                  className="flex h-7 w-7 items-center justify-center rounded-lg text-[#9AA0A6] hover:bg-[#282A2C] hover:text-[#F1F3F4]"
                >
                  <Bold className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => editor?.chain().focus().toggleItalic().run()}
                  aria-label="Italic"
                  className="flex h-7 w-7 items-center justify-center rounded-lg text-[#9AA0A6] hover:bg-[#282A2C] hover:text-[#F1F3F4]"
                >
                  <Italic className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => editor?.chain().focus().toggleBulletList().run()}
                  aria-label="Bullet list"
                  className="flex h-7 w-7 items-center justify-center rounded-lg text-[#9AA0A6] hover:bg-[#282A2C] hover:text-[#F1F3F4]"
                >
                  <List className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    editor?.chain().focus().toggleOrderedList().run()
                  }
                  aria-label="Ordered list"
                  className="flex h-7 w-7 items-center justify-center rounded-lg text-[#9AA0A6] hover:bg-[#282A2C] hover:text-[#F1F3F4]"
                >
                  <ListOrdered className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => editor?.chain().focus().toggleBlockquote().run()}
                  aria-label="Blockquote"
                  className="flex h-7 w-7 items-center justify-center rounded-lg text-[#9AA0A6] hover:bg-[#282A2C] hover:text-[#F1F3F4]"
                >
                  <Quote className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => editor?.chain().focus().undo().run()}
                  aria-label="Undo"
                  className="flex h-7 w-7 items-center justify-center rounded-lg text-[#9AA0A6] hover:bg-[#282A2C] hover:text-[#F1F3F4]"
                >
                  <Undo2 className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => editor?.chain().focus().redo().run()}
                  aria-label="Redo"
                  className="flex h-7 w-7 items-center justify-center rounded-lg text-[#9AA0A6] hover:bg-[#282A2C] hover:text-[#F1F3F4]"
                >
                  <Redo2 className="h-3.5 w-3.5" />
                </button>

                {entities.length > 0 && (
                  <select
                    defaultValue=""
                    onChange={(e) => {
                      if (!e.target.value || !editor) return;
                      editor
                        .chain()
                        .focus()
                        .insertContent(` @${e.target.value} `)
                        .run();
                      e.target.value = '';
                    }}
                    aria-label="Insert internal entity reference"
                    className="ml-1 rounded-lg border border-white/10 bg-[#131314] px-2 py-1 text-[11px] text-[#A8C7FA]"
                  >
                    <option value="">Insert @ref...</option>
                    {entities.map((ent) => (
                      <option key={ent.id} value={ent.name}>
                        @{ent.name}
                      </option>
                    ))}
                  </select>
                )}

                <button
                  type="button"
                  onClick={() => setShowFindBar((v) => !v)}
                  aria-label="Search and replace"
                  className="ml-1 rounded-lg px-2 py-1 text-[11px] text-[#9AA0A6] hover:bg-[#282A2C] hover:text-[#F1F3F4]"
                >
                  Find
                </button>
              </div>

              {/* AI Actions */}
              <div className="flex flex-wrap items-center gap-1">
                {(['Rewrite', 'Expand', 'Summarise', 'Refine'] as const).map(
                  (act) => (
                    <button
                      key={act}
                      type="button"
                      onClick={() => handleAiDocumentAction(act)}
                      className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium text-[#A8C7FA] hover:bg-[#242629]"
                    >
                      <Sparkles className="h-3 w-3" />
                      <span>{act}</span>
                    </button>
                  )
                )}
              </div>
            </div>

            {showFindBar && (
              <div className="flex flex-wrap items-center gap-2 rounded-xl border border-white/10 bg-[#18191B] p-2.5 text-xs">
                <Input
                  value={findTerm}
                  onChange={(e) => setFindTerm(e.target.value)}
                  placeholder="Find text..."
                  aria-label="Find text"
                  className="w-40"
                />
                <Input
                  value={replaceTerm}
                  onChange={(e) => setReplaceTerm(e.target.value)}
                  placeholder="Replace with..."
                  aria-label="Replace with"
                  className="w-40"
                />
                <Button size="sm" variant="secondary" onClick={handleReplaceAll}>
                  Replace All
                </Button>
              </div>
            )}

            {/* Tiptap Canvas */}
            <div className="rounded-2xl border border-white/[0.08] bg-[#161719] p-5 sm:p-7">
              <EditorContent editor={editor} />
            </div>

            {/* Footer stats + Export */}
            <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-[#80868B]">
              <span className="tabular-nums">
                {wordCount} words · {charCount} characters · Structured JSON
              </span>
              <div className="flex flex-wrap items-center gap-1.5">
                <Download className="h-3.5 w-3.5 text-[#80868B]" />
                {(['md', 'txt', 'json', 'pdf', 'docx'] as const).map((fmt) => (
                  <button
                    key={fmt}
                    type="button"
                    onClick={() => handleExport(fmt)}
                    className="rounded-full border border-white/10 px-2.5 py-1 text-[11px] uppercase text-[#C4C7C5] hover:bg-[#242629]"
                  >
                    {fmt}
                  </button>
                ))}
              </div>
            </div>
          </>
        ) : (
          <div className="py-16 text-center space-y-3">
            <p className="text-sm text-[#E3E3E3]">No document selected</p>
            <Button size="sm" onClick={handleNewDocument}>
              Create Document
            </Button>
          </div>
        )}
      </div>

      <DiffReviewModal
        open={Boolean(diffProposal)}
        title={diffProposal?.actionLabel ?? 'Proposed Revision'}
        subtitle="Review changes before applying to your structured document."
        existingText={diffProposal?.existingText ?? ''}
        proposedText={diffProposal?.proposedText ?? ''}
        onReject={() => setDiffProposal(null)}
        onAccept={() => {
          if (diffProposal && activeDoc && editor) {
            editor.commands.setContent(
              diffProposal.proposedJson as Record<string, unknown>
            );
            onUpdateDocument(
              {
                ...activeDoc,
                contentJson: diffProposal.proposedJson,
                excerpt: diffProposal.proposedText.slice(0, 140),
                provenance: 'Dramora (Edited)',
                updated_at: 'Just now',
              },
              diffProposal.actionLabel
            );
          }
          setDiffProposal(null);
        }}
      />
    </div>
  );
};
