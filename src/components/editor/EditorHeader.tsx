'use client';

import React, { useState } from 'react';
import {
  Star,
  Pin,
  Download,
  Trash2,
  Archive,
  Info,
  PanelLeft,
  Check,
  RotateCw,
  SlidersHorizontal,
  MoreHorizontal,
} from 'lucide-react';
import { Note } from '@/types/note';

interface EditorHeaderProps {
  note: Note;
  autosaveStatus: 'saving' | 'saved' | 'idle';
  sidebarOpen: boolean;
  onToggleSidebar: () => void;
  onToggleFavorite: () => void;
  onTogglePin?: () => void;
  onToggleArchive?: () => void;
  onOpenExport: () => void;
  onOpenInfo: () => void;
  onDeleteNote: () => void;
  isMobile?: boolean;
  onBackToMobileList?: () => void;
  isFormattingOpen?: boolean;
  onToggleFormatting?: () => void;
}

export default function EditorHeader({
  note,
  autosaveStatus,
  sidebarOpen,
  onToggleSidebar,
  onToggleFavorite,
  onTogglePin,
  onToggleArchive,
  onOpenExport,
  onOpenInfo,
  onDeleteNote,
  isMobile,
  onBackToMobileList,
  isFormattingOpen,
  onToggleFormatting,
}: EditorHeaderProps) {
  const [mobileMoreOpen, setMobileMoreOpen] = useState(false);

  return (
    <header className="flex items-center justify-between px-4 py-2.5 md:py-3 border-b border-[var(--border-subtle)] bg-[var(--bg-app)]/85 backdrop-blur-md sticky top-0 z-20 pt-[max(env(safe-area-inset-top),0.625rem)]">
      {/* Left controls */}
      <div className="flex items-center gap-2">
        {isMobile ? (
          <button
            onClick={onBackToMobileList}
            className="flex items-center gap-1 text-[15px] font-semibold text-[var(--accent-main)] hover:opacity-80 active:scale-95 transition-all px-2 py-1 -ml-2 rounded-lg"
            aria-label="Back to notes list"
          >
            <span className="text-xl leading-none -mt-0.5">‹</span>
            <span>Notes</span>
          </button>
        ) : !sidebarOpen ? (
          <button
            onClick={onToggleSidebar}
            title="Show sidebar (⌘\)"
            className="p-1.5 rounded-md hover:bg-[var(--bg-card-hover)] text-[var(--text-muted)] hover:text-[var(--text-main)] transition-colors"
            aria-label="Open sidebar"
          >
            <PanelLeft className="w-4 h-4" />
          </button>
        ) : null}

        {/* Autosave badge */}
        <div className="flex items-center gap-1.5 text-xs text-[var(--text-muted)] select-none pl-2 border-l border-[var(--border-subtle)]">
          {autosaveStatus === 'saving' ? (
            <>
              <RotateCw className="w-3 h-3 animate-spin text-[var(--accent-main)]" />
              <span className="italic">Saving...</span>
            </>
          ) : (
            <>
              <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 stroke-[2.5] animate-check-pop" />
              <span className="opacity-90 font-medium">
                Saved<span className="hidden sm:inline"> locally</span>
              </span>
            </>
          )}
        </div>
      </div>

      {/* Right controls */}
      <div className="flex items-center gap-1 md:gap-1.5">
        {/* Toggle Formatting Sidebar (Desktop only) */}
        {!isMobile && onToggleFormatting && (
          <button
            onClick={onToggleFormatting}
            title={isFormattingOpen ? 'Close format panel (⌘⇧F)' : 'Open format panel (⌘⇧F)'}
            className={`group relative flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all duration-200 active:scale-95 ${
              isFormattingOpen
                ? 'bg-[var(--accent-subtle)] text-[var(--text-main)] border border-[var(--accent-main)]/50 shadow-xs ring-2 ring-[var(--accent-main)]/20'
                : 'text-[var(--text-muted)] hover:text-[var(--text-main)] hover:bg-[var(--bg-card-hover)] border border-[var(--border-subtle)] bg-[var(--bg-card)]/40'
            }`}
            aria-label="Toggle formatting panel"
          >
            <SlidersHorizontal
              className={`w-3.5 h-3.5 transition-transform duration-300 ${
                isFormattingOpen
                  ? 'rotate-90 text-[var(--accent-main)]'
                  : 'group-hover:rotate-45'
              }`}
            />
            <span>Format</span>
            {isFormattingOpen && (
              <span className="w-1.5 h-1.5 rounded-full bg-[var(--accent-main)] ml-0.5 animate-pulse-subtle" />
            )}
          </button>
        )}

        {/* Pin toggle */}
        {onTogglePin && !note.isDeleted && (
          <button
            onClick={onTogglePin}
            title={note.pinned ? 'Unpin note' : 'Pin note to top'}
            className={`p-2 md:p-1.5 rounded-xl md:rounded-lg transition-all active:scale-90 ${
              note.pinned
                ? 'text-[var(--accent-main)] bg-[var(--accent-subtle)]'
                : 'text-[var(--text-muted)] hover:text-[var(--text-main)] hover:bg-[var(--bg-card-hover)]'
            }`}
            aria-label={note.pinned ? 'Unpin note' : 'Pin note'}
          >
            <Pin
              className={`w-4 h-4 transition-transform ${
                note.pinned ? 'fill-current -rotate-12' : ''
              }`}
            />
          </button>
        )}

        {/* Favorite toggle */}
        <button
          onClick={onToggleFavorite}
          title={note.favorite ? 'Unmark favorite' : 'Mark as favorite'}
          className={`p-2 md:p-1.5 rounded-xl md:rounded-lg transition-all active:scale-90 ${
            note.favorite
              ? 'text-amber-500 hover:text-amber-600 bg-amber-500/10'
              : 'text-[var(--text-muted)] hover:text-[var(--text-main)] hover:bg-[var(--bg-card-hover)]'
          }`}
          aria-label="Favorite note"
        >
          <Star
            className={`w-4 h-4 transition-transform ${
              note.favorite ? 'fill-amber-500 animate-star-pop' : ''
            }`}
          />
        </button>

        {/* Export button (visible on both mobile & desktop for 1-tap PDF/Markdown/HTML export) */}
        <button
          onClick={onOpenExport}
          title="Export note (PDF, Markdown, HTML...)"
          className="p-2 md:p-1.5 rounded-xl md:rounded-lg text-[var(--text-muted)] hover:text-[var(--text-main)] hover:bg-[var(--bg-card-hover)] transition-colors active:scale-90"
          aria-label="Export note"
        >
          <Download className="w-4 h-4" />
        </button>

        {/* Desktop-only secondary buttons (on mobile these live cleanly in the ••• menu) */}
        {!isMobile && (
          <>
            <button
              onClick={onOpenInfo}
              title="Note statistics & info"
              className="p-1.5 rounded-md text-[var(--text-muted)] hover:text-[var(--text-main)] hover:bg-[var(--bg-card-hover)] transition-colors"
              aria-label="Note info"
            >
              <Info className="w-4 h-4" />
            </button>

            {onToggleArchive && (
              <button
                onClick={onToggleArchive}
                title={note.isArchived ? 'Unarchive note' : 'Archive note'}
                className={`p-1.5 rounded-md transition-all active:scale-90 ${
                  note.isArchived
                    ? 'text-[var(--accent-main)] hover:opacity-80 bg-[var(--accent-subtle)]'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-main)] hover:bg-[var(--bg-card-hover)]'
                }`}
                aria-label={note.isArchived ? 'Unarchive note' : 'Archive note'}
              >
                <Archive className="w-4 h-4" />
              </button>
            )}

            <button
              onClick={onDeleteNote}
              title={note.isDeleted ? 'Delete permanently' : 'Move to trash'}
              className="p-1.5 rounded-md text-[var(--text-muted)] hover:text-[var(--danger-main)] hover:bg-[var(--danger-subtle)] transition-colors"
              aria-label="Delete note"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </>
        )}

        {/* Mobile ••• Overflow Menu (keeps top bar spacious and native) */}
        {isMobile && (
          <div className="relative">
            <button
              type="button"
              onClick={() => setMobileMoreOpen((prev) => !prev)}
              aria-label="More note actions"
              className={`p-2 rounded-xl transition-all active:scale-90 ${
                mobileMoreOpen
                  ? 'bg-[var(--bg-card-hover)] text-[var(--text-main)]'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-main)]'
              }`}
            >
              <MoreHorizontal className="w-4 h-4" />
            </button>

            {mobileMoreOpen && (
              <>
                <div
                  className="fixed inset-0 z-40"
                  onClick={() => setMobileMoreOpen(false)}
                />
                <div className="absolute right-0 top-10 z-50 w-48 rounded-2xl bg-[var(--bg-dialog)] border border-[var(--border-strong)] shadow-2xl py-1.5 text-xs text-[var(--text-main)] animate-ios-pinch-pop ring-1 ring-black/10 dark:ring-white/10">
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMoreOpen(false);
                      onOpenInfo();
                    }}
                    className="w-full text-left px-3.5 py-2.5 hover:bg-[var(--bg-card-hover)] flex items-center gap-2.5"
                  >
                    <Info className="w-4 h-4 text-[var(--text-muted)]" />
                    <span>Note Info &amp; Tags</span>
                  </button>

                  {onToggleArchive && (
                    <button
                      type="button"
                      onClick={() => {
                        setMobileMoreOpen(false);
                        onToggleArchive();
                      }}
                      className="w-full text-left px-3.5 py-2.5 hover:bg-[var(--bg-card-hover)] flex items-center gap-2.5"
                    >
                      <Archive className="w-4 h-4 text-[var(--text-muted)]" />
                      <span>{note.isArchived ? 'Unarchive Note' : 'Archive Note'}</span>
                    </button>
                  )}

                  <div className="my-1 border-t border-[var(--border-subtle)]/70" />

                  <button
                    type="button"
                    onClick={() => {
                      setMobileMoreOpen(false);
                      onDeleteNote();
                    }}
                    className="w-full text-left px-3.5 py-2.5 hover:bg-[var(--danger-subtle)] text-[var(--danger-main)] flex items-center gap-2.5 font-medium"
                  >
                    <Trash2 className="w-4 h-4" />
                    <span>{note.isDeleted ? 'Delete Forever' : 'Move to Trash'}</span>
                  </button>
                </div>
              </>
            )}
          </div>
        )}
      </div>
    </header>
  );
}
