import { db } from './db';
import { MediaAttachment, MediaCategory } from '@/types/note';

export const MEDIA_UPDATED_EVENT = 'writely:media-updated';

const IMAGE_EXTENSIONS = new Set([
  'png', 'jpg', 'jpeg', 'gif', 'webp', 'svg', 'avif', 'bmp', 'ico',
  'heic', 'heif', 'tiff', 'tif', 'jxl', 'apng', 'raw', 'cr2', 'nef', 'arw', 'dng',
]);

const VIDEO_EXTENSIONS = new Set([
  'mp4', 'webm', 'mov', 'm4v', 'mkv', 'avi', 'ogv', '3gp', '3g2',
  'flv', 'wmv', 'mpeg', 'mpg', 'ts', 'mts', 'm2ts',
]);

const AUDIO_EXTENSIONS = new Set([
  'mp3', 'wav', 'ogg', 'm4a', 'aac', 'flac', 'weba', 'opus',
  'wma', 'aiff', 'aif', 'mid', 'midi', 'amr', 'caf', 'oga',
]);

/**
 * Extracts a clean uppercase file extension from filename or falls back to MIME subtype.
 */
export function getFileExtension(filename: string, mimeType?: string): string {
  if (filename && filename.includes('.')) {
    const ext = filename.split('.').pop()?.trim().toUpperCase();
    if (ext && ext.length <= 8) return ext;
  }
  if (mimeType && mimeType.includes('/')) {
    const sub = mimeType.split('/')[1]?.split(';')[0]?.split('+')[0]?.trim().toUpperCase();
    if (sub && sub !== 'OCTET-STREAM') return sub;
  }
  return 'FILE';
}

/**
 * Classifies any file or blob into image, video, audio, or generic file based on MIME type and extension.
 */
export function detectMediaCategory(mimeType?: string, filename?: string): MediaCategory {
  const mime = (mimeType || '').toLowerCase().trim();
  const ext = filename && filename.includes('.')
    ? filename.split('.').pop()?.toLowerCase().trim() || ''
    : '';

  // Specific MIME checks first (note: audio/webm vs video/webm)
  if (mime.startsWith('image/')) return 'image';
  if (mime.startsWith('audio/')) return 'audio';
  if (mime.startsWith('video/')) {
    // Check if an audio-only extension was tagged as video/webm by MediaRecorder
    if (AUDIO_EXTENSIONS.has(ext)) return 'audio';
    return 'video';
  }

  // Extension fallback when browser supplies empty or application/octet-stream MIME
  if (IMAGE_EXTENSIONS.has(ext)) return 'image';
  if (AUDIO_EXTENSIONS.has(ext)) return 'audio';
  if (VIDEO_EXTENSIONS.has(ext)) return 'video';

  return 'file';
}

/**
 * Formats byte size into human-readable string.
 */
export function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  const i = Math.min(units.length - 1, Math.floor(Math.log(bytes) / Math.log(1024)));
  const value = bytes / Math.pow(1024, i);
  return `${value >= 10 || i === 0 ? Math.round(value) : value.toFixed(1)} ${units[i]}`;
}

/**
 * Formats seconds into M:SS or MM:SS timestamp.
 */
export function formatDuration(seconds?: number | null): string {
  if (!seconds || !Number.isFinite(seconds) || seconds < 0) return '0:00';
  const total = Math.floor(seconds);
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

/**
 * Picks the best supported MediaRecorder audio MIME type for the current browser.
 */
export function pickSupportedAudioMimeType(): string {
  if (typeof MediaRecorder === 'undefined' || typeof MediaRecorder.isTypeSupported !== 'function') {
    return '';
  }
  const candidates = [
    'audio/webm;codecs=opus',
    'audio/webm',
    'audio/mp4',
    'audio/ogg;codecs=opus',
    'audio/ogg',
    'audio/aac',
  ];
  for (const type of candidates) {
    try {
      if (MediaRecorder.isTypeSupported(type)) {
        return type;
      }
    } catch {
      // ignore unsupported check
    }
  }
  return '';
}

/**
 * Safely creates an object URL from either an ArrayBuffer or Blob stored in IndexedDB.
 */
export function createObjectUrlFromData(data: ArrayBuffer | Blob, mimeType?: string): string {
  if (data instanceof Blob) {
    return URL.createObjectURL(data);
  }
  const blob = new Blob([data], { type: mimeType || 'application/octet-stream' });
  return URL.createObjectURL(blob);
}

/**
 * Notifies listeners (e.g., Format panel attachment list) that local media for a note changed.
 */
export function dispatchMediaUpdated(noteId?: string): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(MEDIA_UPDATED_EVENT, { detail: { noteId } }));
  }
}

/**
 * Saves any local file or recorded media blob strictly into the browser's IndexedDB.
 */
export async function saveMediaAttachment(
  noteId: string,
  file: File | Blob,
  options?: {
    name?: string;
    mimeType?: string;
    category?: MediaCategory;
    duration?: number;
  }
): Promise<MediaAttachment> {
  const fileName =
    options?.name ||
    (file instanceof File && file.name ? file.name : `media-${Date.now()}`);
  const mimeType = options?.mimeType || file.type || 'application/octet-stream';
  const category = options?.category || detectMediaCategory(mimeType, fileName);
  const buffer = await file.arrayBuffer();

  const attachment: MediaAttachment = {
    id: `media-${Date.now()}-${Math.random().toString(36).substring(2, 8)}`,
    noteId,
    name: fileName,
    mimeType,
    size: file.size || buffer.byteLength,
    category,
    duration: options?.duration,
    data: buffer,
    createdAt: Date.now(),
  };

  await db.media.put(attachment);
  dispatchMediaUpdated(noteId);
  return attachment;
}

export async function getMediaAttachment(mediaId: string): Promise<MediaAttachment | undefined> {
  return db.media.get(mediaId);
}

export async function getNoteMediaAttachments(noteId: string): Promise<MediaAttachment[]> {
  if (!noteId) return [];
  const list = await db.media.where('noteId').equals(noteId).toArray();
  return list.sort((a, b) => a.createdAt - b.createdAt);
}

export async function deleteMediaAttachment(mediaId: string, noteId?: string): Promise<void> {
  await db.media.delete(mediaId);
  dispatchMediaUpdated(noteId);
}

export async function deleteNoteMediaAttachments(noteId: string): Promise<void> {
  if (!noteId) return;
  await db.media.where('noteId').equals(noteId).delete();
  dispatchMediaUpdated(noteId);
}

/**
 * Triggers a local browser download for any stored media attachment.
 */
export function downloadMediaAttachment(attachment: MediaAttachment): void {
  const url = createObjectUrlFromData(attachment.data, attachment.mimeType);
  const link = document.createElement('a');
  link.href = url;
  link.download = attachment.name || 'attachment';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
