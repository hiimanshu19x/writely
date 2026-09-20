'use client';

import React, { useState, useEffect, useRef } from 'react';
import { type Editor } from '@tiptap/react';
import {
  ExternalLink,
  Copy,
  Check,
  Edit2,
  Trash2,
  X,
  Globe,
} from 'lucide-react';
import { openExternalLink, normalizeUrl } from '@/lib/link-utils';

interface LinkBubbleCardProps {
  editor: Editor | null;
  link: {
    href: string;
    rect: DOMRect;
  } | null;
  onClose: () => void;
}

export default function LinkBubbleCard({
  editor,
  link,
  onClose,
}: LinkBubbleCardProps) {
  const [copied, setCopied] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editUrl, setEditUrl] = useState('');
  const cardRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (link?.href) {
      setEditUrl(link.href);
      setIsEditing(false);
    }
  }, [link?.href]);

  if (!link || !editor) return null;

  const finalUrl = normalizeUrl(link.href);

  // Calculate smart coordinates relative to viewport
  const isMobile = typeof window !== 'undefined' && window.innerWidth < 640;
  const topPos = link.rect.top - 54 > 12 ? link.rect.top - 54 : link.rect.bottom + 8;
  const leftPos = Math.max(
    12,
    Math.min(
      typeof window !== 'undefined' ? window.innerWidth - 320 : 300,
      link.rect.left
    )
  );

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(finalUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore
    }
  };

  const handleSaveEdit = () => {
    if (!editUrl.trim()) {
      editor.chain().focus().extendMarkRange('link').unsetLink().run();
      onClose();
      return;
    }
    const updated = normalizeUrl(editUrl);
    editor.chain().focus().extendMarkRange('link').setLink({ href: updated, target: '_blank' }).run();
    setIsEditing(false);
    onClose();
  };

  const handleUnlink = () => {
    editor.chain().focus().extendMarkRange('link').unsetLink().run();
    onClose();
  };

  return (
    <div
      ref={cardRef}
      role="dialog"
      aria-label="Hyperlink actions"
      style={
        isMobile
          ? {
              bottom: 'max(env(safe-area-inset-bottom), 4.5rem)',
              left: '50%',
              transform: 'translateX(-50%)',
            }
          : {
              top: `${topPos}px`,
              left: `${leftPos}px`,
            }
      }
      className="fixed z-50 flex items-center gap-1.5 p-1.5 px-2.5 rounded-2xl bg-[var(--bg-dialog)] border border-[var(--border-strong)] shadow-2xl backdrop-blur-xl text-[var(--text-main)] text-xs animate-in fade-in zoom-in-95 duration-150 max-w-[92vw] sm:max-w-md ring-1 ring-black/5 select-none"
    >
      {isEditing ? (
        /* Edit Mode */
        <div className="flex items-center gap-1.5 w-full min-w-[260px]">
          <input
            type="url"
            autoFocus
            value={editUrl}
            onChange={(e) => setEditUrl(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleSaveEdit();
              } else if (e.key === 'Escape') {
                setIsEditing(false);
              }
            }}
            placeholder="https://..."
            className="flex-1 text-xs px-2 py-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-app)] text-[var(--text-main)] outline-none focus:border-[var(--accent-main)]"
          />
          <button
            type="button"
            onClick={handleSaveEdit}
            className="px-2.5 py-1 bg-[var(--accent-main)] text-[var(--accent-contrast)] text-xs font-semibold rounded-lg hover:opacity-90 active:scale-95 transition-all"
          >
            Save
          </button>
          <button
            type="button"
            onClick={() => setIsEditing(false)}
            className="p-1 text-[var(--text-muted)] hover:bg-[var(--bg-card-hover)] rounded-lg"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      ) : (
        /* View / Action Mode */
        <>
          <div className="flex items-center gap-1.5 max-w-[150px] sm:max-w-[200px] pr-1 truncate">
            <Globe className="w-3.5 h-3.5 text-[var(--accent-main)] shrink-0" />
            <span className="truncate text-[var(--text-muted)] text-[11px] font-mono select-text">
              {finalUrl.replace(/^https?:\/\//, '')}
            </span>
          </div>

          <div className="w-[1px] h-3.5 bg-[var(--border-subtle)] shrink-0" />

          {/* Primary Action: Direct Link / Visit Site Button */}
          <a
            href={finalUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => {
              // Ensure navigation works on all touch and desktop browsers
              openExternalLink(finalUrl);
            }}
            title="Visit site in new tab"
            className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[var(--accent-main)] text-[var(--accent-contrast)] text-xs font-semibold hover:opacity-90 active:scale-95 transition-all shrink-0 cursor-pointer shadow-2xs"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span>Visit</span>
          </a>

          {/* Copy Link Button */}
          <button
            type="button"
            onClick={handleCopy}
            title={copied ? 'Copied!' : 'Copy link'}
            className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-main)] hover:bg-[var(--bg-card-hover)] transition-colors shrink-0"
          >
            {copied ? (
              <Check className="w-3.5 h-3.5 text-emerald-500" />
            ) : (
              <Copy className="w-3.5 h-3.5" />
            )}
          </button>

          {/* Edit Link Button */}
          <button
            type="button"
            onClick={() => setIsEditing(true)}
            title="Edit link"
            className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-main)] hover:bg-[var(--bg-card-hover)] transition-colors shrink-0"
          >
            <Edit2 className="w-3.5 h-3.5" />
          </button>

          {/* Unlink Button */}
          <button
            type="button"
            onClick={handleUnlink}
            title="Remove hyperlink"
            className="p-1.5 rounded-lg text-[var(--danger-main)] hover:bg-[var(--bg-card-hover)] transition-colors shrink-0"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>

          {/* Dismiss */}
          <button
            type="button"
            onClick={onClose}
            title="Close"
            className="p-1.5 rounded-lg text-[var(--text-faint)] hover:text-[var(--text-main)] hover:bg-[var(--bg-card-hover)] transition-colors shrink-0"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </>
      )}
    </div>
  );
}
