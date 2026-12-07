import { Note } from '@/types/note';
import { getNoteMediaAttachments } from './media-utils';
import { tiptapJsonToHtml, escapeHtml } from './html-export';

function blobToDataUrl(data: ArrayBuffer | Blob, mimeType: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const blob = data instanceof Blob ? data : new Blob([data], { type: mimeType || 'application/octet-stream' });
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Failed to encode local image for PDF'));
    reader.readAsDataURL(blob);
  });
}

function collectImageMediaIds(node: any, out: Set<string>): void {
  if (!node) return;
  if (Array.isArray(node)) {
    node.forEach((n) => collectImageMediaIds(n, out));
    return;
  }
  if (node.type === 'mediaAttachment' && node.attrs?.category === 'image' && node.attrs?.mediaId) {
    out.add(node.attrs.mediaId);
  }
  if (node.content) {
    collectImageMediaIds(node.content, out);
  }
}

/**
 * Exports a note cleanly to PDF using an isolated print-only sheet on document.body.
 * Guarantees crisp typography, embedded local images, no clipped 100vh containers,
 * and zero leftover UI chrome or popup-blocker errors.
 */
export async function exportNoteAsPdf(note: Note, filenameBase: string): Promise<void> {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    throw new Error('PDF export is only available in the browser.');
  }

  // Resolve any inline images stored locally in IndexedDB into Data URLs
  const imageIds = new Set<string>();
  collectImageMediaIds(note.content, imageIds);
  const mediaUrlMap: Record<string, { url: string; mimeType?: string }> = {};

  if (imageIds.size > 0) {
    const attachments = await getNoteMediaAttachments(note.id);
    await Promise.all(
      attachments
        .filter((att) => imageIds.has(att.id) && att.category === 'image')
        .map(async (att) => {
          try {
            const dataUrl = await blobToDataUrl(att.data, att.mimeType);
            if (dataUrl) {
              mediaUrlMap[att.id] = { url: dataUrl, mimeType: att.mimeType };
            }
          } catch {
            // Fall back cleanly to badge if an image fails decoding
          }
        })
    );
  }

  const htmlBody = tiptapJsonToHtml(note.content, mediaUrlMap);
  const dateStr = new Date(note.updatedAt).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
  const tagsHtml =
    note.tags && note.tags.length > 0
      ? `<div class="pdf-tags">${note.tags
          .map((t) => `<span>#${escapeHtml(t.replace(/^#/, ''))}</span>`)
          .join('')}</div>`
      : '';

  // Remove any stale print container first
  const existing = document.getElementById('writely-print-root');
  if (existing && existing.parentNode) {
    existing.parentNode.removeChild(existing);
  }

  const printRoot = document.createElement('div');
  printRoot.id = 'writely-print-root';
  printRoot.className = 'print-only-sheet';
  printRoot.innerHTML = `
    <article class="pdf-article">
      <header class="pdf-header">
        <h1 class="pdf-title">${escapeHtml(note.title || 'Untitled Note')}</h1>
        <div class="pdf-meta">Saved with Writely &bull; ${escapeHtml(dateStr)}</div>
        ${tagsHtml}
      </header>
      <div class="pdf-content">${htmlBody}</div>
    </article>
  `;

  document.body.appendChild(printRoot);

  // Wait for any embedded images to finish decoding before triggering print dialog
  const imgs = Array.from(printRoot.querySelectorAll('img'));
  await Promise.all(
    imgs.map((img) => {
      if (img.complete) return Promise.resolve();
      return new Promise<void>((resolve) => {
        img.addEventListener('load', () => resolve(), { once: true });
        img.addEventListener('error', () => resolve(), { once: true });
        setTimeout(() => resolve(), 2500);
      });
    })
  );

  const previousTitle = document.title;
  document.title = filenameBase || 'writely-note';

  let cleanedUp = false;
  const cleanup = () => {
    if (cleanedUp) return;
    cleanedUp = true;
    document.title = previousTitle;
    if (printRoot.parentNode) {
      printRoot.parentNode.removeChild(printRoot);
    }
    window.removeEventListener('afterprint', cleanup);
  };

  window.addEventListener('afterprint', cleanup, { once: true });

  // Wait two animation frames so DOM layout + modal dismissal settle cleanly
  await new Promise<void>((resolve) =>
    requestAnimationFrame(() => requestAnimationFrame(() => resolve()))
  );

  try {
    window.print();
  } catch (err) {
    cleanup();
    throw err;
  }

  // Safety cleanup if browser does not fire afterprint on cancel (e.g., certain mobile WebViews)
  setTimeout(cleanup, 15000);
}
