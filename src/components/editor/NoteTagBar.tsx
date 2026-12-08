'use client';

import React, { useMemo, useRef, useState } from 'react';
import { Plus, X, Hash } from 'lucide-react';
import { ThemeId } from '@/types/note';
import { getContextualTagStyle, getNoteTagStyles, normalizeTag } from '@/lib/tag-colors';

interface NoteTagBarProps {
  tags: string[];
  noteTitle?: string;
  notePlainText?: string;
  allTags?: string[];
  currentTheme?: ThemeId;
  disabled?: boolean;
  onUpdateTags: (tags: string[]) => void;
}

export default function NoteTagBar({
  tags,
  noteTitle,
  notePlainText,
  allTags = [],
  currentTheme = 'paper',
  disabled = false,
  onUpdateTags,
}: NoteTagBarProps) {
  const [isAdding, setIsAdding] = useState(false);
  const [inputVal, setInputVal] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  const isDarkTheme = ['dark', 'oled', 'midnight', 'nordic'].includes(currentTheme);

  const styledTags = useMemo(
    () =>
      getNoteTagStyles(tags, {
        title: noteTitle,
        plainText: notePlainText,
        tags,
      }),
    [tags, noteTitle, notePlainText]
  );

  const suggestions = useMemo(() => {
    const existingSet = new Set(tags.map(normalizeTag));
    const q = normalizeTag(inputVal);
    return allTags
      .map(normalizeTag)
      .filter((t) => t && !existingSet.has(t) && (!q || t.includes(q)))
      .slice(0, 5);
  }, [allTags, tags, inputVal]);

  const commitTag = (raw: string) => {
    const clean = normalizeTag(raw).replace(/\s+/g, '-');
    if (!clean) {
      setInputVal('');
      setIsAdding(false);
      return;
    }
    const existingSet = new Set(tags.map(normalizeTag));
    if (!existingSet.has(clean)) {
      onUpdateTags([...tags.map(normalizeTag).filter(Boolean), clean]);
    }
    setInputVal('');
  };

  const removeTag = (target: string) => {
    const cleanTarget = normalizeTag(target);
    onUpdateTags(tags.map(normalizeTag).filter((t) => t && t !== cleanTarget));
  };

  if (disabled && styledTags.length === 0) return null;

  return (
    <div className="no-print flex flex-wrap items-center gap-1.5 mb-4 md:mb-5 -mt-1">
      {styledTags.map(({ tag, style }) => {
        const bg = isDarkTheme ? style.darkBg : style.bg;
        const text = isDarkTheme ? style.darkText : style.text;
        const border = isDarkTheme ? style.darkBorder : style.border;
        const dot = isDarkTheme ? style.darkStripe : style.stripe;

        return (
          <span
            key={tag}
            style={{ backgroundColor: bg, color: text, borderColor: border }}
            className="group inline-flex items-center gap-1.5 h-6.5 pl-2.5 pr-1.5 rounded-full border text-[11px] font-semibold tracking-tight transition-all duration-150"
          >
            <span
              style={{ backgroundColor: dot }}
              className="w-1.5 h-1.5 rounded-full shrink-0"
            />
            <span>#{tag}</span>
            {!disabled && (
              <button
                type="button"
                onClick={() => removeTag(tag)}
                aria-label={`Remove tag #${tag}`}
                className="w-4 h-4 rounded-full flex items-center justify-center opacity-55 hover:opacity-100 hover:bg-black/10 dark:hover:bg-white/15 transition-all active:scale-90"
              >
                <X className="w-2.5 h-2.5 stroke-[2.5]" />
              </button>
            )}
          </span>
        );
      })}

      {!disabled && (
        <>
          {isAdding ? (
            <div className="relative flex flex-wrap items-center gap-1.5">
              <div className="inline-flex items-center h-6.5 pl-2 pr-1.5 rounded-full border border-[var(--accent-main)]/60 bg-[var(--bg-card)] shadow-2xs gap-1">
                <Hash className="w-3 h-3 text-[var(--accent-main)] shrink-0" />
                <input
                  ref={inputRef}
                  type="text"
                  autoFocus
                  value={inputVal}
                  onChange={(e) => {
                    const val = e.target.value;
                    if (val.endsWith(',')) {
                      commitTag(val.slice(0, -1));
                      return;
                    }
                    setInputVal(val);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      commitTag(inputVal);
                      setIsAdding(false);
                    } else if (e.key === 'Escape') {
                      setInputVal('');
                      setIsAdding(false);
                    } else if (e.key === 'Backspace' && !inputVal && styledTags.length > 0) {
                      removeTag(styledTags[styledTags.length - 1].tag);
                    }
                  }}
                  onBlur={() => {
                    // Slight delay lets suggestion pill clicks register cleanly
                    setTimeout(() => {
                      if (inputVal.trim()) commitTag(inputVal);
                      setIsAdding(false);
                    }, 120);
                  }}
                  placeholder="tag name..."
                  className="w-24 bg-transparent text-[11px] font-medium text-[var(--text-main)] placeholder:text-[var(--text-faint)] outline-none"
                />
              </div>

              {suggestions.map((suggestion) => {
                const style = getContextualTagStyle(suggestion, {
                  title: noteTitle,
                  plainText: notePlainText,
                  tags,
                });
                return (
                  <button
                    key={suggestion}
                    type="button"
                    onMouseDown={(e) => {
                      e.preventDefault();
                      commitTag(suggestion);
                      inputRef.current?.focus();
                    }}
                    className="inline-flex items-center gap-1 h-6 px-2 rounded-full border border-dashed border-[var(--border-strong)] bg-[var(--bg-app)] text-[10.5px] font-medium text-[var(--text-muted)] hover:text-[var(--text-main)] hover:border-[var(--accent-main)] transition-colors"
                  >
                    <span
                      style={{
                        backgroundColor: isDarkTheme ? style.darkStripe : style.stripe,
                      }}
                      className="w-1.5 h-1.5 rounded-full shrink-0"
                    />
                    <span>+{suggestion}</span>
                  </button>
                );
              })}
            </div>
          ) : (
            <button
              type="button"
              onClick={() => {
                setIsAdding(true);
                setTimeout(() => inputRef.current?.focus(), 0);
              }}
              className="inline-flex items-center gap-1 h-6.5 px-2.5 rounded-full border border-dashed border-[var(--border-subtle)] hover:border-[var(--border-strong)] text-[11px] font-medium text-[var(--text-faint)] hover:text-[var(--text-muted)] hover:bg-[var(--bg-card)]/60 transition-all active:scale-95"
              title="Add tag to this note"
            >
              <Plus className="w-3 h-3" />
              <span>{styledTags.length === 0 ? 'Add tag' : 'Tag'}</span>
            </button>
          )}
        </>
      )}
    </div>
  );
}
