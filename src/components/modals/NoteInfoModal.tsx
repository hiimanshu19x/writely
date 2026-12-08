'use client';

import React, { useMemo, useState } from 'react';
import { X, Calendar, Clock, BookOpen, Tag as TagIcon, Plus } from 'lucide-react';
import { Note, ThemeId } from '@/types/note';
import { calculateNoteStats } from '@/lib/stats';
import { getContextualTagStyle, getNoteTagStyles, normalizeTag } from '@/lib/tag-colors';

interface NoteInfoModalProps {
  note: Note | null;
  isOpen: boolean;
  onClose: () => void;
  onUpdateTags?: (tags: string[]) => void;
  currentTheme?: ThemeId;
  allTags?: string[];
}

export default function NoteInfoModal({
  note,
  isOpen,
  onClose,
  onUpdateTags,
  currentTheme = 'paper',
  allTags = [],
}: NoteInfoModalProps) {
  const [newTagInput, setNewTagInput] = useState('');
  const isDarkTheme = ['dark', 'oled', 'midnight', 'nordic'].includes(currentTheme);

  const styledTags = useMemo(() => {
    if (!note) return [];
    return getNoteTagStyles(note.tags, {
      title: note.title,
      plainText: note.plainText,
      tags: note.tags,
    });
  }, [note]);

  const suggestedTags = useMemo(() => {
    if (!note) return [];
    const currentSet = new Set((note.tags || []).map(normalizeTag));
    return allTags.map(normalizeTag).filter((t) => t && !currentSet.has(t)).slice(0, 8);
  }, [note, allTags]);

  if (!isOpen || !note) return null;

  const stats = calculateNoteStats(note.plainText || '');

  const createdDate = new Date(note.createdAt).toLocaleString(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  });

  const updatedDate = new Date(note.updatedAt).toLocaleString(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  });

  const handleAddTag = (e: React.FormEvent) => {
    e.preventDefault();
    const tag = newTagInput.trim().toLowerCase().replace(/^#/, '');
    if (!tag) return;

    const existing = note.tags || [];
    if (!existing.includes(tag)) {
      const updated = [...existing, tag];
      onUpdateTags?.(updated);
    }
    setNewTagInput('');
  };

  const handleRemoveTag = (tagToRemove: string) => {
    const cleanRemove = tagToRemove.replace(/^#/, '').trim().toLowerCase();
    const updated = (note.tags || []).filter(
      (t) => t.replace(/^#/, '').trim().toLowerCase() !== cleanRemove
    );
    onUpdateTags?.(updated);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs animate-in fade-in duration-150"
    >
      <div
        className="no-print w-full max-w-sm rounded-3xl bg-[var(--bg-dialog)] border border-[var(--border-strong)] shadow-2xl p-5 text-[var(--text-main)] transition-all animate-ios-pinch-pop"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-[var(--border-subtle)] mb-4">
          <div className="flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-[var(--accent-main)]" />
            <h3 className="text-base font-semibold">Note Details</h3>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-main)] hover:bg-[var(--bg-card-hover)] transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Statistics Grid */}
        <div className="grid grid-cols-2 gap-2 mb-4">
          <div className="p-3 rounded-xl bg-[var(--bg-card)] border border-[var(--border-subtle)]">
            <div className="text-xl font-bold font-mono text-[var(--text-main)]">
              {stats.words.toLocaleString()}
            </div>
            <div className="text-[11px] text-[var(--text-muted)] uppercase tracking-wider">
              Words
            </div>
          </div>

          <div className="p-3 rounded-xl bg-[var(--bg-card)] border border-[var(--border-subtle)]">
            <div className="text-xl font-bold font-mono text-[var(--text-main)]">
              {stats.characters.toLocaleString()}
            </div>
            <div className="text-[11px] text-[var(--text-muted)] uppercase tracking-wider">
              Characters
            </div>
          </div>

          <div className="p-3 rounded-xl bg-[var(--bg-card)] border border-[var(--border-subtle)]">
            <div className="text-base font-bold font-mono text-[var(--text-main)]">
              ~{stats.readingTimeMinutes} min
            </div>
            <div className="text-[11px] text-[var(--text-muted)] uppercase tracking-wider">
              Reading time
            </div>
          </div>

          <div className="p-3 rounded-xl bg-[var(--bg-card)] border border-[var(--border-subtle)]">
            <div className="text-base font-bold font-mono text-[var(--text-main)]">
              {stats.paragraphs}
            </div>
            <div className="text-[11px] text-[var(--text-muted)] uppercase tracking-wider">
              Paragraphs
            </div>
          </div>
        </div>

        {/* Timestamps */}
        <div className="flex flex-col gap-2 p-3 rounded-xl bg-[var(--bg-card)] border border-[var(--border-subtle)] mb-4 text-xs">
          <div className="flex items-center justify-between text-[var(--text-muted)]">
            <div className="flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5" />
              <span>Created</span>
            </div>
            <span className="font-mono text-[11px] text-[var(--text-main)]">
              {createdDate}
            </span>
          </div>

          <div className="flex items-center justify-between text-[var(--text-muted)]">
            <div className="flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5" />
              <span>Last Modified</span>
            </div>
            <span className="font-mono text-[11px] text-[var(--text-main)]">
              {updatedDate}
            </span>
          </div>
        </div>

        {/* Tags */}
        <div className="p-3 rounded-xl bg-[var(--bg-card)] border border-[var(--border-subtle)]">
          <div className="flex items-center gap-1.5 mb-2 text-xs font-semibold text-[var(--text-muted)]">
            <TagIcon className="w-3.5 h-3.5" />
            <span>Tags</span>
          </div>

          <div className="flex flex-wrap gap-1.5 mb-3">
            {styledTags.length === 0 && (
              <span className="text-[11px] text-[var(--text-faint)] italic">
                No tags added yet
              </span>
            )}
            {styledTags.map(({ tag, style }) => (
              <span
                key={tag}
                style={{
                  backgroundColor: isDarkTheme ? style.darkBg : style.bg,
                  color: isDarkTheme ? style.darkText : style.text,
                  borderColor: isDarkTheme ? style.darkBorder : style.border,
                }}
                className="inline-flex items-center gap-1.5 pl-2.5 pr-1.5 py-1 rounded-full text-[11px] border font-semibold transition-all"
              >
                <span
                  style={{ backgroundColor: isDarkTheme ? style.darkStripe : style.stripe }}
                  className="w-1.5 h-1.5 rounded-full shrink-0"
                />
                <span>#{tag}</span>
                <button
                  type="button"
                  onClick={() => handleRemoveTag(tag)}
                  aria-label={`Remove tag #${tag}`}
                  className="w-4 h-4 rounded-full hover:bg-black/10 dark:hover:bg-white/15 flex items-center justify-center transition-colors"
                >
                  <X className="w-2.5 h-2.5" />
                </button>
              </span>
            ))}
          </div>

          {suggestedTags.length > 0 && (
            <div className="mb-3">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-faint)] mb-1.5">
                Quick add
              </div>
              <div className="flex flex-wrap gap-1.5">
                {suggestedTags.map((tag) => {
                  const style = getContextualTagStyle(tag, {
                    title: note.title,
                    plainText: note.plainText,
                    tags: note.tags,
                  });
                  return (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => {
                        const existing = note.tags || [];
                        if (!existing.map(normalizeTag).includes(tag)) {
                          onUpdateTags?.([...existing, tag]);
                        }
                      }}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium border border-dashed border-[var(--border-strong)] bg-[var(--bg-app)] text-[var(--text-muted)] hover:text-[var(--text-main)] hover:border-[var(--accent-main)] transition-colors active:scale-95"
                    >
                      <span
                        style={{ backgroundColor: isDarkTheme ? style.darkStripe : style.stripe }}
                        className="w-1.5 h-1.5 rounded-full shrink-0"
                      />
                      <span>+{tag}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Add Tag Form */}
          <form onSubmit={handleAddTag} className="flex gap-1.5">
            <input
              type="text"
              placeholder="Add a tag..."
              value={newTagInput}
              onChange={(e) => setNewTagInput(e.target.value)}
              className="flex-1 text-xs px-2.5 py-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-app)] text-[var(--text-main)] focus:outline-none focus:border-[var(--accent-main)]"
            />
            <button
              type="submit"
              className="px-2.5 py-1.5 rounded-lg bg-[var(--border-subtle)] hover:bg-[var(--border-strong)] text-xs font-medium text-[var(--text-main)] transition-colors flex items-center gap-1"
            >
              <Plus className="w-3 h-3" />
              <span>Add</span>
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
