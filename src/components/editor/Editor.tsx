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

import { Note } from '@/types/note';
import { extractPlainText } from '@/lib/db';
import { saveMediaAttachment } from '@/lib/media-utils';
import { MediaExtension, insertMediaAttachmentNode } from './MediaExtension';
import FormattingSidebar from './FormattingSidebar';
import MobileToolbar from './MobileToolbar';
import LinkBubbleCard from './LinkBubbleCard';

interface EditorProps {
  note: Note;
  onSaveNote: (updated: Partial<Note>) => void;
  setAutosaveStatus: (status: 'saving' | 'saved' | 'idle') => void;
  isFormattingOpen: boolean;
  onCloseFormatting: () => void;
  isMobileMediaOpen?: boolean;
  onOpenMobileMedia?: () => void;
  onCloseMobileMedia?: () => void;
}

export default function Editor({
  note,
  onSaveNote,
  setAutosaveStatus,
  isFormattingOpen,
  onCloseFormatting,
  isMobileMediaOpen,
  onOpenMobileMedia,
  onCloseMobileMedia,
}: EditorProps) {
  // Local state for title to ensure instant, zero-latency typing
  const [localTitle, setLocalTitle] = useState(note.title || '');
  const [activeLink, setActiveLink] = useState<{ href: string; rect: DOMRect } | null>(null);
  const [isDraggingMedia, setIsDraggingMedia] = useState(false);
  const titleInputRef = useRef<HTMLInputElement>(null);
  const titleDebounceRef = useRef<NodeJS.Timeout | null>(null);
  const contentDebounceRef = useRef<NodeJS.Timeout | null>(null);
  const isInternalChangeRef = useRef(false);
  const noteIdRef = useRef(note.id);
  noteIdRef.current = note.id;
  const editorInstanceRef = useRef<ReturnType<typeof useEditor>>(null);

  // Sync local title when switching notes
  useEffect(() => {
    setLocalTitle(note.title || '');
    setActiveLink(null);
    if (titleDebounceRef.current) {
      clearTimeout(titleDebounceRef.current);
      titleDebounceRef.current = null;
    }
  }, [note.id]);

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

  // Sync activeLink with selection in editor
  useEffect(() => {
    if (!editor) return;

    const handleSelectionUpdate = () => {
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

    editor.on('selectionUpdate', handleSelectionUpdate);
    return () => {
      editor.off('selectionUpdate', handleSelectionUpdate);
    };
  }, [editor]);

  // Handle title edit with instant local update and debounced save
  const handleTitleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newTitle = e.target.value;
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
  const handleTitleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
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
      {/* Editor Content Canvas (Scrollable) */}
      <div
        className="flex-1 flex flex-col h-full overflow-y-auto"
        onScroll={() => {
          if (activeLink) setActiveLink(null);
        }}
      >
        <div className="flex-1 flex flex-col px-6 md:px-12 pt-8 pb-32 max-w-[760px] w-full mx-auto">
          {/* Note Title Input */}
          <input
            ref={titleInputRef}
            type="text"
            value={localTitle}
            onChange={handleTitleChange}
            onBlur={handleTitleBlur}
            onKeyDown={handleTitleKeyDown}
            placeholder="Untitled"
            className="w-full font-bold tracking-tight bg-transparent border-none outline-none text-[var(--text-main)] placeholder:text-[var(--text-faint)] mb-6 transition-all"
            style={{ fontFamily: 'inherit', fontSize: 'var(--reading-title-size)' }}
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
          isMediaModalOpen={isMobileMediaOpen}
          onOpenMediaModal={onOpenMobileMedia}
          onCloseMediaModal={onCloseMobileMedia}
        />
      </div>
    </div>
  );
}
