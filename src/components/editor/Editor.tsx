'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import TaskList from '@tiptap/extension-task-list';
import TaskItem from '@tiptap/extension-task-item';
import Placeholder from '@tiptap/extension-placeholder';
import { TextStyle } from '@tiptap/extension-text-style';
import Color from '@tiptap/extension-color';
import Highlight from '@tiptap/extension-highlight';
import TextAlign from '@tiptap/extension-text-align';

import { Note, ThemeId } from '@/types/note';
import { extractPlainText } from '@/lib/db';
import { saveMediaAttachment } from '@/lib/media-utils';
import {
  detectSlashQuery,
  filterSlashCommands,
  SlashCommandItem,
} from '@/lib/slash-commands';
import { MediaExtension, insertMediaAttachmentNode } from './MediaExtension';
import FormattingSidebar from './FormattingSidebar';
import MobileToolbar from './MobileToolbar';
import LinkBubbleCard from './LinkBubbleCard';
import SlashCommandMenu from './SlashCommandMenu';
import NoteTagBar from './NoteTagBar';

interface EditorProps {
  note: Note;
  onSaveNote: (updated: Partial<Note>) => void;
  setAutosaveStatus: (status: 'saving' | 'saved' | 'idle') => void;
  isFormattingOpen: boolean;
  onCloseFormatting: () => void;
  onOpenFormatting?: () => void;
  allTags?: string[];
  currentTheme?: ThemeId;
}

export default function Editor({
  note,
  onSaveNote,
  setAutosaveStatus,
  isFormattingOpen,
  onCloseFormatting,
  onOpenFormatting,
  allTags = [],
  currentTheme = 'paper',
}: EditorProps) {
  // Local state for title to ensure instant, zero-latency typing
  const [localTitle, setLocalTitle] = useState(note.title || '');
  const [activeLink, setActiveLink] = useState<{ href: string; rect: DOMRect } | null>(null);
  const [isDraggingMedia, setIsDraggingMedia] = useState(false);
  const [mobileMediaSignal, setMobileMediaSignal] = useState(0);

  // Slash command (`/`) menu state
  const [slashState, setSlashState] = useState<{
    query: string;
    range: { from: number; to: number };
    coords: { left: number; top: number; bottom: number };
  } | null>(null);
  const [slashIndex, setSlashIndex] = useState(0);

  const titleInputRef = useRef<HTMLTextAreaElement>(null);
  const titleDebounceRef = useRef<NodeJS.Timeout | null>(null);
  const contentDebounceRef = useRef<NodeJS.Timeout | null>(null);
  const isInternalChangeRef = useRef(false);
  const noteIdRef = useRef(note.id);
  noteIdRef.current = note.id;
  const editorInstanceRef = useRef<ReturnType<typeof useEditor>>(null);
  const dismissSlashForPosRef = useRef<number | null>(null);

  const slashImageInputRef = useRef<HTMLInputElement>(null);
  const slashVideoInputRef = useRef<HTMLInputElement>(null);
  const slashFileInputRef = useRef<HTMLInputElement>(null);

  const slashItems = slashState ? filterSlashCommands(slashState.query) : [];
  const slashStateRef = useRef(slashState);
  slashStateRef.current = slashState;
  const slashItemsRef = useRef(slashItems);
  slashItemsRef.current = slashItems;
  const slashIndexRef = useRef(slashIndex);
  slashIndexRef.current = slashIndex;
  const executeSlashCommandRef = useRef<(item: SlashCommandItem) => void>(() => {});

  // Sync local title when switching notes
  useEffect(() => {
    setLocalTitle(note.title || '');
    setActiveLink(null);
    setSlashState(null);
    dismissSlashForPosRef.current = null;
    if (titleDebounceRef.current) {
      clearTimeout(titleDebounceRef.current);
      titleDebounceRef.current = null;
    }
  }, [note.id]);

  // Auto-resize title textarea cleanly so long titles wrap on mobile & desktop
  useEffect(() => {
    const el = titleInputRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${el.scrollHeight}px`;
  }, [localTitle, note.id]);

  // Debounced auto-save function for editor content
  const triggerDebouncedContentSave = useCallback(
    (newContent: any) => {
      setAutosaveStatus('saving');
      if (contentDebounceRef.current) {
        clearTimeout(contentDebounceRef.current);
      }
      contentDebounceRef.current = setTimeout(() => {
        const plainText = extractPlainText(newContent);
        onSaveNote({
          content: newContent,
          plainText,
          updatedAt: Date.now(),
        });
        setAutosaveStatus('saved');
      }, 400); // 400ms debounce for content
    },
    [onSaveNote, setAutosaveStatus]
  );

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: {
          levels: [1, 2, 3],
        },
        bulletList: {
          keepMarks: true,
          keepAttributes: false,
        },
        orderedList: {
          keepMarks: true,
          keepAttributes: false,
        },
        link: {
          openOnClick: false,
          autolink: true,
          defaultProtocol: 'https',
          HTMLAttributes: {
            target: '_blank',
            rel: 'noopener noreferrer',
            class:
              'underline decoration-[var(--accent-main)] text-[var(--accent-main)] hover:opacity-80 cursor-pointer transition-opacity',
          },
        },
      }),
      TaskList,
      TaskItem.configure({
        nested: true,
      }),
      Placeholder.configure({
        placeholder: 'Start writing your thoughts...',
      }),
      TextStyle,
      Color,
      Highlight.configure({
        multicolor: true,
      }),
      TextAlign.configure({
        types: ['heading', 'paragraph'],
      }),
      MediaExtension,
    ],
    content: note.content || '',
    editorProps: {
      attributes: {
        class:
          'prose dark:prose-invert max-w-none focus:outline-none min-h-[500px]',
      },
      handleKeyDown: (_view, event) => {
        const activeSlash = slashStateRef.current;
        const currentItems = slashItemsRef.current;
        if (activeSlash && currentItems.length > 0) {
          if (event.key === 'ArrowDown') {
            event.preventDefault();
            setSlashIndex((prev) => (prev + 1) % currentItems.length);
            return true;
          }
          if (event.key === 'ArrowUp') {
            event.preventDefault();
            setSlashIndex((prev) => (prev - 1 + currentItems.length) % currentItems.length);
            return true;
          }
          if (event.key === 'Enter' || event.key === 'Tab') {
            event.preventDefault();
            const chosen = currentItems[slashIndexRef.current] || currentItems[0];
            if (chosen) {
              executeSlashCommandRef.current(chosen);
            }
            return true;
          }
          if (event.key === 'Escape') {
            event.preventDefault();
            dismissSlashForPosRef.current = activeSlash.range.from;
            setSlashState(null);
            return true;
          }
        }
        return false;
      },
      handleClick: (view, pos, event) => {
        if (event.button !== 0) return false;
        const target = event.target as HTMLElement;
        const link = target?.closest('a');
        if (link && link.href) {
          event.preventDefault();
          const href = link.getAttribute('href') || link.href;
          setActiveLink({ href, rect: link.getBoundingClientRect() });
          return true;
        }
        return false;
      },
      handleDrop: (view, event, _slice, moved) => {
        if (moved) return false;
        const files = event.dataTransfer?.files;
        if (!files || files.length === 0) return false;
        event.preventDefault();
        setIsDraggingMedia(false);
        const currentEditor = editorInstanceRef.current;
        const currentNoteId = noteIdRef.current;
        if (!currentEditor || !currentNoteId) return true;

        (async () => {
          for (const file of Array.from(files)) {
            const attachment = await saveMediaAttachment(currentNoteId, file);
            insertMediaAttachmentNode(currentEditor, attachment);
          }
        })();
        return true;
      },
      handlePaste: (view, event) => {
        const files = event.clipboardData?.files;
        if (!files || files.length === 0) return false;
        event.preventDefault();
        const currentEditor = editorInstanceRef.current;
        const currentNoteId = noteIdRef.current;
        if (!currentEditor || !currentNoteId) return true;

        (async () => {
          for (const file of Array.from(files)) {
            const attachment = await saveMediaAttachment(currentNoteId, file);
            insertMediaAttachmentNode(currentEditor, attachment);
          }
        })();
        return true;
      },
    },
    onUpdate: ({ editor }) => {
      isInternalChangeRef.current = true;
      const json = editor.getJSON();
      triggerDebouncedContentSave(json);
    },
    immediatelyRender: false,
  });

  editorInstanceRef.current = editor;

  const updateSlashDetection = useCallback((ed: NonNullable<typeof editor>) => {
    const { selection } = ed.state;
    if (!selection.empty || ed.isActive('codeBlock')) {
      setSlashState(null);
      return;
    }
    const { $from } = selection;
    if (!$from.parent.isTextblock) {
      setSlashState(null);
      return;
    }
    const textBefore = $from.parent.textBetween(0, $from.parentOffset, '\ufffc', '\ufffc');
    const detected = detectSlashQuery(textBefore);
    if (!detected) {
      dismissSlashForPosRef.current = null;
      setSlashState(null);
      return;
    }
    const from = $from.pos - detected.tokenLength;
    const to = $from.pos;
    if (dismissSlashForPosRef.current === from) {
      return;
    }
    try {
      const coords = ed.view.coordsAtPos(from);
      setSlashState((prev) => {
        if (!prev || prev.query !== detected.query) {
          setSlashIndex(0);
        }
        return {
          query: detected.query,
          range: { from, to },
          coords: { left: coords.left, top: coords.top, bottom: coords.bottom },
        };
      });
    } catch {
      setSlashState(null);
    }
  }, []);

  const executeSlashCommand = useCallback(
    (item: SlashCommandItem) => {
      if (!editor || !slashStateRef.current) return;
      const { range } = slashStateRef.current;
      setSlashState(null);
      dismissSlashForPosRef.current = null;

      // Remove `/query` token cleanly before executing the block or insert action
      editor.chain().focus().deleteRange(range).run();

      switch (item.id) {
        case 'heading1':
          editor.chain().focus().toggleHeading({ level: 1 }).run();
          break;
        case 'heading2':
          editor.chain().focus().toggleHeading({ level: 2 }).run();
          break;
        case 'heading3':
          editor.chain().focus().toggleHeading({ level: 3 }).run();
          break;
        case 'taskList':
          editor.chain().focus().toggleTaskList().run();
          break;
        case 'bulletList':
          editor.chain().focus().toggleBulletList().run();
          break;
        case 'orderedList':
          editor.chain().focus().toggleOrderedList().run();
          break;
        case 'blockquote':
          editor.chain().focus().toggleBlockquote().run();
          break;
        case 'codeBlock':
          editor.chain().focus().toggleCodeBlock().run();
          break;
        case 'divider':
          editor.chain().focus().setHorizontalRule().run();
          break;
        case 'date': {
          const dateStr = new Date().toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
            year: 'numeric',
          });
          editor.chain().focus().insertContent(`${dateStr} `).run();
          break;
        }
        case 'time': {
          const timeStr = new Date().toLocaleTimeString([], {
            hour: 'numeric',
            minute: '2-digit',
          });
          editor.chain().focus().insertContent(`${timeStr} `).run();
          break;
        }
        case 'image':
          slashImageInputRef.current?.click();
          break;
        case 'video':
          slashVideoInputRef.current?.click();
          break;
        case 'file':
          slashFileInputRef.current?.click();
          break;
        case 'voice':
          if (typeof window !== 'undefined' && window.innerWidth < 768) {
            setMobileMediaSignal((s) => s + 1);
          } else {
            onOpenFormatting?.();
          }
          break;
      }
    },
    [editor, onOpenFormatting]
  );

  executeSlashCommandRef.current = executeSlashCommand;

  // Keep editor content in sync when a different note is selected
  useEffect(() => {
    if (!editor) return;

    // Only update editor if external note change occurred (switching note)
    if (!isInternalChangeRef.current) {
      const incomingContent = note.content || { type: 'doc', content: [] };
      editor.commands.setContent(incomingContent, { emitUpdate: false });
    }
    isInternalChangeRef.current = false;
  }, [note.id, editor]);

  // Sync activeLink and slash menu with editor updates & selection changes
  useEffect(() => {
    if (!editor) return;

    const handleSelectionOrUpdate = () => {
      updateSlashDetection(editor);

      if (editor.isActive('link')) {
        const href = editor.getAttributes('link').href || '';
        const domSelection = typeof window !== 'undefined' ? window.getSelection() : null;
        const node = domSelection?.anchorNode;
        const elem = (node?.nodeType === Node.ELEMENT_NODE ? node : node?.parentElement) as HTMLElement | null;
        const a = elem?.closest('a');
        if (a && href) {
          setActiveLink({ href, rect: a.getBoundingClientRect() });
        }
      } else {
        setActiveLink(null);
      }
    };

    editor.on('selectionUpdate', handleSelectionOrUpdate);
    editor.on('update', handleSelectionOrUpdate);
    return () => {
      editor.off('selectionUpdate', handleSelectionOrUpdate);
      editor.off('update', handleSelectionOrUpdate);
    };
  }, [editor, updateSlashDetection]);

  // Handle title edit with instant local update and debounced save
  const handleTitleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const newTitle = e.target.value.replace(/\r?\n/g, ' ');
    setLocalTitle(newTitle);
    setAutosaveStatus('saving');

    if (titleDebounceRef.current) {
      clearTimeout(titleDebounceRef.current);
    }
    titleDebounceRef.current = setTimeout(() => {
      onSaveNote({
        title: newTitle,
        updatedAt: Date.now(),
      });
      setAutosaveStatus('saved');
    }, 300);
  };

  // Immediate save on title blur
  const handleTitleBlur = () => {
    if (titleDebounceRef.current) {
      clearTimeout(titleDebounceRef.current);
      titleDebounceRef.current = null;
    }
    if (localTitle !== note.title) {
      onSaveNote({
        title: localTitle,
        updatedAt: Date.now(),
      });
      setAutosaveStatus('saved');
    }
  };

  // Keyboard shortcut: pressing Enter in title jumps to editor
  const handleTitleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      editor?.chain().focus('start').run();
    }
  };

  return (
    <div
      className="flex-1 flex h-full overflow-hidden relative bg-[var(--bg-editor)]"
      onDragOver={(e) => {
        if (e.dataTransfer?.types?.includes('Files')) {
          e.preventDefault();
          if (!isDraggingMedia) setIsDraggingMedia(true);
        }
      }}
      onDragLeave={(e) => {
        if (e.currentTarget === e.target || !e.currentTarget.contains(e.relatedTarget as Node)) {
          setIsDraggingMedia(false);
        }
      }}
      onDrop={(e) => {
        setIsDraggingMedia(false);
        if (e.defaultPrevented) return;
        const files = e.dataTransfer?.files;
        if (files && files.length > 0 && editorInstanceRef.current) {
          e.preventDefault();
          const currentEditor = editorInstanceRef.current;
          const currentNoteId = noteIdRef.current;
          (async () => {
            for (const file of Array.from(files)) {
              const attachment = await saveMediaAttachment(currentNoteId, file);
              insertMediaAttachmentNode(currentEditor, attachment);
            }
          })();
        }
      }}
    >
      {/* Drag-and-drop overlay */}
      {isDraggingMedia && (
        <div className="absolute inset-4 z-40 rounded-3xl border-2 border-dashed border-[var(--accent-main)] bg-[var(--bg-editor)]/85 backdrop-blur-xs flex flex-col items-center justify-center pointer-events-none animate-in fade-in duration-150">
          <div className="px-5 py-3 rounded-2xl bg-[var(--bg-dialog)] border border-[var(--border-strong)] shadow-xl text-sm font-semibold text-[var(--text-main)]">
            Drop any media or file to attach locally
          </div>
          <span className="text-xs text-[var(--text-muted)] mt-1.5">
            Images, videos, audio, voice files &amp; documents
          </span>
        </div>
      )}
      {/* Hidden direct inputs for Slash Command quick media insertion */}
      <input
        ref={slashImageInputRef}
        type="file"
        accept="image/*,.heic,.heif,.avif,.webp,.svg,.tiff,.tif,.raw,.bmp"
        multiple
        onChange={async (e) => {
          const files = e.target.files;
          if (files && files.length > 0 && editor) {
            for (const file of Array.from(files)) {
              const att = await saveMediaAttachment(note.id, file, { category: 'image' });
              insertMediaAttachmentNode(editor, att);
            }
          }
          e.target.value = '';
        }}
        className="hidden"
      />
      <input
        ref={slashVideoInputRef}
        type="file"
        accept="video/*,.mkv,.avi,.mov,.wmv,.flv,.webm,.mp4,.m4v,.3gp"
        multiple
        onChange={async (e) => {
          const files = e.target.files;
          if (files && files.length > 0 && editor) {
            for (const file of Array.from(files)) {
              const att = await saveMediaAttachment(note.id, file, { category: 'video' });
              insertMediaAttachmentNode(editor, att);
            }
          }
          e.target.value = '';
        }}
        className="hidden"
      />
      <input
        ref={slashFileInputRef}
        type="file"
        accept="*/*"
        multiple
        onChange={async (e) => {
          const files = e.target.files;
          if (files && files.length > 0 && editor) {
            for (const file of Array.from(files)) {
              const att = await saveMediaAttachment(note.id, file);
              insertMediaAttachmentNode(editor, att);
            }
          }
          e.target.value = '';
        }}
        className="hidden"
      />

      {/* Editor Content Canvas (Scrollable) */}
      <div
        className="flex-1 flex flex-col h-full overflow-y-auto"
        onScroll={() => {
          if (activeLink) setActiveLink(null);
          if (slashState) setSlashState(null);
        }}
        onClick={(e) => {
          // Clicking blank space below content focuses the end of the note like native Apple Notes
          if (e.target === e.currentTarget && editor && !editor.isFocused) {
            editor.chain().focus('end').run();
          }
        }}
      >
        <div className="flex-1 flex flex-col px-5 md:px-12 pt-6 md:pt-8 pb-44 md:pb-32 max-w-[760px] w-full mx-auto">
          {/* Auto-growing Note Title */}
          <textarea
            ref={titleInputRef}
            rows={1}
            value={localTitle}
            onChange={handleTitleChange}
            onBlur={handleTitleBlur}
            onKeyDown={handleTitleKeyDown}
            placeholder="Untitled"
            className="editor-title w-full font-bold tracking-tight bg-transparent border-none outline-none resize-none overflow-hidden text-[var(--text-main)] placeholder:text-[var(--text-faint)] mb-2.5 md:mb-3 transition-colors leading-tight"
            style={{ fontFamily: 'inherit', fontSize: 'var(--reading-title-size)' }}
          />

          {/* Inline Contextual Note Tags Bar */}
          <NoteTagBar
            tags={note.tags || []}
            noteTitle={localTitle}
            notePlainText={note.plainText}
            allTags={allTags}
            currentTheme={currentTheme}
            disabled={Boolean(note.isDeleted)}
            onUpdateTags={(nextTags) => {
              onSaveNote({
                tags: nextTags,
                updatedAt: Date.now(),
              });
            }}
          />

          {/* Tiptap Rich Text Content Area */}
          <div
            className="tiptap-container flex-1"
            onClick={(e) => {
              const target = e.target as HTMLElement;
              const a = target.closest('a');
              if (a && a.href) {
                e.preventDefault();
                const href = a.getAttribute('href') || a.href;
                setActiveLink({ href, rect: a.getBoundingClientRect() });
              } else {
                setActiveLink(null);
                if (e.target === e.currentTarget && editor && !editor.isFocused) {
                  editor.chain().focus('end').run();
                }
              }
            }}
            onTouchEnd={(e) => {
              const target = e.target as HTMLElement;
              const a = target.closest('a');
              if (a && a.href) {
                e.preventDefault();
                const href = a.getAttribute('href') || a.href;
                setActiveLink({ href, rect: a.getBoundingClientRect() });
              }
            }}
          >
            <EditorContent editor={editor} />
          </div>
        </div>
      </div>

      {/* Slash Command (`/`) Quick Insert Menu */}
      <SlashCommandMenu
        items={slashItems}
        selectedIndex={slashIndex}
        coords={slashState?.coords || null}
        onSelect={executeSlashCommand}
        onHoverIndex={setSlashIndex}
        onClose={() => {
          if (slashState) {
            dismissSlashForPosRef.current = slashState.range.from;
          }
          setSlashState(null);
        }}
      />

      {/* Floating Link Bubble Card for visiting, editing, and copying hyperlinks */}
      <LinkBubbleCard
        editor={editor}
        link={activeLink}
        onClose={() => setActiveLink(null)}
      />

      {/* Web Formatting Sidebar Panel (Opened by click on Format button) */}
      <FormattingSidebar
        editor={editor}
        noteId={note.id}
        isOpen={isFormattingOpen}
        onClose={onCloseFormatting}
      />

      {/* Mobile Sticky Toolbar */}
      <div className="md:hidden">
        <MobileToolbar
          editor={editor}
          noteId={note.id}
          openMediaSignal={mobileMediaSignal}
        />
      </div>
    </div>
  );
}
