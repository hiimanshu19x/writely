'use client';

import React, { useState, useMemo } from 'react';
import { createPortal } from 'react-dom';
import {
  Plus,
  Search,
  BookOpen,
  Star,
  Trash2,
  Archive,
  Settings,
  Command,
  Tag,
  Sun,
  Moon,
  Feather,
  Sparkles,
  Layers,
  ChevronRight,
  PanelLeftClose,
  Check,
  Pin,
  X,
  ArrowRight,
} from 'lucide-react';
import { Note, NoteFilter, ThemeId } from '@/types/note';
import NoteListItem from './NoteListItem';
import WritelyLogoMark from '@/components/WritelyLogoMark';
import { buildTagStyleMap, normalizeTag } from '@/lib/tag-colors';

interface SidebarProps {
  notes: Note[];
  activeNoteId: string | null;
  onSelectNote: (id: string) => void;
  onCreateNote: () => void;
  onToggleFavorite: (id: string) => void;
  onTogglePin?: (id: string) => void;
  onToggleArchive?: (id: string) => void;
  onDeleteTag?: (tag: string) => void;
  selectedTag?: string | null;
  onSelectTag?: (tag: string | null) => void;
  currentFilter: NoteFilter;
  onChangeFilter: (filter: NoteFilter) => void;
  currentTheme: ThemeId;
  onChangeTheme: (theme: ThemeId) => void;
  onOpenSettings: () => void;
  onOpenCommandPalette: () => void;
  onToggleCollapse?: () => void;
  onEmptyTrash?: () => void;
}

export default function Sidebar({
  notes,
  activeNoteId,
  onSelectNote,
  onCreateNote,
  onToggleFavorite,
  onTogglePin,
  onToggleArchive,
  onDeleteTag,
  selectedTag: propSelectedTag,
  onSelectTag,
  currentFilter,
  onChangeFilter,
  currentTheme,
  onChangeTheme,
  onOpenSettings,
  onOpenCommandPalette,
  onToggleCollapse,
  onEmptyTrash,
}: SidebarProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [tagFilterQuery, setTagFilterQuery] = useState('');
  const [internalSelectedTag, setInternalSelectedTag] = useState<string | null>(null);
  const selectedTag = propSelectedTag !== undefined ? propSelectedTag : internalSelectedTag;
  const setSelectedTag = (tag: string | null) => {
    if (onSelectTag) {
      onSelectTag(tag);
    } else {
      setInternalSelectedTag(tag);
    }
  };
  const [themeMenuOpen, setThemeMenuOpen] = useState(false);
  const [isTagsModalOpen, setIsTagsModalOpen] = useState(false);
  const isDarkTheme = ['dark', 'oled', 'midnight', 'nordic'].includes(currentTheme);

  // Extract all distinct tags from non-deleted notes
  const availableTags = useMemo(() => {
    const set = new Set<string>();
    notes
      .filter((n) => !n.isDeleted && n.tags && Array.isArray(n.tags))
      .forEach((n) => {
        n.tags.forEach((t) => {
          const clean = normalizeTag(t);
          if (clean) set.add(clean);
        });
      });
    return Array.from(set).sort();
  }, [notes]);

  const tagStyleMap = useMemo(
    () => buildTagStyleMap(notes, availableTags),
    [notes, availableTags]
  );

  const tagCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    notes
      .filter((n) => !n.isDeleted && Array.isArray(n.tags))
      .forEach((n) => {
        const seen = new Set<string>();
        n.tags.forEach((t) => {
          const clean = normalizeTag(t);
          if (clean && !seen.has(clean)) {
            seen.add(clean);
            counts[clean] = (counts[clean] || 0) + 1;
          }
        });
      });
    return counts;
  }, [notes]);

  const visibleTags = useMemo(() => {
    const q = tagFilterQuery.trim().toLowerCase().replace(/^#/, '');
    if (!q) return availableTags;
    return availableTags.filter((t) => t.includes(q));
  }, [availableTags, tagFilterQuery]);

  // Counts
  const activeCount = useMemo(
    () => notes.filter((n) => !n.isDeleted && !n.isArchived).length,
    [notes]
  );
  const favoritesCount = useMemo(
    () => notes.filter((n) => !n.isDeleted && !n.isArchived && n.favorite).length,
    [notes]
  );
  const archiveCount = useMemo(
    () => notes.filter((n) => !n.isDeleted && n.isArchived).length,
    [notes]
  );
  const trashCount = useMemo(() => notes.filter((n) => n.isDeleted).length, [notes]);

  // Filter notes based on search, current category, and selected tag
  const filteredNotes = useMemo(() => {
    return notes
      .filter((note) => {
        // Tab filter
        if (currentFilter === 'trash') {
          if (!note.isDeleted) return false;
        } else if (currentFilter === 'archive') {
          if (note.isDeleted || !note.isArchived) return false;
        } else if (currentFilter === 'favorites') {
          if (note.isDeleted || note.isArchived || !note.favorite) return false;
        } else {
          // 'all'
          if (note.isDeleted || note.isArchived) return false;
        }

        // Tag filter (normalized)
        if (selectedTag) {
          const cleanSelected = selectedTag.replace(/^#/, '').trim().toLowerCase();
          if (
            !note.tags ||
            !Array.isArray(note.tags) ||
            !note.tags.some((t) => t.replace(/^#/, '').trim().toLowerCase() === cleanSelected)
          ) {
            return false;
          }
        }

        // Search query
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase();
          const titleMatch = (note.title || '').toLowerCase().includes(q);
          const contentMatch = (note.plainText || '').toLowerCase().includes(q);
          return titleMatch || contentMatch;
        }

        return true;
      })
      .sort((a, b) => {
        // Pinned notes first
        if (a.pinned && !b.pinned) return -1;
        if (!a.pinned && b.pinned) return 1;
        // Then by last updated
        return b.updatedAt - a.updatedAt;
      });
  }, [notes, currentFilter, selectedTag, searchQuery]);

  // All 8 Curated Premium Themes
  const themes: { id: ThemeId; label: string; desc: string; color: string }[] = [
    { id: 'paper', label: 'Paper', desc: 'Editorial warm cream', color: '#FAF6EE' },
    { id: 'light', label: 'Light', desc: 'Studio neutral white', color: '#FFFFFF' },
    { id: 'dark', label: 'Dark', desc: 'Carbon zinc contrast', color: '#18181B' },
    { id: 'midnight', label: 'Midnight', desc: 'Deep night slate', color: '#0B0F19' },
    { id: 'nordic', label: 'Nordic', desc: 'Icy frost & arctic blue', color: '#2E3440' },
    { id: 'matcha', label: 'Matcha', desc: 'Japanese botanical sage', color: '#ECF1EC' },
    { id: 'rosewater', label: 'Rosewater', desc: 'Cashmere dusk blush', color: '#F3EBEB' },
    { id: 'oled', label: 'OLED', desc: 'Pitch true black', color: '#000000' },
  ];

  return (
    <aside className="w-full md:w-72 lg:w-80 h-full flex flex-col bg-[var(--bg-sidebar)] border-r border-[var(--border-subtle)] select-none shrink-0 transition-colors">
      {/* Top Header & Brand */}
      <div className="p-4 flex items-center justify-between border-b border-[var(--border-subtle)]">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-[var(--accent-main)] flex items-center justify-center text-[var(--accent-contrast)] shadow-sm shadow-[var(--accent-main)]/30 ring-1 ring-black/10 dark:ring-white/20 shrink-0">
            <WritelyLogoMark className="w-5.5 h-5.5" label="Writely" />
          </div>
          <div>
            <h1 className="font-bold text-sm tracking-tight text-[var(--text-main)] leading-none">
              Writely
            </h1>
            <span className="text-[10px] text-[var(--text-muted)] mt-0.5 tracking-tight block">
              Distraction-free thoughts
            </span>
          </div>
        </div>

        {onToggleCollapse && (
          <button
            onClick={onToggleCollapse}
            title="Collapse sidebar"
            className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-main)] hover:bg-[var(--bg-card-hover)] transition-colors hidden md:block"
          >
            <PanelLeftClose className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Action Buttons: Premium Tactile New Note & Refined Search */}
      <div className="p-3 flex flex-col gap-2">
        <button
          onClick={onCreateNote}
          className="group relative w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-[var(--accent-main)] hover:bg-[var(--accent-hover)] text-[var(--accent-contrast)] font-semibold text-xs shadow-sm shadow-[var(--accent-main)]/20 hover:shadow-md hover:shadow-[var(--accent-main)]/30 transition-all duration-200 active:scale-[0.98] ring-1 ring-black/10 dark:ring-white/10"
        >
          <div className="flex items-center gap-2.5">
            <div className="w-5 h-5 rounded-md bg-black/10 dark:bg-white/20 flex items-center justify-center transition-transform duration-300 group-hover:rotate-90">
              <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
            </div>
            <span className="font-semibold tracking-wide">New Note</span>
          </div>
          <kbd className="inline-flex items-center gap-[3px] h-5 px-1.5 rounded-md bg-black/18 dark:bg-black/25 text-[var(--accent-contrast)] border border-white/20 font-sans text-[10.5px] font-semibold leading-none tracking-tight shadow-2xs">
            <Command className="w-2.5 h-2.5 stroke-[2.3]" />
            <span>N</span>
          </kbd>
        </button>

        {/* Search input with Command Palette shortcut */}
        <div className="relative group">
          <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)] group-focus-within:text-[var(--accent-main)] transition-colors" />
          <input
            type="text"
            placeholder="Search notes..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-8.5 pr-13 py-2 rounded-xl text-xs bg-[var(--bg-card)]/90 border border-[var(--border-subtle)] hover:border-[var(--border-strong)] text-[var(--text-main)] placeholder:text-[var(--text-faint)] focus:outline-none focus:border-[var(--accent-main)] focus:ring-2 focus:ring-[var(--accent-main)]/15 transition-all shadow-2xs"
          />
          <button
            type="button"
            onClick={onOpenCommandPalette}
            title="Open Command Palette (⌘K)"
            className="absolute right-2 top-1/2 -translate-y-1/2 inline-flex items-center gap-[3px] h-5 px-1.5 rounded-md bg-[var(--bg-app)]/90 hover:bg-[var(--bg-card-hover)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] font-sans text-[10.5px] font-semibold leading-none tracking-tight text-[var(--text-muted)] hover:text-[var(--text-main)] transition-all shadow-2xs"
          >
            <Command className="w-2.5 h-2.5 stroke-[2.3]" />
            <span>K</span>
          </button>
        </div>
      </div>

      {/* Segmented Filter Pills */}
      <div className="px-3 py-1.5 flex flex-col gap-1 border-b border-[var(--border-subtle)]">
        <button
          onClick={() => {
            onChangeFilter('all');
            setSelectedTag(null);
          }}
          className={`group flex items-center justify-between px-2.5 py-2 rounded-xl text-xs font-medium transition-all duration-150 ${
            currentFilter === 'all' && selectedTag === null
              ? 'bg-[var(--bg-card-active)] text-[var(--text-main)] shadow-xs'
              : 'text-[var(--text-muted)] hover:bg-[var(--bg-card-hover)] hover:text-[var(--text-main)]'
          }`}
        >
          <div className="flex items-center gap-2.5">
            <div
              className={`w-6 h-6 rounded-lg flex items-center justify-center transition-colors ${
                currentFilter === 'all' && selectedTag === null
                  ? 'bg-[var(--accent-main)] text-[var(--accent-contrast)] shadow-2xs'
                  : 'bg-[var(--border-subtle)]/70 text-[var(--text-muted)] group-hover:text-[var(--text-main)]'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5" />
            </div>
            <span className="font-medium">All Notes</span>
          </div>
          <span className="text-[11px] text-[var(--text-faint)] font-mono px-2 py-0.5 rounded-full bg-[var(--border-subtle)]/60">
            {activeCount}
          </span>
        </button>

        <button
          onClick={() => {
            onChangeFilter('favorites');
            setSelectedTag(null);
          }}
          className={`group flex items-center justify-between px-2.5 py-2 rounded-xl text-xs font-medium transition-all duration-150 ${
            currentFilter === 'favorites' && selectedTag === null
              ? 'bg-[var(--bg-card-active)] text-[var(--text-main)] shadow-xs'
              : 'text-[var(--text-muted)] hover:bg-[var(--bg-card-hover)] hover:text-[var(--text-main)]'
          }`}
        >
          <div className="flex items-center gap-2.5">
            <div
              className={`w-6 h-6 rounded-lg flex items-center justify-center transition-colors ${
                currentFilter === 'favorites' && selectedTag === null
                  ? 'bg-amber-500 text-white shadow-2xs'
                  : 'bg-amber-500/15 text-amber-600 dark:text-amber-400 group-hover:bg-amber-500/25'
              }`}
            >
              <Star className="w-3.5 h-3.5 fill-current" />
            </div>
            <span className="font-medium">Favorites</span>
          </div>
          <span className="text-[11px] text-[var(--text-faint)] font-mono px-2 py-0.5 rounded-full bg-[var(--border-subtle)]/60">
            {favoritesCount}
          </span>
        </button>

        <button
          onClick={() => {
            onChangeFilter('archive');
            setSelectedTag(null);
          }}
          className={`group flex items-center justify-between px-2.5 py-2 rounded-xl text-xs font-medium transition-all duration-150 ${
            currentFilter === 'archive' && selectedTag === null
              ? 'bg-[var(--bg-card-active)] text-[var(--text-main)] shadow-xs'
              : 'text-[var(--text-muted)] hover:bg-[var(--bg-card-hover)] hover:text-[var(--text-main)]'
          }`}
        >
          <div className="flex items-center gap-2.5">
            <div
              className={`w-6 h-6 rounded-lg flex items-center justify-center transition-colors ${
                currentFilter === 'archive' && selectedTag === null
                  ? 'bg-[var(--accent-main)] text-[var(--accent-contrast)] shadow-2xs'
                  : 'bg-[var(--border-subtle)]/70 text-[var(--text-muted)] group-hover:text-[var(--text-main)]'
              }`}
            >
              <Archive className="w-3.5 h-3.5" />
            </div>
            <span className="font-medium">Archive</span>
          </div>
          <span className="text-[11px] text-[var(--text-faint)] font-mono px-2 py-0.5 rounded-full bg-[var(--border-subtle)]/60">
            {archiveCount}
          </span>
        </button>

        <button
          onClick={() => {
            onChangeFilter('trash');
            setSelectedTag(null);
          }}
          className={`group flex items-center justify-between px-2.5 py-2 rounded-xl text-xs font-medium transition-all duration-150 ${
            currentFilter === 'trash'
              ? 'bg-[var(--bg-card-active)] text-[var(--text-main)] shadow-xs'
              : 'text-[var(--text-muted)] hover:bg-[var(--bg-card-hover)] hover:text-[var(--text-main)]'
          }`}
        >
          <div className="flex items-center gap-2.5">
            <div
              className={`w-6 h-6 rounded-lg flex items-center justify-center transition-colors ${
                currentFilter === 'trash'
                  ? 'bg-[var(--danger-main)] text-white shadow-2xs'
                  : 'bg-rose-500/10 text-rose-600 dark:text-rose-400 group-hover:bg-rose-500/20'
              }`}
            >
              <Trash2 className="w-3.5 h-3.5" />
            </div>
            <span className="font-medium">Trash</span>
          </div>
          <span className="text-[11px] text-[var(--text-faint)] font-mono px-2 py-0.5 rounded-full bg-[var(--border-subtle)]/60">
            {trashCount}
          </span>
        </button>
      </div>

      {/* Sleek Horizontal Tags Strip + "See all ->" Desktop Explorer (Matches Mobile UX) */}
      {availableTags.length > 0 && (
        <div className="px-3 py-2.5 border-b border-[var(--border-subtle)] space-y-2">
          <div className="flex items-center justify-between px-1">
            <div className="flex items-center gap-1.5">
              <span className="text-[10px] font-bold tracking-wider text-[var(--text-faint)] uppercase">
                Tags
              </span>
              <span className="text-[10px] font-mono px-1.5 py-0.2 rounded-full bg-[var(--border-subtle)]/70 text-[var(--text-muted)]">
                {availableTags.length}
              </span>
            </div>

            <div className="flex items-center gap-2">
              {selectedTag && (
                <button
                  type="button"
                  onClick={() => setSelectedTag(null)}
                  className="text-[10px] font-semibold text-[var(--danger-main)] hover:opacity-80 flex items-center gap-0.5 transition-opacity"
                >
                  <X className="w-2.5 h-2.5" />
                  <span>Clear</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => setIsTagsModalOpen(true)}
                className="text-[11px] font-semibold text-[var(--accent-main)] hover:text-[var(--accent-hover)] flex items-center gap-1 px-1.5 py-0.5 rounded-lg hover:bg-[var(--bg-card)] transition-all active:scale-95"
              >
                <span>See all</span>
                <ArrowRight className="w-3 h-3" />
              </button>
            </div>
          </div>

          {/* Smooth 1-Row No-Scrollbar Tag Strip (Zero Vertical Clipping) */}
          <div
            style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
            onWheel={(e) => {
              if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
                e.currentTarget.scrollLeft += e.deltaY;
              }
            }}
            className="flex items-center gap-1.5 overflow-x-auto no-scrollbar px-1 py-0.5"
          >
            {availableTags.map((tag) => {
              const style = tagStyleMap[tag];
              const isSelected = selectedTag === tag;
              const stripeColor = style
                ? isDarkTheme
                  ? style.darkStripe
                  : style.stripe
                : 'var(--accent-main)';
              const pillBg = style
                ? isDarkTheme
                  ? style.darkBg
                  : style.bg
                : 'var(--bg-card)';
              const pillText = style
                ? isDarkTheme
                  ? style.darkText
                  : style.text
                : 'var(--text-main)';
              const pillBorder = style
                ? isDarkTheme
                  ? style.darkBorder
                  : style.border
                : 'var(--border-subtle)';

              return (
                <button
                  key={tag}
                  type="button"
                  onClick={() => setSelectedTag(isSelected ? null : tag)}
                  title={`#${tag} (${tagCounts[tag] || 0} notes)`}
                  style={{
                    backgroundColor: pillBg,
                    color: pillText,
                    border: isSelected ? `2px solid ${stripeColor}` : `1.5px solid ${pillBorder}`,
                  }}
                  className={`h-7 px-2.5 rounded-full text-[11px] font-semibold inline-flex items-center gap-1.5 shrink-0 transition-all duration-150 active:scale-95 ${
                    isSelected ? 'shadow-xs scale-[1.02]' : 'opacity-95 hover:opacity-100'
                  }`}
                >
                  <span
                    style={{ backgroundColor: stripeColor }}
                    className="w-2 h-2 rounded-full shrink-0"
                  />
                  <span>#{tag}</span>
                </button>
              );
            })}
          </div>

          {/* Active Selected Tag Banner with Count & Direct Delete Tag Option */}
          {selectedTag && (
            <div className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl bg-[var(--bg-card)] border border-[var(--border-subtle)] text-[11px]">
              <div className="flex items-center gap-1.5 min-w-0">
                <span
                  style={{
                    backgroundColor: tagStyleMap[selectedTag]
                      ? isDarkTheme
                        ? tagStyleMap[selectedTag].darkStripe
                        : tagStyleMap[selectedTag].stripe
                      : 'var(--accent-main)',
                  }}
                  className="w-2 h-2 rounded-full shrink-0"
                />
                <span className="font-semibold text-[var(--text-main)] truncate">
                  #{selectedTag.replace(/^#/, '')}
                </span>
                <span className="text-[10px] text-[var(--text-muted)] shrink-0">
                  ({filteredNotes.length})
                </span>
              </div>

              {onDeleteTag && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onDeleteTag(selectedTag);
                  }}
                  title={`Delete tag #${selectedTag} from all notes`}
                  className="shrink-0 inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-[var(--danger-subtle)] text-[var(--danger-main)] hover:opacity-90 text-[10px] font-semibold transition-opacity"
                >
                  <Trash2 className="w-2.5 h-2.5" />
                  <span>Delete</span>
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {/* Trash Action Bar on Desktop when viewing Trash */}
      {currentFilter === 'trash' && trashCount > 0 && onEmptyTrash && (
        <div className="mx-3 mt-2.5 px-3 py-2.5 rounded-2xl bg-[var(--danger-subtle)]/70 border border-[var(--danger-main)]/20 flex items-center justify-between gap-2 animate-in fade-in duration-150">
          <div className="min-w-0">
            <div className="text-[11px] font-bold text-[var(--danger-main)] leading-tight">
              {trashCount} {trashCount === 1 ? 'note' : 'notes'} in Trash
            </div>
            <div className="text-[10px] text-[var(--text-muted)] truncate">
              Clear all permanently
            </div>
          </div>
          <button
            type="button"
            onClick={onEmptyTrash}
            className="shrink-0 px-2.5 py-1.5 rounded-xl bg-[var(--danger-main)] text-white text-[11px] font-semibold shadow-xs hover:opacity-90 active:scale-95 transition-all flex items-center gap-1"
          >
            <Trash2 className="w-3 h-3" />
            <span>Empty Trash</span>
          </button>
        </div>
      )}

      {/* Notes List */}
      <div className="flex-1 overflow-y-auto p-2 pr-2.5 flex flex-col gap-1">
        {filteredNotes.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center text-center p-6 text-[var(--text-muted)]">
            <p className="text-sm font-medium mb-1">Nothing here yet.</p>
            <p className="text-xs text-[var(--text-faint)] mb-4">
              {currentFilter === 'trash'
                ? 'Trash is completely empty.'
                : currentFilter === 'favorites'
                ? 'Star your favorite notes for quick access.'
                : 'Create a note and start writing.'}
            </p>
            {currentFilter !== 'trash' && (
              <button
                onClick={onCreateNote}
                className="px-3 py-1.5 rounded-xl border border-[var(--border-strong)] text-xs font-medium text-[var(--text-main)] hover:bg-[var(--bg-card-hover)] transition-colors shadow-2xs"
              >
                New Note
              </button>
            )}
          </div>
        ) : (
          (() => {
            const pinnedNotes =
              currentFilter !== 'trash' ? filteredNotes.filter((n) => n.pinned) : [];
            const regularNotes =
              currentFilter !== 'trash' ? filteredNotes.filter((n) => !n.pinned) : filteredNotes;

            return (
              <>
                {pinnedNotes.length > 0 && (
                  <>
                    <div className="px-2.5 pt-1 pb-0.5 flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-[var(--accent-main)]">
                      <Pin className="w-2.5 h-2.5 fill-current -rotate-12" />
                      <span>Pinned ({pinnedNotes.length})</span>
                    </div>
                    {pinnedNotes.map((note) => (
                      <NoteListItem
                        key={note.id}
                        note={note}
                        isActive={note.id === activeNoteId}
                        currentTheme={currentTheme}
                        onSelect={() => onSelectNote(note.id)}
                        onToggleFavorite={(e) => {
                          e.stopPropagation();
                          onToggleFavorite(note.id);
                        }}
                        onTogglePin={
                          onTogglePin
                            ? (e) => {
                                e.stopPropagation();
                                onTogglePin(note.id);
                              }
                            : undefined
                        }
                      />
                    ))}
                    {regularNotes.length > 0 && (
                      <div className="px-2.5 pt-2.5 pb-0.5 text-[10px] font-semibold uppercase tracking-wider text-[var(--text-faint)]">
                        Notes
                      </div>
                    )}
                  </>
                )}
                {regularNotes.map((note) => (
                  <NoteListItem
                    key={note.id}
                    note={note}
                    isActive={note.id === activeNoteId}
                    currentTheme={currentTheme}
                    onSelect={() => onSelectNote(note.id)}
                    onToggleFavorite={(e) => {
                      e.stopPropagation();
                      onToggleFavorite(note.id);
                    }}
                    onTogglePin={
                      onTogglePin
                        ? (e) => {
                            e.stopPropagation();
                            onTogglePin(note.id);
                          }
                        : undefined
                    }
                  />
                ))}
              </>
            );
          })()
        )}
      </div>

      {/* Sidebar Footer: Theme Quick-Switch & Settings */}
      <div className="p-3 border-t border-[var(--border-subtle)] flex items-center justify-between relative bg-[var(--bg-sidebar)]">
        {/* Theme Picker Popover with all 8 themes */}
        <div className="relative">
          <button
            onClick={() => setThemeMenuOpen(!themeMenuOpen)}
            className="flex items-center gap-2 px-3 py-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)]/90 hover:bg-[var(--bg-card-hover)] text-xs font-medium text-[var(--text-main)] transition-all shadow-2xs"
            title="Change theme"
          >
            <span
              className="w-3.5 h-3.5 rounded-full border border-black/20 shrink-0 shadow-2xs"
              style={{
                backgroundColor:
                  themes.find((t) => t.id === currentTheme)?.color || '#FAF6EE',
              }}
            />
            <span className="capitalize">{currentTheme}</span>
          </button>

          {themeMenuOpen && (
            <div className="absolute bottom-full mb-2 left-0 w-48 rounded-2xl bg-[var(--bg-dialog)] border border-[var(--border-strong)] shadow-2xl p-1.5 z-50 flex flex-col gap-0.5 animate-in fade-in zoom-in-95 duration-150">
              <div className="px-2 py-1 text-[10px] font-semibold text-[var(--text-faint)] uppercase tracking-wider border-b border-[var(--border-subtle)] mb-1">
                Themes
              </div>
              {themes.map((t) => (
                <button
                  key={t.id}
                  onClick={() => {
                    onChangeTheme(t.id);
                    setThemeMenuOpen(false);
                  }}
                  className={`flex items-center justify-between px-2.5 py-1.5 rounded-xl text-xs w-full text-left transition-colors ${
                    currentTheme === t.id
                      ? 'bg-[var(--accent-subtle)] text-[var(--accent-main)] font-semibold'
                      : 'hover:bg-[var(--bg-card-hover)] text-[var(--text-main)]'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <span
                      className="w-3 h-3 rounded-full border border-black/20 shrink-0 shadow-2xs"
                      style={{ backgroundColor: t.color }}
                    />
                    <span>{t.label}</span>
                  </div>
                  {currentTheme === t.id && (
                    <Check className="w-3.5 h-3.5 text-[var(--accent-main)]" />
                  )}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Settings button with subtle gear rotate animation */}
        <button
          onClick={onOpenSettings}
          className="group p-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)]/90 text-[var(--text-muted)] hover:text-[var(--text-main)] hover:bg-[var(--bg-card-hover)] transition-all shadow-2xs"
          title="Preferences & Tools"
        >
          <Settings className="w-4 h-4 transition-transform duration-300 group-hover:rotate-45" />
        </button>
      </div>

      {/* Desktop Frosted Glass "All Tags" Explorer Modal */}
      {isTagsModalOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label="All Tags Explorer"
            onClick={() => setIsTagsModalOpen(false)}
            className="no-print fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45 dark:bg-black/70 backdrop-blur-xl animate-in fade-in duration-150"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-lg max-h-[80vh] rounded-3xl bg-[var(--bg-card)] border border-[var(--border-strong)] shadow-2xl flex flex-col overflow-hidden animate-ios-pinch-pop"
            >
              {/* Modal Header & Search */}
              <div className="px-6 pt-5 pb-4 border-b border-[var(--border-subtle)] space-y-3.5 shrink-0">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <h3 className="text-xl font-bold tracking-tight text-[var(--text-main)]">
                      Tags
                    </h3>
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[var(--bg-app)] border border-[var(--border-subtle)] text-[var(--text-muted)]">
                      {availableTags.length}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    {selectedTag && (
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedTag(null);
                          setIsTagsModalOpen(false);
                        }}
                        className="text-xs font-semibold text-[var(--danger-main)] hover:opacity-80 px-2 py-1"
                      >
                        Clear filter
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => setIsTagsModalOpen(false)}
                      className="w-8 h-8 rounded-full bg-[var(--bg-card-hover)] text-[var(--text-muted)] hover:text-[var(--text-main)] flex items-center justify-center transition-colors"
                      aria-label="Close tags modal"
                    >
                      <X className="w-4 h-4 stroke-[2.2]" />
                    </button>
                  </div>
                </div>

                <div className="w-full h-10 rounded-xl bg-[var(--bg-app)] border border-[var(--border-subtle)] px-3.5 flex items-center gap-2.5 focus-within:ring-2 focus-within:ring-[var(--accent-main)]/20 focus-within:border-[var(--accent-main)] transition-all">
                  <Search className="w-4 h-4 text-[var(--text-muted)] shrink-0" />
                  <input
                    type="text"
                    autoFocus
                    value={tagFilterQuery}
                    onChange={(e) => setTagFilterQuery(e.target.value)}
                    placeholder="Search tags..."
                    className="w-full bg-transparent text-xs text-[var(--text-main)] placeholder:text-[var(--text-muted)] outline-none"
                  />
                  {tagFilterQuery && (
                    <button
                      type="button"
                      onClick={() => setTagFilterQuery('')}
                      className="p-1 rounded-full text-[var(--text-muted)] hover:text-[var(--text-main)]"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>

              {/* Spacious Breathable Tag Cloud */}
              <div className="flex-1 overflow-y-auto p-6">
                <div className="flex flex-wrap gap-2.5">
                  {visibleTags.map((tag) => {
                    const style = tagStyleMap[tag];
                    const isSelected = selectedTag === tag;
                    const count = tagCounts[tag] || 0;
                    const stripeColor = style
                      ? isDarkTheme
                        ? style.darkStripe
                        : style.stripe
                      : 'var(--accent-main)';
                    const pillBg = style
                      ? isDarkTheme
                        ? style.darkBg
                        : style.bg
                      : 'var(--bg-card)';
                    const pillText = style
                      ? isDarkTheme
                        ? style.darkText
                        : style.text
                      : 'var(--text-main)';
                    const pillBorder = style
                      ? isDarkTheme
                        ? style.darkBorder
                        : style.border
                      : 'var(--border-subtle)';

                    return (
                      <div
                        key={tag}
                        style={{
                          backgroundColor: pillBg,
                          border: isSelected ? `2px solid ${stripeColor}` : `1.5px solid ${pillBorder}`,
                        }}
                        className={`h-10 pl-3.5 pr-2 rounded-full flex items-center gap-1.5 text-xs font-semibold transition-all duration-150 shadow-xs ${
                          isSelected ? 'shadow-md ring-2 ring-[var(--accent-main)]/25' : 'opacity-95 hover:opacity-100'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedTag(isSelected ? null : tag);
                            setIsTagsModalOpen(false);
                          }}
                          style={{ color: pillText }}
                          className="flex items-center gap-2 font-semibold text-xs py-1 cursor-pointer active:scale-95 transition-transform"
                        >
                          <span
                            style={{ backgroundColor: stripeColor }}
                            className="w-2 h-2 rounded-full shrink-0"
                          />
                          <span>#{tag}</span>
                          <span
                            style={{
                              backgroundColor: isDarkTheme
                                ? 'rgba(255,255,255,0.12)'
                                : 'rgba(0,0,0,0.06)',
                              color: pillText,
                            }}
                            className="px-2 py-0.5 rounded-full text-[10px] font-bold"
                          >
                            {count}
                          </span>
                          {isSelected && <Check className="w-3.5 h-3.5 stroke-[2.5]" />}
                        </button>

                        {onDeleteTag && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onDeleteTag(tag);
                            }}
                            title={`Delete tag #${tag} from all notes`}
                            aria-label={`Delete tag #${tag}`}
                            className="w-6 h-6 rounded-full flex items-center justify-center text-[var(--danger-main)] hover:bg-[var(--danger-subtle)] transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-3 h-3 stroke-[2.2]" />
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>

                {visibleTags.length === 0 && (
                  <div className="py-10 text-center text-xs text-[var(--text-muted)] italic">
                    No tags match &ldquo;{tagFilterQuery}&rdquo;.
                  </div>
                )}
              </div>

              {/* Modal Footer */}
              <div className="px-6 py-3.5 border-t border-[var(--border-subtle)] bg-[var(--bg-app)]/40 flex items-center justify-between text-xs text-[var(--text-muted)] shrink-0">
                <span>Click any tag to filter notes, or trash to remove across notes.</span>
                <button
                  type="button"
                  onClick={() => setIsTagsModalOpen(false)}
                  className="px-4 py-1.5 rounded-xl bg-[var(--bg-card)] border border-[var(--border-subtle)] text-[var(--text-main)] font-semibold hover:bg-[var(--bg-card-hover)] transition-colors"
                >
                  Done
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </aside>
  );
}
