'use client';

import React, { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { type Editor } from '@tiptap/react';
import { openExternalLink, normalizeUrl } from '@/lib/link-utils';
import MediaAttachWidget from './MediaAttachWidget';
import {
  Bold,
  Italic,
  Underline as UnderlineIcon,
  Strikethrough,
  CheckSquare,
  List,
  ListOrdered,
  Quote,
  Code,
  Link as LinkIcon,
  Paperclip,
  HardDrive,
  ExternalLink,
  Trash2,
  X,
  Highlighter,
  Undo,
  Redo,
  Slash,
} from 'lucide-react';

interface MobileToolbarProps {
  editor: Editor | null;
  noteId: string;
  openMediaSignal?: number;
}

export default function MobileToolbar({
  editor,
  noteId,
  openMediaSignal,
}: MobileToolbarProps) {
  const [linkModalOpen, setLinkModalOpen] = useState(false);
  const [mediaModalOpen, setMediaModalOpen] = useState(false);
  const [formatSheetOpen, setFormatSheetOpen] = useState(false);
  const [linkUrl, setLinkUrl] = useState('');
  const [keyboardOffset, setKeyboardOffset] = useState(0);
  const [, setEditorTick] = useState(0);
  const savedSelectionRef = useRef<{ from: number; to: number } | null>(null);

  // Re-render immediately whenever Tiptap selection, marks, blocks, or history change
  useEffect(() => {
    if (!editor) return;
    const bump = () => setEditorTick((t) => (t + 1) % 1000000);
    editor.on('transaction', bump);
    editor.on('selectionUpdate', bump);
    editor.on('update', bump);
    editor.on('focus', bump);
    editor.on('blur', bump);
    return () => {
      editor.off('transaction', bump);
      editor.off('selectionUpdate', bump);
      editor.off('update', bump);
      editor.off('focus', bump);
      editor.off('blur', bump);
    };
  }, [editor]);

  useEffect(() => {
    if (openMediaSignal && openMediaSignal > 0) {
      setMediaModalOpen(true);
    }
  }, [openMediaSignal]);

  // Keep floating bottom bar cleanly anchored above mobile virtual keyboard
  useEffect(() => {
    if (typeof window === 'undefined' || !window.visualViewport) return;
    const vv = window.visualViewport;
    const updateOffset = () => {
      const offset = Math.max(0, window.innerHeight - vv.height - vv.offsetTop);
      setKeyboardOffset(offset);
    };
    vv.addEventListener('resize', updateOffset);
    vv.addEventListener('scroll', updateOffset);
    return () => {
      vv.removeEventListener('resize', updateOffset);
      vv.removeEventListener('scroll', updateOffset);
    };
  }, []);

  if (!editor) return null;

  const isHeading1 = editor.isActive('heading', { level: 1 });
  const isHeading2 = editor.isActive('heading', { level: 2 });
  const isHeading3 = editor.isActive('heading', { level: 3 });
  const isBullet = editor.isActive('bulletList');
  const isOrdered = editor.isActive('orderedList');
  const isBlockquote = editor.isActive('blockquote');
  const isCode = editor.isActive('code');
  const isCodeBlock = editor.isActive('codeBlock');
  const isTaskList = editor.isActive('taskList');
  const isBody =
    editor.isActive('paragraph') &&
    !isHeading1 &&
    !isHeading2 &&
    !isHeading3 &&
    !isBullet &&
    !isOrdered &&
    !isBlockquote &&
    !isCodeBlock &&
    !isTaskList;

  const openLinkModal = () => {
    const { from, to, empty } = editor.state.selection;
    if (!empty) {
      savedSelectionRef.current = { from, to };
    }
    const previousUrl = editor.getAttributes('link').href || '';
    setLinkUrl(previousUrl);
    setFormatSheetOpen(false);
    setLinkModalOpen(true);
  };

  const applyLink = () => {
    if (!linkUrl.trim()) {
      editor.chain().focus().unsetLink().run();
    } else {
      const finalUrl = normalizeUrl(linkUrl);

      if (savedSelectionRef.current && !editor.isActive('link')) {
        editor
          .chain()
          .setTextSelection(savedSelectionRef.current)
          .setLink({ href: finalUrl, target: '_blank' })
          .focus()
          .run();
        savedSelectionRef.current = null;
      } else if (editor.state.selection.empty && !editor.isActive('link')) {
        editor
          .chain()
          .focus()
          .insertContent({
            type: 'text',
            text: finalUrl,
            marks: [
              {
                type: 'link',
                attrs: {
                  href: finalUrl,
                  target: '_blank',
                },
              },
            ],
          })
          .run();
      } else {
        editor
          .chain()
          .focus()
          .extendMarkRange('link')
          .setLink({ href: finalUrl, target: '_blank' })
          .run();
      }
    }
    setLinkModalOpen(false);
  };

  const removeLink = () => {
    editor.chain().focus().unsetLink().run();
    setLinkUrl('');
    setLinkModalOpen(false);
  };

  const triggerQuickSlash = () => {
    const { $from } = editor.state.selection;
    const textBefore = $from.parent.textBetween(0, $from.parentOffset, '\ufffc', '\ufffc');
    const needsSpace = textBefore.length > 0 && !/\s$/.test(textBefore);
    editor
      .chain()
      .focus()
      .insertContent(needsSpace ? ' /' : '/')
      .run();
  };

  const preventFocusLoss = (e: React.MouseEvent | React.TouchEvent) => {
    e.preventDefault();
  };

  const closeMediaModal = () => setMediaModalOpen(false);

  return (
    <>
      {/* Premium Apple-Grade Mobile Floating Glass Capsule Dock */}
      <div
        style={{
          bottom: keyboardOffset > 0 ? `${keyboardOffset + 10}px` : undefined,
        }}
        className="no-print md:hidden fixed bottom-[max(env(safe-area-inset-bottom),0.75rem)] left-2.5 right-2.5 z-40 rounded-[24px] bg-[var(--bg-toolbar)]/92 backdrop-blur-2xl border border-[var(--border-strong)]/55 shadow-[0_14px_38px_-10px_rgba(0,0,0,0.22),0_2px_10px_-2px_rgba(0,0,0,0.08)] ring-1 ring-white/30 dark:ring-white/10 px-1.5 py-1.5 flex items-center justify-between gap-1 transition-[bottom] duration-150"
      >
        {/* Left: Primary Hero CTA + Unified Formatting Controls */}
        <div
          style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
          className="flex items-center justify-between gap-0.5 flex-1 min-w-0 overflow-x-auto no-scrollbar"
        >
          {/* Quick Insert (`/`) Hero Pill */}
          <button
            type="button"
            onMouseDown={preventFocusLoss}
            onClick={triggerQuickSlash}
            aria-label="Quick Insert"
            title="Quick insert (/)"
            className="h-9 px-2.5 flex items-center gap-1 rounded-2xl bg-[var(--accent-main)] text-[var(--accent-contrast)] text-[11.5px] font-semibold shadow-sm shadow-[var(--accent-main)]/25 active:scale-95 transition-all shrink-0"
          >
            <Slash className="w-3.5 h-3.5 stroke-[2.5]" />
            <span>Insert</span>
          </button>

          {/* Simple Format Sheet (`Aa`) */}
          <button
            type="button"
            onMouseDown={preventFocusLoss}
            onClick={() => setFormatSheetOpen((prev) => !prev)}
            aria-label="Formatting"
            aria-pressed={formatSheetOpen}
            className={`h-9 px-2.5 flex items-center justify-center rounded-xl text-[13.5px] font-bold tracking-tight transition-all active:scale-90 shrink-0 ${
              formatSheetOpen
                ? 'bg-[var(--accent-main)]/15 text-[var(--accent-main)] ring-1.5 ring-[var(--accent-main)]/50 shadow-2xs'
                : 'text-[var(--text-main)]/85 hover:bg-[var(--bg-card-hover)]'
            }`}
          >
            <span>Aa</span>
          </button>

          {/* 1-Tap Checklist */}
          <button
            type="button"
            onMouseDown={preventFocusLoss}
            onClick={() => editor.chain().focus().toggleTaskList().run()}
            aria-label="Checklist"
            aria-pressed={isTaskList}
            className={`w-9 h-9 flex items-center justify-center rounded-xl transition-all active:scale-90 shrink-0 ${
              isTaskList
                ? 'bg-[var(--accent-main)]/15 text-[var(--accent-main)] ring-1.5 ring-[var(--accent-main)]/50 shadow-2xs'
                : 'text-[var(--text-main)]/85 hover:bg-[var(--bg-card-hover)]'
            }`}
          >
            <CheckSquare className="w-[17px] h-[17px] stroke-[2]" />
          </button>

          {/* 1-Tap Attach Media */}
          <button
            type="button"
            onMouseDown={preventFocusLoss}
            onClick={() => setMediaModalOpen(true)}
            aria-label="Attach Media"
            aria-pressed={mediaModalOpen}
            className={`h-9 px-2 flex items-center gap-1 rounded-xl text-[11.5px] font-medium transition-all active:scale-90 shrink-0 ${
              mediaModalOpen
                ? 'bg-[var(--accent-main)]/15 text-[var(--accent-main)] ring-1.5 ring-[var(--accent-main)]/50 shadow-2xs'
                : 'text-[var(--text-main)]/85 hover:bg-[var(--bg-card-hover)]'
            }`}
          >
            <Paperclip className="w-3.5 h-3.5 stroke-[2]" />
            <span>Attach</span>
          </button>

          {/* Hyperlink */}
          <button
            type="button"
            onMouseDown={preventFocusLoss}
            onClick={openLinkModal}
            aria-label="Link"
            aria-pressed={editor.isActive('link')}
            className={`w-9 h-9 flex items-center justify-center rounded-xl transition-all active:scale-90 shrink-0 ${
              editor.isActive('link')
                ? 'bg-[var(--accent-main)]/15 text-[var(--accent-main)] ring-1.5 ring-[var(--accent-main)]/50 shadow-2xs'
                : 'text-[var(--text-main)]/85 hover:bg-[var(--bg-card-hover)]'
            }`}
          >
            <LinkIcon className="w-[17px] h-[17px] stroke-[2]" />
          </button>
        </div>

        {/* Hairline Divider */}
        <div className="w-px h-5 bg-[var(--border-strong)]/40 shrink-0" />

        {/* Right: History Pill Well (Undo / Redo) */}
        <div className="flex items-center gap-0.5 rounded-2xl bg-[var(--bg-card)]/70 border border-[var(--border-subtle)]/60 p-0.5 shrink-0">
          <button
            type="button"
            onMouseDown={preventFocusLoss}
            onClick={() => editor.chain().focus().undo().run()}
            disabled={!editor.can().undo()}
            aria-label="Undo"
            className="w-7 h-8 flex items-center justify-center rounded-xl text-[var(--text-main)] hover:bg-[var(--bg-card-hover)] disabled:opacity-25 active:scale-90 transition-all"
          >
            <Undo className="w-3.5 h-3.5 stroke-[2]" />
          </button>

          <button
            type="button"
            onMouseDown={preventFocusLoss}
            onClick={() => editor.chain().focus().redo().run()}
            disabled={!editor.can().redo()}
            aria-label="Redo"
            className="w-7 h-8 flex items-center justify-center rounded-xl text-[var(--text-main)] hover:bg-[var(--bg-card-hover)] disabled:opacity-25 active:scale-90 transition-all"
          >
            <Redo className="w-3.5 h-3.5 stroke-[2]" />
          </button>
        </div>
      </div>

      {/* Simple Apple-Notes Style Mobile Format Popover Sheet (`Aa`) */}
      {formatSheetOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Simple formatting"
            onClick={() => setFormatSheetOpen(false)}
            className="no-print md:hidden fixed inset-0 z-50 flex flex-col justify-end bg-black/35 backdrop-blur-xs animate-in fade-in duration-150"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              onMouseDown={preventFocusLoss}
              className="bg-[var(--bg-dialog)]/95 backdrop-blur-2xl border-t border-[var(--border-strong)] rounded-t-[28px] px-4 pt-2.5 pb-[max(env(safe-area-inset-bottom),1.35rem)] shadow-2xl max-w-lg mx-auto w-full animate-in slide-in-from-bottom-5 duration-200 space-y-3.5"
            >
              <div className="w-10 h-1 rounded-full bg-[var(--text-muted)]/30 mx-auto" />
              <div className="flex items-center justify-between">
                <span className="text-sm font-bold tracking-tight text-[var(--text-main)]">Format</span>
                <button
                  type="button"
                  onClick={() => setFormatSheetOpen(false)}
                  className="w-7 h-7 rounded-full bg-[var(--bg-card)] border border-[var(--border-subtle)] text-[var(--text-muted)] flex items-center justify-center active:scale-90 transition-transform"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Text Styles Row */}
              <div className="grid grid-cols-4 gap-1.5">
                <button
                  type="button"
                  onMouseDown={preventFocusLoss}
                  onClick={() => {
                    editor.chain().focus().toggleHeading({ level: 1 }).run();
                  }}
                  aria-pressed={isHeading1}
                  className={`py-2 rounded-xl text-sm font-bold border transition-all active:scale-95 ${
                    isHeading1
                      ? 'bg-[var(--accent-main)] text-[var(--accent-contrast)] border-[var(--accent-main)] shadow-xs'
                      : 'bg-[var(--bg-card)] border-[var(--border-subtle)] text-[var(--text-main)]'
                  }`}
                >
                  Title
                </button>
                <button
                  type="button"
                  onMouseDown={preventFocusLoss}
                  onClick={() => {
                    editor.chain().focus().toggleHeading({ level: 2 }).run();
                  }}
                  aria-pressed={isHeading2}
                  className={`py-2 rounded-xl text-xs font-bold border transition-all active:scale-95 ${
                    isHeading2
                      ? 'bg-[var(--accent-main)] text-[var(--accent-contrast)] border-[var(--accent-main)] shadow-xs'
                      : 'bg-[var(--bg-card)] border-[var(--border-subtle)] text-[var(--text-main)]'
                  }`}
                >
                  Heading
                </button>
                <button
                  type="button"
                  onMouseDown={preventFocusLoss}
                  onClick={() => {
                    editor.chain().focus().toggleHeading({ level: 3 }).run();
                  }}
                  aria-pressed={isHeading3}
                  className={`py-2 rounded-xl text-xs font-semibold border transition-all active:scale-95 ${
                    isHeading3
                      ? 'bg-[var(--accent-main)] text-[var(--accent-contrast)] border-[var(--accent-main)] shadow-xs'
                      : 'bg-[var(--bg-card)] border-[var(--border-subtle)] text-[var(--text-main)]'
                  }`}
                >
                  Subhead
                </button>
                <button
                  type="button"
                  onMouseDown={preventFocusLoss}
                  onClick={() => {
                    editor.chain().focus().setParagraph().run();
                  }}
                  aria-pressed={isBody}
                  className={`py-2 rounded-xl text-xs font-medium border transition-all active:scale-95 ${
                    isBody
                      ? 'bg-[var(--accent-main)] text-[var(--accent-contrast)] border-[var(--accent-main)] shadow-xs'
                      : 'bg-[var(--bg-card)] border-[var(--border-subtle)] text-[var(--text-main)]'
                  }`}
                >
                  Body
                </button>
              </div>

              {/* Inline Styles Row */}
              <div className="grid grid-cols-5 gap-1.5">
                <button
                  type="button"
                  onMouseDown={preventFocusLoss}
                  onClick={() => editor.chain().focus().toggleBold().run()}
                  aria-label="Bold"
                  aria-pressed={editor.isActive('bold')}
                  className={`h-11 rounded-xl border flex items-center justify-center transition-all active:scale-95 ${
                    editor.isActive('bold')
                      ? 'bg-[var(--accent-main)] text-[var(--accent-contrast)] border-[var(--accent-main)] shadow-xs'
                      : 'bg-[var(--bg-card)] border-[var(--border-subtle)] text-[var(--text-main)]'
                  }`}
                >
                  <Bold className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onMouseDown={preventFocusLoss}
                  onClick={() => editor.chain().focus().toggleItalic().run()}
                  aria-label="Italic"
                  aria-pressed={editor.isActive('italic')}
                  className={`h-11 rounded-xl border flex items-center justify-center transition-all active:scale-95 ${
                    editor.isActive('italic')
                      ? 'bg-[var(--accent-main)] text-[var(--accent-contrast)] border-[var(--accent-main)] shadow-xs'
                      : 'bg-[var(--bg-card)] border-[var(--border-subtle)] text-[var(--text-main)]'
                  }`}
                >
                  <Italic className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onMouseDown={preventFocusLoss}
                  onClick={() => editor.chain().focus().toggleUnderline().run()}
                  aria-label="Underline"
                  aria-pressed={editor.isActive('underline')}
                  className={`h-11 rounded-xl border flex items-center justify-center transition-all active:scale-95 ${
                    editor.isActive('underline')
                      ? 'bg-[var(--accent-main)] text-[var(--accent-contrast)] border-[var(--accent-main)] shadow-xs'
                      : 'bg-[var(--bg-card)] border-[var(--border-subtle)] text-[var(--text-main)]'
                  }`}
                >
                  <UnderlineIcon className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onMouseDown={preventFocusLoss}
                  onClick={() => editor.chain().focus().toggleStrike().run()}
                  aria-label="Strikethrough"
                  aria-pressed={editor.isActive('strike')}
                  className={`h-11 rounded-xl border flex items-center justify-center transition-all active:scale-95 ${
                    editor.isActive('strike')
                      ? 'bg-[var(--accent-main)] text-[var(--accent-contrast)] border-[var(--accent-main)] shadow-xs'
                      : 'bg-[var(--bg-card)] border-[var(--border-subtle)] text-[var(--text-main)]'
                  }`}
                >
                  <Strikethrough className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onMouseDown={preventFocusLoss}
                  onClick={() => editor.chain().focus().toggleHighlight().run()}
                  aria-label="Highlight"
                  aria-pressed={editor.isActive('highlight')}
                  className={`h-11 rounded-xl border flex items-center justify-center transition-all active:scale-95 ${
                    editor.isActive('highlight')
                      ? 'bg-amber-400 text-amber-950 border-amber-500 shadow-xs'
                      : 'bg-[var(--bg-card)] border-[var(--border-subtle)] text-[var(--text-main)]'
                  }`}
                >
                  <Highlighter className="w-4 h-4" />
                </button>
              </div>

              {/* Lists & Blocks Row */}
              <div className="grid grid-cols-4 gap-1.5">
                <button
                  type="button"
                  onMouseDown={preventFocusLoss}
                  onClick={() => editor.chain().focus().toggleBulletList().run()}
                  aria-pressed={isBullet}
                  className={`h-11 rounded-xl border flex items-center justify-center gap-1.5 text-xs font-medium transition-all active:scale-95 ${
                    isBullet
                      ? 'bg-[var(--accent-main)] text-[var(--accent-contrast)] border-[var(--accent-main)] shadow-xs'
                      : 'bg-[var(--bg-card)] border-[var(--border-subtle)] text-[var(--text-main)]'
                  }`}
                >
                  <List className="w-4 h-4" />
                  <span>Bullets</span>
                </button>
                <button
                  type="button"
                  onMouseDown={preventFocusLoss}
                  onClick={() => editor.chain().focus().toggleOrderedList().run()}
                  aria-pressed={isOrdered}
                  className={`h-11 rounded-xl border flex items-center justify-center gap-1.5 text-xs font-medium transition-all active:scale-95 ${
                    isOrdered
                      ? 'bg-[var(--accent-main)] text-[var(--accent-contrast)] border-[var(--accent-main)] shadow-xs'
                      : 'bg-[var(--bg-card)] border-[var(--border-subtle)] text-[var(--text-main)]'
                  }`}
                >
                  <ListOrdered className="w-4 h-4" />
                  <span>1. 2.</span>
                </button>
                <button
                  type="button"
                  onMouseDown={preventFocusLoss}
                  onClick={() => editor.chain().focus().toggleBlockquote().run()}
                  aria-pressed={isBlockquote}
                  className={`h-11 rounded-xl border flex items-center justify-center gap-1.5 text-xs font-medium transition-all active:scale-95 ${
                    isBlockquote
                      ? 'bg-[var(--accent-main)] text-[var(--accent-contrast)] border-[var(--accent-main)] shadow-xs'
                      : 'bg-[var(--bg-card)] border-[var(--border-subtle)] text-[var(--text-main)]'
                  }`}
                >
                  <Quote className="w-4 h-4" />
                  <span>Quote</span>
                </button>
                <button
                  type="button"
                  onMouseDown={preventFocusLoss}
                  onClick={() => editor.chain().focus().toggleCode().run()}
                  aria-pressed={isCode}
                  className={`h-11 rounded-xl border flex items-center justify-center gap-1.5 text-xs font-medium transition-all active:scale-95 ${
                    isCode
                      ? 'bg-[var(--accent-main)] text-[var(--accent-contrast)] border-[var(--accent-main)] shadow-xs'
                      : 'bg-[var(--bg-card)] border-[var(--border-subtle)] text-[var(--text-main)]'
                  }`}
                >
                  <Code className="w-4 h-4" />
                  <span>Code</span>
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}

      {/* Mobile Link Popover Modal (rendered via portal outside backdrop-blur container) */}
      {linkModalOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div className="no-print md:hidden fixed inset-0 z-50 flex flex-col justify-end bg-black/45 backdrop-blur-xs animate-in fade-in duration-150">
            <div className="flex-1" onClick={() => setLinkModalOpen(false)} />
            <div className="bg-[var(--bg-dialog)] border-t border-[var(--border-subtle)] rounded-t-2xl p-4 shadow-2xl pb-[max(env(safe-area-inset-bottom),1rem)] max-w-lg mx-auto w-full animate-in slide-in-from-bottom-5 duration-200">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <LinkIcon className="w-4 h-4 text-[var(--accent-main)]" />
                  <span className="text-sm font-semibold text-[var(--text-main)]">
                    {editor.isActive('link') ? 'Edit Hyperlink' : 'Add Hyperlink'}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setLinkModalOpen(false)}
                  className="p-1 rounded-full text-[var(--text-muted)] hover:bg-[var(--bg-card-hover)]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="flex items-center gap-2 mb-3">
                <input
                  type="url"
                  inputMode="url"
                  autoCapitalize="none"
                  autoCorrect="off"
                  placeholder="https://example.com"
                  value={linkUrl}
                  onChange={(e) => setLinkUrl(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      applyLink();
                    }
                  }}
                  autoFocus
                  className="flex-1 text-sm px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-app)] text-[var(--text-main)] outline-none focus:border-[var(--accent-main)]"
                />
                <button
                  type="button"
                  onClick={applyLink}
                  className="px-4 py-2 bg-[var(--accent-main)] text-[var(--accent-contrast)] text-sm font-semibold rounded-xl hover:opacity-90 active:scale-95 transition-all shrink-0"
                >
                  Save
                </button>
              </div>

              {editor.isActive('link') && (
                <div className="flex items-center justify-between pt-2 border-t border-[var(--border-subtle)]">
                  <a
                    href={normalizeUrl(editor.getAttributes('link').href || linkUrl) || '#'}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => {
                      openExternalLink(editor.getAttributes('link').href || linkUrl);
                    }}
                    className="flex items-center gap-1.5 text-xs font-medium text-[var(--accent-main)] hover:underline cursor-pointer"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>Visit site ↗</span>
                  </a>
                  <button
                    type="button"
                    onClick={removeLink}
                    className="flex items-center gap-1.5 text-xs font-medium text-[var(--danger-main)] hover:underline"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Remove Link</span>
                  </button>
                </div>
              )}
            </div>
          </div>,
          document.body
        )}

      {/* Centered Attach Media Popup on Mobile */}
      {mediaModalOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Attach Media"
            onClick={closeMediaModal}
            className="no-print md:hidden fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in duration-150"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-sm rounded-3xl bg-[var(--bg-dialog)] border border-[var(--border-strong)] shadow-2xl p-5 text-[var(--text-main)] animate-ios-pinch-pop max-h-[85vh] overflow-y-auto"
              style={{ transformOrigin: 'center center' }}
            >
              {/* Popup Header */}
              <div className="flex items-center justify-between pb-3.5 mb-4 border-b border-[var(--border-subtle)]">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-[var(--accent-subtle)] text-[var(--accent-main)] flex items-center justify-center shrink-0">
                    <Paperclip className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold tracking-tight text-[var(--text-main)]">
                      Attach Media
                    </h3>
                    <div className="flex items-center gap-1 text-[10px] text-[var(--text-muted)]">
                      <HardDrive className="w-2.5 h-2.5 text-[var(--accent-main)]" />
                      <span>Local only &bull; All formats</span>
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={closeMediaModal}
                  aria-label="Close attach media popup"
                  className="p-1.5 rounded-full text-[var(--text-muted)] hover:text-[var(--text-main)] hover:bg-[var(--bg-card-hover)] transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <MediaAttachWidget
                editor={editor}
                noteId={noteId}
                variant="popup"
                onAttached={closeMediaModal}
              />
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
