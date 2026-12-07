'use client';

import React, { useState } from 'react';
import {
  X,
  FileText,
  Code2,
  FileCode,
  Database,
  Download,
  FileDown,
  Loader2,
  AlertCircle,
} from 'lucide-react';
import { Note } from '@/types/note';
import { tiptapJsonToMarkdown } from '@/lib/markdown';
import { generateHtmlExport, tiptapJsonToHtml } from '@/lib/html-export';
import { exportNoteAsPdf } from '@/lib/pdf-export';
import { downloadFile, exportFullBackup } from '@/lib/backup';

interface ExportModalProps {
  note: Note | null;
  isOpen: boolean;
  onClose: () => void;
}

export default function ExportModal({ note, isOpen, onClose }: ExportModalProps) {
  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);

  if (!isOpen || !note) return null;

  const sanitizeFilename = (name: string) => {
    return (name || 'untitled')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
  };

  const filenameBase = sanitizeFilename(note.title);

  const handleExportPdf = async () => {
    if (isExportingPdf) return;
    setExportError(null);
    setIsExportingPdf(true);
    try {
      await exportNoteAsPdf(note, filenameBase || 'untitled-note');
      setIsExportingPdf(false);
      onClose();
    } catch (err: any) {
      setIsExportingPdf(false);
      setExportError(err?.message || 'Unable to prepare PDF on this browser.');
    }
  };

  const handleExportMarkdown = () => {
    const md = tiptapJsonToMarkdown(note.content);
    const content = `# ${note.title || 'Untitled'}\n\n${md}`;
    downloadFile(content, `${filenameBase}.md`, 'text/markdown;charset=utf-8');
    onClose();
  };

  const handleExportTxt = () => {
    const content = `${note.title || 'Untitled'}\n\n${note.plainText || ''}`;
    downloadFile(content, `${filenameBase}.txt`, 'text/plain;charset=utf-8');
    onClose();
  };

  const handleExportHtml = () => {
    const htmlBody = tiptapJsonToHtml(note.content);
    const fullHtml = generateHtmlExport(note, htmlBody);
    downloadFile(fullHtml, `${filenameBase}.html`, 'text/html;charset=utf-8');
    onClose();
  };

  const handleExportJson = () => {
    const jsonStr = JSON.stringify(note, null, 2);
    downloadFile(jsonStr, `${filenameBase}.json`, 'application/json;charset=utf-8');
    onClose();
  };

  const handleExportBackup = async () => {
    await exportFullBackup();
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      onClick={onClose}
      className="no-print fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45 backdrop-blur-xs animate-in fade-in duration-150"
    >
      <div
        className="w-full max-w-sm rounded-3xl bg-[var(--bg-dialog)] border border-[var(--border-strong)] shadow-2xl p-5 text-[var(--text-main)] transition-all animate-ios-pinch-pop"
        style={{ transformOrigin: 'center center' }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between pb-3 border-b border-[var(--border-subtle)] mb-4">
          <div>
            <h3 className="text-base font-semibold">Export note</h3>
            <p className="text-xs text-[var(--text-muted)] truncate max-w-[240px]">
              {note.title || 'Untitled Note'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-main)] hover:bg-[var(--bg-card-hover)] transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {exportError && (
          <div className="mb-3 p-2.5 rounded-xl bg-red-500/10 border border-red-500/20 text-xs text-red-600 dark:text-red-400 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{exportError}</span>
          </div>
        )}

        {/* Export Format Options */}
        <div className="flex flex-col gap-2">
          {/* PDF Document */}
          <button
            type="button"
            disabled={isExportingPdf}
            onClick={handleExportPdf}
            className="flex items-center justify-between p-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] hover:bg-[var(--bg-card-hover)] transition-all text-left group active:scale-[0.99] disabled:opacity-60"
          >
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-rose-500/10 text-rose-600 dark:text-rose-400 flex items-center justify-center">
                {isExportingPdf ? (
                  <Loader2 className="w-5 h-5 animate-spin" />
                ) : (
                  <FileDown className="w-5 h-5" />
                )}
              </div>
              <div>
                <div className="text-xs font-semibold">PDF Document</div>
                <div className="text-[11px] text-[var(--text-muted)]">
                  {isExportingPdf ? 'Preparing PDF...' : '.pdf printable & formatted document'}
                </div>
              </div>
            </div>
            <Download className="w-4 h-4 text-[var(--text-faint)] group-hover:text-[var(--text-main)] transition-colors" />
          </button>

          {/* Markdown */}
          <button
            type="button"
            onClick={handleExportMarkdown}
            className="flex items-center justify-between p-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] hover:bg-[var(--bg-card-hover)] transition-all text-left group active:scale-[0.99]"
          >
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center">
                <FileText className="w-5 h-5" />
              </div>
              <div>
                <div className="text-xs font-semibold">Markdown</div>
                <div className="text-[11px] text-[var(--text-muted)]">.md file format</div>
              </div>
            </div>
            <Download className="w-4 h-4 text-[var(--text-faint)] group-hover:text-[var(--text-main)] transition-colors" />
          </button>

          {/* Plain Text */}
          <button
            type="button"
            onClick={handleExportTxt}
            className="flex items-center justify-between p-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] hover:bg-[var(--bg-card-hover)] transition-all text-left group active:scale-[0.99]"
          >
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                <FileText className="w-5 h-5" />
              </div>
              <div>
                <div className="text-xs font-semibold">Plain text</div>
                <div className="text-[11px] text-[var(--text-muted)]">.txt file format</div>
              </div>
            </div>
            <Download className="w-4 h-4 text-[var(--text-faint)] group-hover:text-[var(--text-main)] transition-colors" />
          </button>

          {/* HTML */}
          <button
            type="button"
            onClick={handleExportHtml}
            className="flex items-center justify-between p-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] hover:bg-[var(--bg-card-hover)] transition-all text-left group active:scale-[0.99]"
          >
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center">
                <Code2 className="w-5 h-5" />
              </div>
              <div>
                <div className="text-xs font-semibold">HTML</div>
                <div className="text-[11px] text-[var(--text-muted)]">.html formatted webpage</div>
              </div>
            </div>
            <Download className="w-4 h-4 text-[var(--text-faint)] group-hover:text-[var(--text-main)] transition-colors" />
          </button>

          {/* JSON */}
          <button
            type="button"
            onClick={handleExportJson}
            className="flex items-center justify-between p-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] hover:bg-[var(--bg-card-hover)] transition-all text-left group active:scale-[0.99]"
          >
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-purple-500/10 text-purple-600 dark:text-purple-400 flex items-center justify-center">
                <FileCode className="w-5 h-5" />
              </div>
              <div>
                <div className="text-xs font-semibold">JSON</div>
                <div className="text-[11px] text-[var(--text-muted)]">Raw note structure</div>
              </div>
            </div>
            <Download className="w-4 h-4 text-[var(--text-faint)] group-hover:text-[var(--text-main)] transition-colors" />
          </button>
        </div>

        {/* Full Workspace Backup divider */}
        <div className="mt-4 pt-3 border-t border-[var(--border-subtle)] flex items-center justify-between">
          <span className="text-[11px] text-[var(--text-muted)]">Looking for all notes?</span>
          <button
            type="button"
            onClick={handleExportBackup}
            className="text-xs font-medium text-[var(--accent-main)] hover:underline flex items-center gap-1"
          >
            <Database className="w-3 h-3" />
            <span>Export Full Backup</span>
          </button>
        </div>
      </div>
    </div>
  );
}
