'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { type Editor } from '@tiptap/react';
import {
  Mic,
  Image as ImageIcon,
  Video,
  Paperclip,
  Square,
  Pause,
  Play,
  X,
  Download,
  Trash2,
  HardDrive,
  Music,
  FileText,
  Upload,
  AlertCircle,
  Loader2,
} from 'lucide-react';
import { MediaAttachment } from '@/types/note';
import {
  MEDIA_UPDATED_EVENT,
  saveMediaAttachment,
  getNoteMediaAttachments,
  deleteMediaAttachment,
  downloadMediaAttachment,
  formatFileSize,
  formatDuration,
  getFileExtension,
  pickSupportedAudioMimeType,
} from '@/lib/media-utils';
import { insertMediaAttachmentNode, removeMediaAttachmentNodes } from './MediaExtension';

interface MediaAttachWidgetProps {
  editor: Editor;
  noteId: string;
  onAttached?: () => void;
  variant?: 'sidebar' | 'popup';
}

export default function MediaAttachWidget({
  editor,
  noteId,
  onAttached,
  variant = 'sidebar',
}: MediaAttachWidgetProps) {
  const [attachments, setAttachments] = useState<MediaAttachment[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [statusError, setStatusError] = useState<string | null>(null);

  // Voice recording state
  const [isRecording, setIsRecording] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [audioLevels, setAudioLevels] = useState<number[]>([0.2, 0.35, 0.5, 0.3, 0.45, 0.25, 0.4]);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);
  const timerIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const levelRafRef = useRef<number | null>(null);
  const recordSecondsRef = useRef(0);
  const shouldSaveOnStopRef = useRef(false);

  // Hidden file inputs
  const imageInputRef = useRef<HTMLInputElement>(null);
  const videoInputRef = useRef<HTMLInputElement>(null);
  const audioFileInputRef = useRef<HTMLInputElement>(null);
  const anyFileInputRef = useRef<HTMLInputElement>(null);

  const loadAttachments = useCallback(async () => {
    if (!noteId) return;
    try {
      const items = await getNoteMediaAttachments(noteId);
      setAttachments(items);
    } catch (err) {
      console.error('Failed to load note media attachments:', err);
    }
  }, [noteId]);

  useEffect(() => {
    loadAttachments();
    const handler = (e: Event) => {
      const detail = (e as CustomEvent).detail;
      if (!detail?.noteId || detail.noteId === noteId) {
        loadAttachments();
      }
    };
    window.addEventListener(MEDIA_UPDATED_EVENT, handler);
    return () => window.removeEventListener(MEDIA_UPDATED_EVENT, handler);
  }, [noteId, loadAttachments]);

  const cleanupRecordingResources = useCallback(() => {
    if (timerIntervalRef.current) {
      clearInterval(timerIntervalRef.current);
      timerIntervalRef.current = null;
    }
    if (levelRafRef.current) {
      cancelAnimationFrame(levelRafRef.current);
      levelRafRef.current = null;
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((track) => track.stop());
      mediaStreamRef.current = null;
    }
    mediaRecorderRef.current = null;
  }, []);

  // Cleanup active recorder if component unmounts or user switches notes
  useEffect(() => {
    return () => {
      shouldSaveOnStopRef.current = false;
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        try {
          mediaRecorderRef.current.stop();
        } catch {
          // ignore
        }
      }
      cleanupRecordingResources();
    };
  }, [noteId, cleanupRecordingResources]);

  const handleFilesSelected = async (
    files: FileList | File[] | null,
    forcedCategory?: 'image' | 'video' | 'audio'
  ) => {
    if (!files || files.length === 0 || !noteId) return;
    setStatusError(null);
    setIsProcessing(true);

    try {
      const fileArray = Array.from(files);
      for (const file of fileArray) {
        const attachment = await saveMediaAttachment(noteId, file, {
          category: forcedCategory,
        });
        insertMediaAttachmentNode(editor, attachment);
      }
      await loadAttachments();
      onAttached?.();
    } catch (err: any) {
      console.error('Failed to attach media file:', err);
      setStatusError(err?.message || 'Could not attach file locally.');
    } finally {
      setIsProcessing(false);
    }
  };

  const startVoiceRecording = async () => {
    setStatusError(null);

    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices ||
      !navigator.mediaDevices.getUserMedia
    ) {
      setStatusError('Voice recording is not supported in this browser. You can still upload audio files below.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;

      const mimeType = pickSupportedAudioMimeType();
      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream);

      mediaRecorderRef.current = recorder;
      recordedChunksRef.current = [];
      recordSecondsRef.current = 0;
      setRecordSeconds(0);
      setIsPaused(false);
      shouldSaveOnStopRef.current = false;

      recorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          recordedChunksRef.current.push(event.data);
        }
      };

      recorder.onstop = async () => {
        const shouldSave = shouldSaveOnStopRef.current;
        const duration = recordSecondsRef.current;
        const finalMime = recorder.mimeType || mimeType || 'audio/webm';
        const chunks = [...recordedChunksRef.current];
        recordedChunksRef.current = [];

        cleanupRecordingResources();
        setIsRecording(false);
        setIsPaused(false);

        if (shouldSave && chunks.length > 0) {
          setIsProcessing(true);
          try {
            const blob = new Blob(chunks, { type: finalMime });
            const ext = finalMime.includes('mp4')
              ? 'm4a'
              : finalMime.includes('ogg')
              ? 'ogg'
              : finalMime.includes('aac')
              ? 'aac'
              : 'webm';
            const timeLabel = new Date().toLocaleTimeString([], {
              hour: '2-digit',
              minute: '2-digit',
            });
            const attachment = await saveMediaAttachment(noteId, blob, {
              name: `Voice Note (${timeLabel}).${ext}`,
              mimeType: finalMime,
              category: 'audio',
              duration,
            });
            insertMediaAttachmentNode(editor, attachment);
            await loadAttachments();
            onAttached?.();
          } catch (err: any) {
            setStatusError(err?.message || 'Failed to save voice note locally.');
          } finally {
            setIsProcessing(false);
          }
        }
      };

      recorder.start(250);
      setIsRecording(true);

      // Start elapsed timer
      timerIntervalRef.current = setInterval(() => {
        setRecordSeconds((prev) => {
          const next = prev + 1;
          recordSecondsRef.current = next;
          return next;
        });
      }, 1000);

      // Optional live audio level visualization
      try {
        const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
        if (AudioCtx) {
          const ctx = new AudioCtx();
          audioCtxRef.current = ctx;
          const source = ctx.createMediaStreamSource(stream);
          const analyser = ctx.createAnalyser();
          analyser.fftSize = 32;
          source.connect(analyser);
          const dataArray = new Uint8Array(analyser.frequencyBinCount);

          const updateLevels = () => {
            if (!mediaRecorderRef.current || mediaRecorderRef.current.state === 'inactive') return;
            if (mediaRecorderRef.current.state === 'recording') {
              analyser.getByteFrequencyData(dataArray);
              const bars = Array.from({ length: 7 }, (_, idx) => {
                const val = dataArray[idx * 2] || 0;
                return Math.max(0.18, Math.min(1, val / 180));
              });
              setAudioLevels(bars);
            }
            levelRafRef.current = requestAnimationFrame(updateLevels);
          };
          levelRafRef.current = requestAnimationFrame(updateLevels);
        }
      } catch {
        // Fallback smoothly if Web Audio API analyser is blocked
      }
    } catch (err: any) {
      cleanupRecordingResources();
      if (err?.name === 'NotAllowedError' || err?.name === 'PermissionDeniedError') {
        setStatusError('Microphone access was denied. Enable mic permission or upload an audio file.');
      } else if (err?.name === 'NotFoundError') {
        setStatusError('No microphone found on this device. You can upload an audio file instead.');
      } else {
        setStatusError(err?.message || 'Unable to start voice recording.');
      }
    }
  };

  const togglePauseRecording = () => {
    const recorder = mediaRecorderRef.current;
    if (!recorder) return;

    if (recorder.state === 'recording') {
      recorder.pause();
      setIsPaused(true);
      if (timerIntervalRef.current) {
        clearInterval(timerIntervalRef.current);
        timerIntervalRef.current = null;
      }
    } else if (recorder.state === 'paused') {
      recorder.resume();
      setIsPaused(false);
      timerIntervalRef.current = setInterval(() => {
        setRecordSeconds((prev) => {
          const next = prev + 1;
          recordSecondsRef.current = next;
          return next;
        });
      }, 1000);
    }
  };

  const stopAndSaveRecording = () => {
    const recorder = mediaRecorderRef.current;
    if (!recorder || recorder.state === 'inactive') return;
    shouldSaveOnStopRef.current = true;
    recorder.stop();
  };

  const cancelRecording = () => {
    const recorder = mediaRecorderRef.current;
    shouldSaveOnStopRef.current = false;
    if (recorder && recorder.state !== 'inactive') {
      recorder.stop();
    } else {
      cleanupRecordingResources();
      setIsRecording(false);
      setIsPaused(false);
    }
  };

  const handleDeleteAttachment = async (item: MediaAttachment) => {
    removeMediaAttachmentNodes(editor, item.id);
    await deleteMediaAttachment(item.id, noteId);
    await loadAttachments();
  };

  const totalMediaBytes = attachments.reduce((sum, item) => sum + (item.size || 0), 0);

  const renderCategoryIcon = (category: MediaAttachment['category'], name: string) => {
    if (category === 'image') return <ImageIcon className="w-3.5 h-3.5 text-[var(--accent-main)]" />;
    if (category === 'video') return <Video className="w-3.5 h-3.5 text-[var(--accent-main)]" />;
    if (category === 'audio') {
      return name.toLowerCase().startsWith('voice note') ? (
        <Mic className="w-3.5 h-3.5 text-[var(--accent-main)]" />
      ) : (
        <Music className="w-3.5 h-3.5 text-[var(--accent-main)]" />
      );
    }
    return <FileText className="w-3.5 h-3.5 text-[var(--accent-main)]" />;
  };

  return (
    <div className={`flex flex-col ${variant === 'popup' ? 'gap-3.5' : 'gap-2.5'}`}>
      {/* Header row with local-only badge (sidebar renders header; popup header is provided by dialog) */}
      {variant === 'sidebar' && (
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-faint)]">
            Attach Media
          </span>
          <span
            title="Media files stay strictly on your device in local IndexedDB"
            className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-[var(--bg-card)] border border-[var(--border-subtle)] text-[10px] font-medium text-[var(--text-muted)]"
          >
            <HardDrive className="w-2.5 h-2.5 text-[var(--accent-main)]" />
            <span>Local only</span>
          </span>
        </div>
      )}

      {/* Hidden File Inputs supporting all formats */}
      <input
        ref={imageInputRef}
        type="file"
        accept="image/*,.heic,.heif,.avif,.webp,.svg,.tiff,.tif,.raw,.bmp,.ico,.cr2,.nef"
        multiple
        onChange={(e) => {
          handleFilesSelected(e.target.files, 'image');
          e.target.value = '';
        }}
        className="hidden"
      />
      <input
        ref={videoInputRef}
        type="file"
        accept="video/*,.mkv,.avi,.mov,.wmv,.flv,.webm,.mp4,.m4v,.3gp,.ts,.mpeg,.mpg"
        multiple
        onChange={(e) => {
          handleFilesSelected(e.target.files, 'video');
          e.target.value = '';
        }}
        className="hidden"
      />
      <input
        ref={audioFileInputRef}
        type="file"
        accept="audio/*,.mp3,.wav,.m4a,.ogg,.aac,.flac,.opus,.webm,.weba,.wma,.aiff,.amr,.caf"
        multiple
        onChange={(e) => {
          handleFilesSelected(e.target.files, 'audio');
          e.target.value = '';
        }}
        className="hidden"
      />
      <input
        ref={anyFileInputRef}
        type="file"
        accept="*/*"
        multiple
        onChange={(e) => {
          handleFilesSelected(e.target.files);
          e.target.value = '';
        }}
        className="hidden"
      />

      {/* Error banner */}
      {statusError && (
        <div className="p-2.5 rounded-xl bg-red-500/10 border border-red-500/20 text-[11px] text-red-600 dark:text-red-400 flex items-start gap-2">
          <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
          <div className="flex-1 min-w-0">
            <p className="leading-snug">{statusError}</p>
            <button
              type="button"
              onClick={() => audioFileInputRef.current?.click()}
              className="mt-1 underline font-semibold hover:opacity-80"
            >
              Upload audio file instead
            </button>
          </div>
          <button
            type="button"
            onClick={() => setStatusError(null)}
            className="p-0.5 hover:opacity-75"
          >
            <X className="w-3 h-3" />
          </button>
        </div>
      )}

      {/* Active Voice Note Recorder Card */}
      {isRecording ? (
        <div className="p-3 rounded-xl border border-red-500/40 bg-red-500/5 flex flex-col gap-2.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span
                className={`w-2.5 h-2.5 rounded-full bg-red-500 ${
                  isPaused ? 'opacity-50' : 'animate-pulse'
                }`}
              />
              <span className="text-xs font-semibold text-[var(--text-main)]">
                {isPaused ? 'Paused' : 'Recording voice note...'}
              </span>
            </div>
            <span className="text-xs font-mono font-bold text-[var(--text-main)]">
              {formatDuration(recordSeconds)}
            </span>
          </div>

          {/* Live Audio Level Bars */}
          <div className="h-7 flex items-center justify-center gap-1 px-2 rounded-lg bg-[var(--bg-app)]/70 border border-[var(--border-subtle)]">
            {audioLevels.map((lvl, idx) => (
              <span
                key={idx}
                className="w-1 rounded-full bg-[var(--accent-main)] transition-all duration-75"
                style={{
                  height: `${Math.round((isPaused ? 0.2 : lvl) * 20)}px`,
                  opacity: isPaused ? 0.4 : 0.9,
                }}
              />
            ))}
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={togglePauseRecording}
              className="p-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] hover:bg-[var(--bg-card-hover)] text-[var(--text-main)] transition-colors"
              title={isPaused ? 'Resume recording' : 'Pause recording'}
            >
              {isPaused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
            </button>
            <button
              type="button"
              onClick={stopAndSaveRecording}
              className="flex-1 py-1.5 px-2.5 rounded-lg bg-[var(--accent-main)] text-[var(--accent-contrast)] text-xs font-semibold hover:opacity-90 flex items-center justify-center gap-1.5 transition-opacity"
            >
              <Square className="w-3 h-3 fill-current" />
              <span>Stop & Attach</span>
            </button>
            <button
              type="button"
              onClick={cancelRecording}
              className="p-2 rounded-lg border border-[var(--border-subtle)] text-[var(--text-muted)] hover:text-[var(--danger-main)] hover:bg-[var(--danger-subtle)] transition-colors"
              title="Discard recording"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      ) : (
        /* 2x2 Quick Media Attach Grid */
        <div className={`grid grid-cols-2 ${variant === 'popup' ? 'gap-2.5' : 'gap-1.5'}`}>
          <button
            type="button"
            disabled={isProcessing}
            onClick={startVoiceRecording}
            className={
              variant === 'popup'
                ? 'flex items-center gap-3 p-3.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-left text-[var(--text-main)] hover:bg-[var(--bg-card-hover)] active:scale-[0.97] transition-all disabled:opacity-50'
                : 'flex items-center gap-2 p-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-xs text-left text-[var(--text-main)] hover:bg-[var(--bg-card-hover)] hover:border-[var(--accent-main)]/50 transition-all active:scale-[0.98] disabled:opacity-50'
            }
          >
            {variant === 'popup' ? (
              <>
                <span className="w-9 h-9 rounded-xl bg-rose-500/12 text-rose-500 flex items-center justify-center shrink-0">
                  <Mic className="w-4 h-4" />
                </span>
                <div className="min-w-0">
                  <div className="text-xs font-semibold truncate">Voice Note</div>
                  <div className="text-[10px] text-[var(--text-muted)] truncate">Record mic</div>
                </div>
              </>
            ) : (
              <>
                <Mic className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                <span className="font-medium truncate">Voice Note</span>
              </>
            )}
          </button>

          <button
            type="button"
            disabled={isProcessing}
            onClick={() => imageInputRef.current?.click()}
            className={
              variant === 'popup'
                ? 'flex items-center gap-3 p-3.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-left text-[var(--text-main)] hover:bg-[var(--bg-card-hover)] active:scale-[0.97] transition-all disabled:opacity-50'
                : 'flex items-center gap-2 p-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-xs text-left text-[var(--text-main)] hover:bg-[var(--bg-card-hover)] hover:border-[var(--accent-main)]/50 transition-all active:scale-[0.98] disabled:opacity-50'
            }
          >
            {variant === 'popup' ? (
              <>
                <span className="w-9 h-9 rounded-xl bg-sky-500/12 text-sky-500 flex items-center justify-center shrink-0">
                  <ImageIcon className="w-4 h-4" />
                </span>
                <div className="min-w-0">
                  <div className="text-xs font-semibold truncate">Images</div>
                  <div className="text-[10px] text-[var(--text-muted)] truncate">All formats</div>
                </div>
              </>
            ) : (
              <>
                <ImageIcon className="w-3.5 h-3.5 text-sky-500 shrink-0" />
                <span className="font-medium truncate">Image</span>
              </>
            )}
          </button>

          <button
            type="button"
            disabled={isProcessing}
            onClick={() => videoInputRef.current?.click()}
            className={
              variant === 'popup'
                ? 'flex items-center gap-3 p-3.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-left text-[var(--text-main)] hover:bg-[var(--bg-card-hover)] active:scale-[0.97] transition-all disabled:opacity-50'
                : 'flex items-center gap-2 p-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-xs text-left text-[var(--text-main)] hover:bg-[var(--bg-card-hover)] hover:border-[var(--accent-main)]/50 transition-all active:scale-[0.98] disabled:opacity-50'
            }
          >
            {variant === 'popup' ? (
              <>
                <span className="w-9 h-9 rounded-xl bg-purple-500/12 text-purple-500 flex items-center justify-center shrink-0">
                  <Video className="w-4 h-4" />
                </span>
                <div className="min-w-0">
                  <div className="text-xs font-semibold truncate">Video File</div>
                  <div className="text-[10px] text-[var(--text-muted)] truncate">MP4, MOV, MKV</div>
                </div>
              </>
            ) : (
              <>
                <Video className="w-3.5 h-3.5 text-purple-500 shrink-0" />
                <span className="font-medium truncate">Video File</span>
              </>
            )}
          </button>

          <button
            type="button"
            disabled={isProcessing}
            onClick={() => anyFileInputRef.current?.click()}
            title="Attach audio, PDF, archive, document, or any file format"
            className={
              variant === 'popup'
                ? 'flex items-center gap-3 p-3.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-left text-[var(--text-main)] hover:bg-[var(--bg-card-hover)] active:scale-[0.97] transition-all disabled:opacity-50'
                : 'flex items-center gap-2 p-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-xs text-left text-[var(--text-main)] hover:bg-[var(--bg-card-hover)] hover:border-[var(--accent-main)]/50 transition-all active:scale-[0.98] disabled:opacity-50'
            }
          >
            {variant === 'popup' ? (
              <>
                <span className="w-9 h-9 rounded-xl bg-amber-500/12 text-amber-500 flex items-center justify-center shrink-0">
                  <Paperclip className="w-4 h-4" />
                </span>
                <div className="min-w-0">
                  <div className="text-xs font-semibold truncate">Any File</div>
                  <div className="text-[10px] text-[var(--text-muted)] truncate">PDF, zip, docs</div>
                </div>
              </>
            ) : (
              <>
                <Paperclip className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                <span className="font-medium truncate">Any File</span>
              </>
            )}
          </button>
        </div>
      )}

      {/* Upload Audio File shortcut + Drag hint */}
      <div className="flex items-center justify-between gap-2 px-1">
        <button
          type="button"
          disabled={isProcessing}
          onClick={() => audioFileInputRef.current?.click()}
          className="text-[11px] text-[var(--accent-main)] hover:underline flex items-center gap-1 disabled:opacity-50"
        >
          <Upload className="w-3 h-3" />
          <span>Upload audio file</span>
        </button>
        {isProcessing ? (
          <span className="text-[11px] text-[var(--text-muted)] flex items-center gap-1">
            <Loader2 className="w-3 h-3 animate-spin" />
            <span>Saving...</span>
          </span>
        ) : (
          <span className="text-[10px] text-[var(--text-faint)]">All formats supported</span>
        )}
      </div>

      {/* Attached Local Media List for Current Note */}
      {attachments.length > 0 && (
        <div className="mt-1 p-2.5 rounded-xl bg-[var(--bg-card)] border border-[var(--border-subtle)] flex flex-col gap-2">
          <div className="flex items-center justify-between text-[10px] font-semibold text-[var(--text-muted)]">
            <span>Attached to note ({attachments.length})</span>
            <span className="font-mono">{formatFileSize(totalMediaBytes)}</span>
          </div>

          <div className="flex flex-col gap-1.5 max-h-40 overflow-y-auto pr-0.5">
            {attachments.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between gap-2 p-1.5 rounded-lg bg-[var(--bg-app)] border border-[var(--border-subtle)] text-[11px]"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span className="shrink-0">
                    {renderCategoryIcon(item.category, item.name)}
                  </span>
                  <div className="min-w-0">
                    <div className="truncate font-medium text-[var(--text-main)]">
                      {item.name}
                    </div>
                    <div className="text-[10px] text-[var(--text-faint)] font-mono">
                      {getFileExtension(item.name, item.mimeType)} &bull; {formatFileSize(item.size)}
                      {item.duration ? ` • ${formatDuration(item.duration)}` : ''}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-0.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => downloadMediaAttachment(item)}
                    title="Download local file"
                    className="p-1 rounded-md text-[var(--text-muted)] hover:text-[var(--text-main)] hover:bg-[var(--bg-card-hover)] transition-colors"
                  >
                    <Download className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteAttachment(item)}
                    title="Delete attachment"
                    className="p-1 rounded-md text-[var(--text-muted)] hover:text-[var(--danger-main)] hover:bg-[var(--danger-subtle)] transition-colors"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
