'use client';

import React, { useMemo } from 'react';
import { Star, Pin } from 'lucide-react';
import { Note, ThemeId } from '@/types/note';
import { getNoteTagStyles } from '@/lib/tag-colors';

interface NoteListItemProps {
  note: Note;
  isActive: boolean;
  onSelect: () => void;
  onToggleFavorite: (e: React.MouseEvent) => void;
  onTogglePin?: (e: React.MouseEvent) => void;
  currentTheme?: ThemeId;
}

export default function NoteListItem({
  note,
  isActive,
  onSelect,
  onToggleFavorite,
  onTogglePin,
  currentTheme = 'paper',
}: NoteListItemProps) {
  const isDarkTheme = ['dark', 'oled', 'midnight', 'nordic'].includes(currentTheme);

  const styledTags = useMemo(
    () =>
      getNoteTagStyles(note.tags, {
        title: note.title,
        plainText: note.plainText,
        tags: note.tags,
      }),
    [note.tags, note.title, note.plainText]
  );
  // Format timestamp
  const formatDate = (timestamp: number) => {
    const date = new Date(timestamp);
    const now = new Date();
    const isToday =
      date.getDate() === now.getDate() &&
      date.getMonth() === now.getMonth() &&
      date.getFullYear() === now.getFullYear();

    if (isToday) {
      return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    }

    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const isYesterday =
      date.getDate() === yesterday.getDate() &&
      date.getMonth() === yesterday.getMonth() &&
      date.getFullYear() === yesterday.getFullYear();

    if (isYesterday) {
      return 'Yesterday';
    }

    return date.toLocaleDateString([], { month: 'short', day: 'numeric' });
  };

  // Plain text snippet
  const snippet = note.plainText
    ? note.plainText.replace(/\n+/g, ' ').slice(0, 75)
    : 'No additional text';

  return (
    <div
      onClick={onSelect}
      className={`group relative flex flex-col gap-1.5 px-3.5 py-3 rounded-xl cursor-pointer transition-all duration-150 select-none border ${
        isActive
          ? 'bg-[var(--bg-card-active)] text-[var(--text-main)] shadow-xs border-[var(--border-strong)]/70 pl-4'
          : 'border-transparent hover:border-[var(--border-subtle)]/70 hover:bg-[var(--bg-card-hover)] text-[var(--text-muted)] hover:text-[var(--text-main)] hover:-translate-y-[0.5px]'
      }`}
    >
      {/* Active left indicator accent bar */}
      {isActive && (
        <div className="absolute left-1 top-2.5 bottom-2.5 w-1 bg-[var(--accent-main)] rounded-full shadow-xs" />
      )}

      {/* Title & Pin/Favorite */}
      <div className="flex items-center justify-between gap-2">
        <span
          className={`text-sm font-semibold truncate flex-1 tracking-tight ${
            isActive ? 'text-[var(--text-main)] font-bold' : 'text-[var(--text-main)]/90'
          }`}
        >
          {note.title.trim() || 'Untitled Note'}
        </span>

        <div className="flex items-center gap-0.5 shrink-0">
          {onTogglePin && !note.isDeleted && (
            <button
              type="button"
              onClick={onTogglePin}
              className={`p-1 rounded-md transition-all active:scale-90 ${
                note.pinned
                  ? 'opacity-100 text-[var(--accent-main)]'
                  : 'opacity-0 group-hover:opacity-60 hover:opacity-100 text-[var(--text-muted)] hover:bg-[var(--bg-card)]'
              }`}
              title={note.pinned ? 'Unpin note' : 'Pin note to top'}
              aria-label={note.pinned ? 'Unpin note' : 'Pin note'}
            >
              <Pin
                className={`w-3.5 h-3.5 transition-transform ${
                  note.pinned ? 'fill-current -rotate-12' : ''
                }`}
              />
            </button>
          )}

          <button
            type="button"
            onClick={onToggleFavorite}
            className={`p-1 rounded-md transition-all ${
              note.favorite
                ? 'opacity-100 text-amber-500 animate-star-pop'
                : 'opacity-0 group-hover:opacity-60 hover:opacity-100 text-[var(--text-muted)] hover:bg-[var(--bg-card)]'
            }`}
            title={note.favorite ? 'Remove favorite' : 'Add favorite'}
          >
            <Star
              className={`w-3.5 h-3.5 ${note.favorite ? 'fill-amber-500' : ''}`}
            />
          </button>
        </div>
      </div>

      {/* Snippet */}
      <p className="text-xs line-clamp-2 text-[var(--text-muted)] font-normal leading-relaxed">
        {snippet}
      </p>

      {/* Date & Tags */}
      <div className="flex items-center justify-between text-[10px] text-[var(--text-faint)] pt-0.5">
        <span className="font-mono">{formatDate(note.updatedAt || note.createdAt)}</span>

        {styledTags.length > 0 && (
          <div className="flex items-center gap-1 min-w-0">
            {styledTags.slice(0, 2).map(({ tag, style }) => (
              <span
                key={tag}
                style={{
                  backgroundColor: isDarkTheme ? style.darkBg : style.bg,
                  color: isDarkTheme ? style.darkText : style.text,
                  borderColor: isDarkTheme ? style.darkBorder : style.border,
                }}
                className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full border font-semibold text-[10px] leading-none"
              >
                <span
                  style={{ backgroundColor: isDarkTheme ? style.darkStripe : style.stripe }}
                  className="w-1.5 h-1.5 rounded-full shrink-0"
                />
                <span className="truncate max-w-[112px]">#{tag}</span>
              </span>
            ))}
            {styledTags.length > 2 && (
              <span className="text-[9px] font-mono text-[var(--text-faint)] pl-0.5">
                +{styledTags.length - 2}
              </span>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
