'use client';

import React, { useState, useRef } from 'react';
import { createPortal } from 'react-dom';
import { type Editor } from '@tiptap/react';
import { openExternalLink, normalizeUrl } from '@/lib/link-utils';
import MediaAttachWidget from './MediaAttachWidget';
import {
  Bold,
  Italic,
  Strikethrough,
  Heading2,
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
} from 'lucide-react';

interface MobileToolbarProps {
  editor: Editor | null;
  noteId: string;
  isMediaModalOpen?: boolean;
  onOpenMediaModal?: () => void;
  onCloseMediaModal?: () => void;
}

export default function MobileToolbar({
  editor,
  noteId,
  isMediaModalOpen,
  onOpenMediaModal,
  onCloseMediaModal,
}: MobileToolbarProps) {
  const [linkModalOpen, setLinkModalOpen] = useState(false);
  const [internalMediaModalOpen, setInternalMediaModalOpen] = useState(false);
  const [linkUrl, setLinkUrl] = useState('');
  const savedSelectionRef = useRef<{ from: number; to: number } | null>(null);

  const mediaModalOpen =
    isMediaModalOpen !== undefined ? isMediaModalOpen : internalMediaModalOpen;

  const openMediaModal = () => {
    if (onOpenMediaModal) {
      onOpenMediaModal();
    } else {
      setInternalMediaModalOpen(true);
    }
  };

  const closeMediaModal = () => {
    if (onCloseMediaModal) {
      onCloseMediaModal();
    } else {
      setInternalMediaModalOpen(false);
    }
  };

  if (!editor) return null;

  const openLinkModal = () => {
    const { from, to, empty } = editor.state.selection;
    if (!empty) {
      savedSelectionRef.current = { from, to };
    }
    const previousUrl = editor.getAttributes('link').href || '';
    setLinkUrl(previousUrl);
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

  return (
    <>
      <div className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-[var(--bg-toolbar)] backdrop-blur-lg border-t border-[var(--border-subtle)] pb-[max(env(safe-area-inset-bottom),0.5rem)] pt-1.5 px-2.5 flex items-center gap-2">
        {/* Pinned Attach Media Button (always visible without horizontal scrolling) */}
        <button
          type="button"
          onClick={openMediaModal}
          aria-label="Attach Media"
          className={`shrink-0 h-[38px] px-2.5 flex items-center gap-1.5 rounded-xl text-xs font-semibold border transition-all active:scale-95 ${
            mediaModalOpen
              ? 'bg-[var(--accent-main)] text-[var(--accent-contrast)] border-[var(--accent-main)] shadow-xs'
              : 'bg-[var(--accent-subtle)] text-[var(--accent-main)] border-[var(--accent-main)]/25'
          }`}
        >
          <Paperclip className="w-4 h-4" />
          <span>Attach</span>
        </button>

        <div className="w-[1px] h-6 bg-[var(--border-subtle)] shrink-0" />

        <div className="flex items-center gap-1 overflow-x-auto no-scrollbar py-0.5 flex-1">
        {/* Undo */}
        <button
          type="button"
          onClick={() => editor.chain().focus().undo().run()}
          disabled={!editor.can().undo()}
          aria-label="Undo"
          className="min-w-[44px] h-[44px] flex items-center justify-center rounded-lg text-[var(--text-main)] hover:bg-[var(--bg-card-hover)] disabled:opacity-30 active:scale-95 transition-all"
        >
          <Undo className="w-5 h-5" />
        </button>

        {/* Redo */}
        <button
          type="button"
          onClick={() => editor.chain().focus().redo().run()}
          disabled={!editor.can().redo()}
          aria-label="Redo"
          className="min-w-[44px] h-[44px] flex items-center justify-center rounded-lg text-[var(--text-main)] hover:bg-[var(--bg-card-hover)] disabled:opacity-30 active:scale-95 transition-all"
        >
          <Redo className="w-5 h-5" />
        </button>

        <div className="w-[1px] h-6 bg-[var(--border-subtle)] mx-0.5 shrink-0" />

        {/* Heading */}
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
          aria-label="Heading"
          className={`min-w-[44px] h-[44px] flex items-center justify-center rounded-lg text-sm font-bold transition-all active:scale-95 ${
            editor.isActive('heading', { level: 2 })
              ? 'bg-[var(--accent-subtle)] text-[var(--accent-main)]'
              : 'text-[var(--text-main)] hover:bg-[var(--bg-card-hover)]'
          }`}
        >
          <Heading2 className="w-5 h-5" />
        </button>

        {/* Bold */}
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleBold().run()}
          aria-label="Bold"
          className={`min-w-[44px] h-[44px] flex items-center justify-center rounded-lg transition-all active:scale-95 ${
            editor.isActive('bold')
              ? 'bg-[var(--accent-subtle)] text-[var(--accent-main)]'
              : 'text-[var(--text-main)] hover:bg-[var(--bg-card-hover)]'
          }`}
        >
          <Bold className="w-5 h-5" />
        </button>

        {/* Italic */}
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleItalic().run()}
          aria-label="Italic"
          className={`min-w-[44px] h-[44px] flex items-center justify-center rounded-lg transition-all active:scale-95 ${
            editor.isActive('italic')
              ? 'bg-[var(--accent-subtle)] text-[var(--accent-main)]'
              : 'text-[var(--text-main)] hover:bg-[var(--bg-card-hover)]'
          }`}
        >
          <Italic className="w-5 h-5" />
        </button>

        {/* Strike */}
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleStrike().run()}
          aria-label="Strikethrough"
          className={`min-w-[44px] h-[44px] flex items-center justify-center rounded-lg transition-all active:scale-95 ${
            editor.isActive('strike')
              ? 'bg-[var(--accent-subtle)] text-[var(--accent-main)]'
              : 'text-[var(--text-main)] hover:bg-[var(--bg-card-hover)]'
          }`}
        >
          <Strikethrough className="w-5 h-5" />
        </button>

        <div className="w-[1px] h-6 bg-[var(--border-subtle)] mx-0.5 shrink-0" />

        {/* Checklist */}
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleTaskList().run()}
          aria-label="Checklist"
          className={`min-w-[44px] h-[44px] flex items-center justify-center rounded-lg transition-all active:scale-95 ${
            editor.isActive('taskList')
              ? 'bg-[var(--accent-subtle)] text-[var(--accent-main)]'
              : 'text-[var(--text-main)] hover:bg-[var(--bg-card-hover)]'
          }`}
        >
          <CheckSquare className="w-5 h-5" />
        </button>

        {/* Bullet List */}
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleBulletList().run()}
          aria-label="Bullet list"
          className={`min-w-[44px] h-[44px] flex items-center justify-center rounded-lg transition-all active:scale-95 ${
            editor.isActive('bulletList')
              ? 'bg-[var(--accent-subtle)] text-[var(--accent-main)]'
              : 'text-[var(--text-main)] hover:bg-[var(--bg-card-hover)]'
          }`}
        >
          <List className="w-5 h-5" />
        </button>

        {/* Numbered List */}
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleOrderedList().run()}
          aria-label="Numbered list"
          className={`min-w-[44px] h-[44px] flex items-center justify-center rounded-lg transition-all active:scale-95 ${
            editor.isActive('orderedList')
              ? 'bg-[var(--accent-subtle)] text-[var(--accent-main)]'
              : 'text-[var(--text-main)] hover:bg-[var(--bg-card-hover)]'
          }`}
        >
          <ListOrdered className="w-5 h-5" />
        </button>

        {/* Quote */}
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleBlockquote().run()}
          aria-label="Quote"
          className={`min-w-[44px] h-[44px] flex items-center justify-center rounded-lg transition-all active:scale-95 ${
            editor.isActive('blockquote')
              ? 'bg-[var(--accent-subtle)] text-[var(--accent-main)]'
              : 'text-[var(--text-main)] hover:bg-[var(--bg-card-hover)]'
          }`}
        >
          <Quote className="w-5 h-5" />
        </button>

        {/* Inline code */}
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleCode().run()}
          aria-label="Code"
          className={`min-w-[44px] h-[44px] flex items-center justify-center rounded-lg transition-all active:scale-95 ${
            editor.isActive('code')
              ? 'bg-[var(--accent-subtle)] text-[var(--accent-main)]'
              : 'text-[var(--text-main)] hover:bg-[var(--bg-card-hover)]'
          }`}
        >
          <Code className="w-5 h-5" />
        </button>

        {/* Hyperlink */}
        <button
          type="button"
          onClick={openLinkModal}
          aria-label="Link"
          className={`min-w-[44px] h-[44px] flex items-center justify-center rounded-lg transition-all active:scale-95 ${
            editor.isActive('link')
              ? 'bg-[var(--accent-subtle)] text-[var(--accent-main)]'
              : 'text-[var(--text-main)] hover:bg-[var(--bg-card-hover)]'
          }`}
        >
          <LinkIcon className="w-5 h-5" />
        </button>

        {/* Attach Media (also available in scroll bar) */}
        <button
          type="button"
          onClick={openMediaModal}
          aria-label="Attach Media"
          className={`min-w-[44px] h-[44px] flex items-center justify-center rounded-lg transition-all active:scale-95 ${
            mediaModalOpen
              ? 'bg-[var(--accent-subtle)] text-[var(--accent-main)]'
              : 'text-[var(--text-main)] hover:bg-[var(--bg-card-hover)]'
          }`}
        >
          <Paperclip className="w-5 h-5" />
        </button>

        {/* Highlight */}
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleHighlight().run()}
          aria-label="Highlight"
          className={`min-w-[44px] h-[44px] flex items-center justify-center rounded-lg transition-all active:scale-95 ${
            editor.isActive('highlight')
              ? 'bg-amber-300 text-amber-900'
              : 'text-[var(--text-main)] hover:bg-[var(--bg-card-hover)]'
          }`}
        >
          <Highlighter className="w-5 h-5" />
        </button>
        </div>
      </div>

      {/* Mobile Link Popover Modal (rendered via portal outside backdrop-blur container) */}
      {linkModalOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div className="md:hidden fixed inset-0 z-50 flex flex-col justify-end bg-black/45 backdrop-blur-xs animate-in fade-in duration-150">
            <div className="flex-1" onClick={() => setLinkModalOpen(false)} />
            <div className="bg-[var(--bg-dialog)] border-t border-[var(--border-subtle)] rounded-t-2xl p-4 shadow-2xl safe-bottom max-w-lg mx-auto w-full animate-in slide-in-from-bottom-5 duration-200">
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

      {/* Centered Attach Media Popup on Mobile (clear, unclipped, full viewport backdrop) */}
      {mediaModalOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Attach Media"
            onClick={closeMediaModal}
            className="md:hidden fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in duration-150"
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
