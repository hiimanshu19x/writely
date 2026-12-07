'use client';

import React, { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import {
  Heading1,
  Heading2,
  Heading3,
  CheckSquare,
  List,
  ListOrdered,
  Quote,
  Code,
  Minus,
  Calendar,
  Clock,
  Mic,
  Image as ImageIcon,
  Video,
  Paperclip,
} from 'lucide-react';
import { SlashCommandItem, SlashCommandId } from '@/lib/slash-commands';

interface SlashCommandMenuProps {
  items: SlashCommandItem[];
  selectedIndex: number;
  coords: { left: number; top: number; bottom: number } | null;
  onSelect: (item: SlashCommandItem) => void;
  onHoverIndex: (idx: number) => void;
  onClose: () => void;
}

const ICONS: Record<SlashCommandId, React.ComponentType<{ className?: string }>> = {
  heading1: Heading1,
  heading2: Heading2,
  heading3: Heading3,
  taskList: CheckSquare,
  bulletList: List,
  orderedList: ListOrdered,
  blockquote: Quote,
  codeBlock: Code,
  divider: Minus,
  date: Calendar,
  time: Clock,
  voice: Mic,
  image: ImageIcon,
  video: Video,
  file: Paperclip,
};

const ICON_COLORS: Partial<Record<SlashCommandId, string>> = {
  voice: 'text-rose-500 bg-rose-500/12',
  image: 'text-sky-500 bg-sky-500/12',
  video: 'text-purple-500 bg-purple-500/12',
  file: 'text-amber-500 bg-amber-500/12',
};

export default function SlashCommandMenu({
  items,
  selectedIndex,
  coords,
  onSelect,
  onHoverIndex,
  onClose,
}: SlashCommandMenuProps) {
  const activeItemRef = useRef<HTMLButtonElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    activeItemRef.current?.scrollIntoView({ block: 'nearest' });
  }, [selectedIndex]);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        onClose();
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [onClose]);

  if (!coords || items.length === 0 || typeof document === 'undefined') {
    return null;
  }

  const vw = typeof window !== 'undefined' ? window.innerWidth : 800;
  const vh = typeof window !== 'undefined' ? window.innerHeight : 700;
  const vvHeight = typeof window !== 'undefined' && window.visualViewport ? window.visualViewport.height : vh;
  const isMobileViewport = vw < 640;

  const menuWidth = isMobileViewport ? Math.min(320, vw - 24) : 280;
  const estimatedHeight = Math.min(320, items.length * 46 + 32);

  let top = coords.bottom + 6;
  if (top + estimatedHeight > vvHeight - 72) {
    top = Math.max(12, coords.top - estimatedHeight - 6);
  }
  const left = isMobileViewport
    ? Math.max(12, Math.round((vw - menuWidth) / 2))
    : Math.max(12, Math.min(coords.left, vw - menuWidth - 16));

  return createPortal(
    <div
      ref={menuRef}
      role="listbox"
      aria-label="Quick insert slash commands"
      style={{
        top: `${top}px`,
        left: `${left}px`,
        width: `${menuWidth}px`,
      }}
      onMouseDown={(e) => {
        // Keep editor focus & mobile soft keyboard stable while tapping menu items
        e.preventDefault();
      }}
      className="no-print fixed z-50 rounded-2xl bg-[var(--bg-dialog)] border border-[var(--border-strong)] shadow-2xl backdrop-blur-xl p-1.5 text-[var(--text-main)] max-h-[300px] overflow-y-auto animate-in fade-in zoom-in-95 duration-100 ring-1 ring-black/5"
    >
      <div className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-[var(--text-faint)]">
        Quick Insert
      </div>
      <div className="flex flex-col gap-0.5">
        {items.map((item, idx) => {
          const Icon = ICONS[item.id];
          const isSelected = idx === selectedIndex;
          const colorCls =
            ICON_COLORS[item.id] ||
            (isSelected
              ? 'text-[var(--accent-main)] bg-[var(--accent-subtle)]'
              : 'text-[var(--text-muted)] bg-[var(--bg-card)]');

          return (
            <button
              key={item.id}
              ref={isSelected ? activeItemRef : null}
              type="button"
              role="option"
              aria-selected={isSelected}
              onMouseEnter={() => onHoverIndex(idx)}
              onClick={() => onSelect(item)}
              className={`w-full flex items-center justify-between gap-2.5 px-2.5 py-2 rounded-xl text-left transition-colors ${
                isSelected
                  ? 'bg-[var(--bg-card-active)] text-[var(--text-main)]'
                  : 'hover:bg-[var(--bg-card-hover)] text-[var(--text-main)]'
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <span
                  className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 border border-[var(--border-subtle)]/70 ${colorCls}`}
                >
                  <Icon className="w-3.5 h-3.5" />
                </span>
                <div className="min-w-0">
                  <div className="text-xs font-semibold truncate leading-tight">
                    {item.title}
                  </div>
                  <div className="text-[10px] text-[var(--text-muted)] truncate leading-tight mt-0.5">
                    {item.subtitle}
                  </div>
                </div>
              </div>

              {item.shortcut && (
                <kbd className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-[var(--bg-app)] border border-[var(--border-subtle)] text-[var(--text-faint)] shrink-0">
                  {item.shortcut}
                </kbd>
              )}
            </button>
          );
        })}
      </div>
    </div>,
    document.body
  );
}
