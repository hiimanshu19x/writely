'use client';

import React, { useState, useEffect, useRef } from 'react';
import { NodeViewWrapper, type NodeViewProps } from '@tiptap/react';
import {
  Play,
  Pause,
  Download,
  Trash2,
  Mic,
  Music,
  Film,
  Image as ImageIcon,
  FileText,
  FileArchive,
  FileCode,
  File as FileIcon,
  Maximize2,
  X,
  ExternalLink,
  AlertCircle,
} from 'lucide-react';
import { MediaAttachment, MediaCategory } from '@/types/note';
import {
  getMediaAttachment,
  deleteMediaAttachment,
  createObjectUrlFromData,
  downloadMediaAttachment,
  formatFileSize,
  formatDuration,
  getFileExtension,
} from '@/lib/media-utils';

export default function MediaNodeView({ node, deleteNode, selected }: NodeViewProps) {
  const mediaId = node.attrs.mediaId as string;
  const attrName = (node.attrs.name as string) || 'Attachment';
  const attrMime = (node.attrs.mimeType as string) || 'application/octet-stream';
  const attrSize = (node.attrs.size as number) || 0;
  const attrCategory = (node.attrs.category as MediaCategory) || 'file';
  const attrDuration = node.attrs.duration as number | null | undefined;

  const [attachment, setAttachment] = useState<MediaAttachment | null>(null);
  const [objectUrl, setObjectUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [missing, setMissing] = useState(false);
  const [previewFailed, setPreviewFailed] = useState(false);
  const [lightboxOpen, setLightboxOpen] = useState(false);

  // Audio player state
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [audioDuration, setAudioDuration] = useState<number>(attrDuration || 0);
  const [playbackRate, setPlaybackRate] = useState<1 | 1.5 | 2>(1);

  useEffect(() => {
    let active = true;
    let createdUrl: string | null = null;

    async function load() {
      setLoading(true);
      setMissing(false);
      setPreviewFailed(false);
      try {
        const record = await getMediaAttachment(mediaId);
        if (!active) return;
        if (!record) {
          setMissing(true);
          setLoading(false);
          return;
        }
        createdUrl = createObjectUrlFromData(record.data, record.mimeType);
        setAttachment(record);
        setObjectUrl(createdUrl);
        if (record.duration && Number.isFinite(record.duration)) {
          setAudioDuration(record.duration);
        }
      } catch (err) {
        console.error('Failed to load local media:', err);
        if (active) setMissing(true);
      } finally {
        if (active) setLoading(false);
      }
    }

    if (mediaId) {
      load();
    } else {
      setMissing(true);
      setLoading(false);
    }

    return () => {
      active = false;
      if (createdUrl) {
        URL.revokeObjectURL(createdUrl);
      }
    };
  }, [mediaId]);

  const name = attachment?.name || attrName;
  const mimeType = attachment?.mimeType || attrMime;
  const size = attachment?.size || attrSize;
  const category = attachment?.category || attrCategory;
  const ext = getFileExtension(name, mimeType);
  const isVoiceNote = category === 'audio' && name.toLowerCase().startsWith('voice note');

  const handleRemove = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (audioRef.current) {
      audioRef.current.pause();
    }
    if (mediaId) {
      await deleteMediaAttachment(mediaId, attachment?.noteId);
    }
    deleteNode();
  };

  const handleDownload = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (attachment) {
      downloadMediaAttachment(attachment);
    }
  };

  const handleOpenInTab = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (objectUrl) {
      window.open(objectUrl, '_blank', 'noopener,noreferrer');
    }
  };

  const toggleAudioPlay = (e: React.MouseEvent) => {
    e.stopPropagation();
    const audio = audioRef.current;
    if (!audio) return;
    if (isPlaying) {
      audio.pause();
      setIsPlaying(false);
    } else {
      audio.playbackRate = playbackRate;
      audio.play().then(() => setIsPlaying(true)).catch(() => setPreviewFailed(true));
    }
  };

  const cyclePlaybackRate = (e: React.MouseEvent) => {
    e.stopPropagation();
    const nextRate: 1 | 1.5 | 2 = playbackRate === 1 ? 1.5 : playbackRate === 1.5 ? 2 : 1;
    setPlaybackRate(nextRate);
    if (audioRef.current) {
      audioRef.current.playbackRate = nextRate;
    }
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = parseFloat(e.target.value);
    setCurrentTime(val);
    if (audioRef.current) {
      audioRef.current.currentTime = val;
    }
  };

  const canBrowserPreviewFile =
    mimeType === 'application/pdf' ||
    mimeType.startsWith('text/') ||
    ext === 'PDF' ||
    ext === 'TXT' ||
    ext === 'MD' ||
    ext === 'JSON' ||
    ext === 'CSV';

  const getFileBadgeStyle = () => {
    if (ext === 'PDF') return 'bg-red-500/12 text-red-600 dark:text-red-400 border-red-500/20';
    if (['ZIP', 'RAR', '7Z', 'TAR', 'GZ'].includes(ext)) {
      return 'bg-amber-500/12 text-amber-600 dark:text-amber-400 border-amber-500/20';
    }
    if (['DOC', 'DOCX', 'RTF', 'ODT', 'TXT', 'MD'].includes(ext)) {
      return 'bg-blue-500/12 text-blue-600 dark:text-blue-400 border-blue-500/20';
    }
    if (['JS', 'TS', 'JSON', 'HTML', 'CSS', 'PY', 'SQL', 'CSV'].includes(ext)) {
      return 'bg-emerald-500/12 text-emerald-600 dark:text-emerald-400 border-emerald-500/20';
    }
    return 'bg-[var(--accent-subtle)] text-[var(--accent-main)] border-[var(--accent-main)]/20';
  };

  const renderGenericIcon = () => {
    if (category === 'image') return <ImageIcon className="w-5 h-5" />;
    if (category === 'video') return <Film className="w-5 h-5" />;
    if (category === 'audio') return isVoiceNote ? <Mic className="w-5 h-5" /> : <Music className="w-5 h-5" />;
    if (['ZIP', 'RAR', '7Z', 'TAR', 'GZ'].includes(ext)) return <FileArchive className="w-5 h-5" />;
    if (['JS', 'TS', 'JSON', 'HTML', 'CSS', 'PY'].includes(ext)) return <FileCode className="w-5 h-5" />;
    if (['PDF', 'DOC', 'DOCX', 'TXT', 'MD', 'CSV'].includes(ext)) return <FileText className="w-5 h-5" />;
    return <FileIcon className="w-5 h-5" />;
  };

  return (
    <NodeViewWrapper
      className={`my-4 select-none transition-all ${
        selected ? 'ring-2 ring-[var(--accent-main)]/60 rounded-2xl' : ''
      }`}
      contentEditable={false}
    >
      {/* Loading skeleton */}
      {loading && (
        <div className="p-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] flex items-center gap-3 animate-pulse">
          <div className="w-10 h-10 rounded-xl bg-[var(--border-subtle)]" />
          <div className="flex-1 space-y-1.5">
            <div className="h-3 w-40 rounded bg-[var(--border-subtle)]" />
            <div className="h-2.5 w-24 rounded bg-[var(--border-subtle)]" />
          </div>
        </div>
      )}

      {/* Missing local media fallback */}
      {!loading && missing && (
        <div className="p-3.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] flex items-center justify-between gap-3 text-xs text-[var(--text-muted)]">
          <div className="flex items-center gap-2.5 min-w-0">
            <AlertCircle className="w-4 h-4 text-amber-500 shrink-0" />
            <span className="truncate">
              Local media &ldquo;{name}&rdquo; is unavailable on this device.
            </span>
          </div>
          <button
            type="button"
            onClick={handleRemove}
            className="p-1.5 rounded-lg text-[var(--danger-main)] hover:bg-[var(--danger-subtle)] transition-colors shrink-0"
            title="Remove attachment"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* IMAGE VIEW */}
      {!loading && !missing && objectUrl && category === 'image' && !previewFailed && (
        <div className="group relative rounded-2xl overflow-hidden border border-[var(--border-subtle)] bg-[var(--bg-card)] shadow-sm">
          <div
            onClick={() => setLightboxOpen(true)}
            className="relative cursor-zoom-in bg-black/[0.02] dark:bg-white/[0.02] flex items-center justify-center"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={objectUrl}
              alt={name}
              onError={() => setPreviewFailed(true)}
              className="max-h-[520px] w-auto max-w-full object-contain mx-auto"
            />
          </div>

          {/* Floating quick controls */}
          <div className="absolute top-2.5 right-2.5 flex items-center gap-1 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity bg-black/60 backdrop-blur-md text-white rounded-xl p-1 shadow-lg">
            <button
              type="button"
              onClick={() => setLightboxOpen(true)}
              title="Expand image"
              className="p-1.5 rounded-lg hover:bg-white/15 transition-colors"
            >
              <Maximize2 className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={handleDownload}
              title="Download image"
              className="p-1.5 rounded-lg hover:bg-white/15 transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={handleRemove}
              title="Remove image"
              className="p-1.5 rounded-lg hover:bg-red-500/80 transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Subtle footer strip */}
          <div className="px-3.5 py-2 border-t border-[var(--border-subtle)] flex items-center justify-between gap-2 text-[11px] text-[var(--text-muted)]">
            <div className="flex items-center gap-2 min-w-0">
              <ImageIcon className="w-3.5 h-3.5 text-[var(--accent-main)] shrink-0" />
              <span className="truncate font-medium text-[var(--text-main)]">{name}</span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <span className="font-mono uppercase text-[10px] px-1.5 py-0.5 rounded bg-[var(--bg-app)] border border-[var(--border-subtle)]">
                {ext}
              </span>
              <span className="font-mono">{formatFileSize(size)}</span>
              <button
                type="button"
                onClick={handleDownload}
                className="md:hidden p-1 text-[var(--text-muted)]"
                aria-label="Download image"
              >
                <Download className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={handleRemove}
                className="md:hidden p-1 text-[var(--danger-main)]"
                aria-label="Remove image"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* VIDEO VIEW */}
      {!loading && !missing && objectUrl && category === 'video' && !previewFailed && (
        <div className="group rounded-2xl overflow-hidden border border-[var(--border-subtle)] bg-[var(--bg-card)] shadow-sm">
          <div className="bg-black flex items-center justify-center">
            <video
              src={objectUrl}
              controls
              playsInline
              preload="metadata"
              onError={() => setPreviewFailed(true)}
              className="w-full max-h-[460px] outline-none"
            />
          </div>
          <div className="px-3.5 py-2.5 border-t border-[var(--border-subtle)] flex items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 min-w-0">
              <Film className="w-4 h-4 text-[var(--accent-main)] shrink-0" />
              <span className="truncate font-medium text-[var(--text-main)]">{name}</span>
            </div>
            <div className="flex items-center gap-1.5 shrink-0 text-[11px] text-[var(--text-muted)]">
              <span className="font-mono uppercase text-[10px] px-1.5 py-0.5 rounded bg-[var(--bg-app)] border border-[var(--border-subtle)]">
                {ext}
              </span>
              <span className="font-mono mr-1">{formatFileSize(size)}</span>
              <button
                type="button"
                onClick={handleDownload}
                title="Download video"
                className="p-1.5 rounded-lg hover:bg-[var(--bg-card-hover)] text-[var(--text-muted)] hover:text-[var(--text-main)] transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={handleRemove}
                title="Remove video"
                className="p-1.5 rounded-lg hover:bg-[var(--danger-subtle)] text-[var(--text-muted)] hover:text-[var(--danger-main)] transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* VOICE NOTE & AUDIO VIEW */}
      {!loading && !missing && objectUrl && category === 'audio' && !previewFailed && (
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-3.5 shadow-sm transition-colors">
          <audio
            ref={audioRef}
            src={objectUrl}
            preload="metadata"
            onLoadedMetadata={(e) => {
              const dur = e.currentTarget.duration;
              if (Number.isFinite(dur) && dur > 0) {
                setAudioDuration(dur);
              }
            }}
            onTimeUpdate={(e) => {
              setCurrentTime(e.currentTarget.currentTime);
            }}
            onEnded={() => {
              setIsPlaying(false);
              setCurrentTime(0);
            }}
            onError={() => setPreviewFailed(true)}
            className="hidden"
          />

          <div className="flex items-center gap-3">
            {/* Play/Pause Button */}
            <button
              type="button"
              onClick={toggleAudioPlay}
              aria-label={isPlaying ? 'Pause audio' : 'Play audio'}
              className="w-10 h-10 rounded-full bg-[var(--accent-main)] text-[var(--accent-contrast)] flex items-center justify-center shrink-0 hover:opacity-90 active:scale-95 transition-all shadow-xs"
            >
              {isPlaying ? (
                <Pause className="w-4 h-4 fill-current" />
              ) : (
                <Play className="w-4 h-4 fill-current ml-0.5" />
              )}
            </button>

            {/* Info + Scrubber */}
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <div className="flex items-center gap-1.5 min-w-0">
                  {isVoiceNote ? (
                    <Mic className="w-3.5 h-3.5 text-[var(--accent-main)] shrink-0" />
                  ) : (
                    <Music className="w-3.5 h-3.5 text-[var(--accent-main)] shrink-0" />
                  )}
                  <span className="text-xs font-semibold text-[var(--text-main)] truncate">
                    {name}
                  </span>
                </div>
                <span className="text-[10px] font-mono text-[var(--text-muted)] shrink-0">
                  {formatDuration(currentTime)} / {formatDuration(audioDuration)}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="range"
                  min={0}
                  max={audioDuration > 0 ? audioDuration : 1}
                  step={0.1}
                  value={Math.min(currentTime, audioDuration > 0 ? audioDuration : 1)}
                  onChange={handleSeek}
                  className="flex-1 h-1.5 rounded-full appearance-none bg-[var(--border-strong)] accent-[var(--accent-main)] cursor-pointer"
                />
                <button
                  type="button"
                  onClick={cyclePlaybackRate}
                  title="Playback speed"
                  className="px-1.5 py-0.5 rounded-md bg-[var(--bg-app)] border border-[var(--border-subtle)] text-[10px] font-mono font-semibold text-[var(--text-muted)] hover:text-[var(--text-main)] transition-colors shrink-0"
                >
                  {playbackRate}×
                </button>
              </div>
            </div>

            {/* Utility buttons */}
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={handleDownload}
                title="Download audio"
                className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-main)] hover:bg-[var(--bg-card-hover)] transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={handleRemove}
                title="Remove audio"
                className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--danger-main)] hover:bg-[var(--danger-subtle)] transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* GENERIC FILE / FALLBACK FOR ANY UNPLAYABLE FORMAT */}
      {!loading &&
        !missing &&
        objectUrl &&
        (category === 'file' || previewFailed) && (
          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] hover:bg-[var(--bg-card-hover)] p-3.5 shadow-sm transition-colors flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div
                className={`w-10 h-10 rounded-xl border flex flex-col items-center justify-center shrink-0 ${getFileBadgeStyle()}`}
              >
                {renderGenericIcon()}
              </div>
              <div className="min-w-0">
                <div className="text-xs font-semibold text-[var(--text-main)] truncate">
                  {name}
                </div>
                <div className="flex items-center gap-2 text-[11px] text-[var(--text-muted)] mt-0.5">
                  <span className="font-mono uppercase text-[10px] px-1.5 py-0.5 rounded bg-[var(--bg-app)] border border-[var(--border-subtle)]">
                    {ext}
                  </span>
                  <span className="font-mono">{formatFileSize(size)}</span>
                  {previewFailed && (
                    <span className="text-[10px] text-amber-600 dark:text-amber-400">
                      &bull; Stored locally (download to open)
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              {canBrowserPreviewFile && (
                <button
                  type="button"
                  onClick={handleOpenInTab}
                  title="Preview in new tab"
                  className="px-2.5 py-1.5 rounded-lg bg-[var(--bg-app)] border border-[var(--border-subtle)] text-[11px] font-medium text-[var(--text-main)] hover:border-[var(--accent-main)] flex items-center gap-1 transition-colors"
                >
                  <ExternalLink className="w-3 h-3" />
                  <span className="hidden sm:inline">Open</span>
                </button>
              )}
              <button
                type="button"
                onClick={handleDownload}
                title="Download file"
                className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-main)] hover:bg-[var(--bg-app)] transition-colors"
              >
                <Download className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={handleRemove}
                title="Remove attachment"
                className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--danger-main)] hover:bg-[var(--danger-subtle)] transition-colors"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

      {/* Image Lightbox Modal */}
      {lightboxOpen && objectUrl && category === 'image' && (
        <div
          className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex flex-col items-center justify-center p-4 animate-in fade-in duration-150"
          onClick={() => setLightboxOpen(false)}
        >
          <div className="w-full max-w-5xl flex items-center justify-between text-white/90 text-xs mb-3">
            <span className="truncate font-medium">
              {name} ({formatFileSize(size)})
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleDownload}
                className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 flex items-center gap-1.5 transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download</span>
              </button>
              <button
                type="button"
                onClick={() => setLightboxOpen(false)}
                className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={objectUrl}
            alt={name}
            onClick={(e) => e.stopPropagation()}
            className="max-h-[84vh] max-w-full object-contain rounded-xl shadow-2xl"
          />
        </div>
      )}
    </NodeViewWrapper>
  );
}
