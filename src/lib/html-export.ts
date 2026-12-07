import { Note } from '@/types/note';

/**
 * Converts Tiptap JSONContent into semantic, XSS-safe HTML.
 * Optionally embeds resolved local media URLs (e.g., Data URLs for images) via mediaUrlMap.
 */
export function tiptapJsonToHtml(
  node: any,
  mediaUrlMap?: Record<string, { url: string; mimeType?: string }>
): string {
  if (!node) return '';
  if (typeof node === 'string') return `<p>${escapeHtml(node)}</p>`;

  if (node.type === 'doc') {
    const body = (node.content || [])
      .map((child: any) => tiptapJsonToHtml(child, mediaUrlMap))
      .join('');
    return body || '<p></p>';
  }

  if (node.type === 'paragraph') {
    const inner = renderInlineHtml(node.content);
    const align = node.attrs?.textAlign;
    const style = align ? ` style="text-align:${escapeHtml(align)}"` : '';
    return `<p${style}>${inner || '<br/>'}</p>`;
  }

  if (node.type === 'heading') {
    const level = Math.min(Math.max(Number(node.attrs?.level) || 1, 1), 3);
    const align = node.attrs?.textAlign;
    const style = align ? ` style="text-align:${escapeHtml(align)}"` : '';
    return `<h${level}${style}>${renderInlineHtml(node.content)}</h${level}>`;
  }

  if (node.type === 'blockquote') {
    const inner = (node.content || [])
      .map((child: any) => tiptapJsonToHtml(child, mediaUrlMap))
      .join('');
    return `<blockquote>${inner}</blockquote>`;
  }

  if (node.type === 'bulletList') {
    const items = (node.content || [])
      .map((item: any) => `<li>${renderListItemHtml(item, mediaUrlMap)}</li>`)
      .join('');
    return `<ul>${items}</ul>`;
  }

  if (node.type === 'orderedList') {
    const start = node.attrs?.start && node.attrs.start !== 1 ? ` start="${Number(node.attrs.start)}"` : '';
    const items = (node.content || [])
      .map((item: any) => `<li>${renderListItemHtml(item, mediaUrlMap)}</li>`)
      .join('');
    return `<ol${start}>${items}</ol>`;
  }

  if (node.type === 'taskList') {
    const items = (node.content || [])
      .map((item: any) => {
        const checked = Boolean(item.attrs?.checked);
        const checkbox = checked ? '☑' : '☐';
        const textClass = checked ? ' class="task-done"' : '';
        return `<li data-checked="${checked}"><span class="task-box">${checkbox}</span><div${textClass}>${renderListItemHtml(item, mediaUrlMap)}</div></li>`;
      })
      .join('');
    return `<ul data-type="taskList">${items}</ul>`;
  }

  if (node.type === 'codeBlock') {
    const lang = node.attrs?.language ? ` data-lang="${escapeHtml(node.attrs.language)}"` : '';
    const code = (node.content || []).map((c: any) => escapeHtml(c.text || '')).join('');
    return `<pre${lang}><code>${code}</code></pre>`;
  }

  if (node.type === 'horizontalRule') {
    return '<hr />';
  }

  if (node.type === 'mediaAttachment') {
    const mediaId = node.attrs?.mediaId || '';
    const name = escapeHtml(node.attrs?.name || 'Attachment');
    const category = node.attrs?.category || 'file';
    const resolved = mediaId && mediaUrlMap ? mediaUrlMap[mediaId] : undefined;

    if (category === 'image' && resolved?.url) {
      return `<figure class="media-figure"><img src="${resolved.url}" alt="${name}" /><figcaption>${name}</figcaption></figure>`;
    }

    const icon = category === 'audio' ? '🎙️' : category === 'video' ? '🎬' : category === 'image' ? '🖼️' : '📎';
    return `<div class="media-attachment-badge">${icon} <strong>${escapeHtml(String(category).toUpperCase())}</strong>: ${name}</div>`;
  }

  if (Array.isArray(node.content)) {
    return node.content.map((c: any) => tiptapJsonToHtml(c, mediaUrlMap)).join('');
  }

  return '';
}

function renderListItemHtml(
  item: any,
  mediaUrlMap?: Record<string, { url: string; mimeType?: string }>
): string {
  if (!item || !Array.isArray(item.content)) return '';
  return item.content
    .map((child: any) => {
      if (child.type === 'paragraph') {
        return renderInlineHtml(child.content);
      }
      return tiptapJsonToHtml(child, mediaUrlMap);
    })
    .join('');
}

function renderInlineHtml(content?: any[]): string {
  if (!content || !Array.isArray(content)) return '';

  return content
    .map((node) => {
      if (node.type === 'hardBreak') return '<br />';
      if (node.type !== 'text') return '';
      let html = escapeHtml(node.text || '');
      if (!Array.isArray(node.marks)) return html;

      for (const mark of node.marks) {
        if (mark.type === 'bold') {
          html = `<strong>${html}</strong>`;
        } else if (mark.type === 'italic') {
          html = `<em>${html}</em>`;
        } else if (mark.type === 'underline') {
          html = `<u>${html}</u>`;
        } else if (mark.type === 'strike') {
          html = `<s>${html}</s>`;
        } else if (mark.type === 'code') {
          html = `<code>${html}</code>`;
        } else if (mark.type === 'highlight') {
          html = `<mark>${html}</mark>`;
        } else if (mark.type === 'textStyle' && mark.attrs?.color) {
          html = `<span style="color:${escapeHtml(mark.attrs.color)}">${html}</span>`;
        } else if (mark.type === 'link') {
          const href = escapeHtml(mark.attrs?.href || '#');
          html = `<a href="${href}" target="_blank" rel="noopener noreferrer">${html}</a>`;
        }
      }
      return html;
    })
    .join('');
}

/**
 * Generates a self-contained, standalone, beautifully styled HTML document for export or print.
 */
export function generateHtmlExport(note: Note, htmlBody: string): string {
  const dateStr = new Date(note.updatedAt).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${escapeHtml(note.title || 'Untitled Note')}</title>
  <style>
    :root {
      --bg: #fcfbf9;
      --text: #23201d;
      --muted: #7d756e;
      --border: #e6decb;
      --accent: #9c5b2b;
      --code-bg: #f3efe6;
    }
    @media (prefers-color-scheme: dark) {
      :root {
        --bg: #12141a;
        --text: #eae6df;
        --muted: #959aa5;
        --border: #232938;
        --accent: #e0945c;
        --code-bg: #1a1e28;
      }
    }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      background-color: var(--bg);
      color: var(--text);
      font-family: -apple-system, BlinkMacSystemFont, "Source Serif 4", Georgia, serif;
      line-height: 1.75;
      font-size: 18px;
      padding: 4rem 1.5rem;
      display: flex;
      justify-content: center;
    }
    .container {
      max-width: 720px;
      width: 100%;
    }
    header {
      margin-bottom: 2.5rem;
      border-bottom: 1px solid var(--border);
      padding-bottom: 1.5rem;
    }
    h1.title {
      font-size: 2.4rem;
      font-weight: 700;
      letter-spacing: -0.02em;
      line-height: 1.25;
      margin-bottom: 0.5rem;
    }
    .metadata {
      font-size: 0.875rem;
      color: var(--muted);
      font-family: -apple-system, BlinkMacSystemFont, "Inter", "Geist", sans-serif;
    }
    .content h1, .content h2, .content h3 {
      font-weight: 600;
      letter-spacing: -0.015em;
      margin-top: 2rem;
      margin-bottom: 0.75rem;
      line-height: 1.3;
    }
    .content h1 { font-size: 1.75rem; }
    .content h2 { font-size: 1.45rem; }
    .content h3 { font-size: 1.2rem; }
    .content p { margin-bottom: 1.25rem; }
    .content blockquote {
      border-left: 3px solid var(--accent);
      padding-left: 1.25rem;
      font-style: italic;
      color: var(--muted);
      margin: 1.5rem 0;
    }
    .content ul, .content ol {
      margin: 1rem 0 1.25rem 1.5rem;
    }
    .content li { margin-bottom: 0.35rem; }
    ul[data-type="taskList"] {
      list-style: none;
      margin-left: 0;
    }
    ul[data-type="taskList"] li {
      display: flex;
      align-items: baseline;
      gap: 0.6rem;
    }
    .task-box { font-size: 1rem; color: var(--accent); }
    .task-done { text-decoration: line-through; color: var(--muted); }
    .content code {
      background: var(--code-bg);
      padding: 0.15em 0.35em;
      border-radius: 4px;
      font-size: 0.88em;
      font-family: "JetBrains Mono", Menlo, Consolas, monospace;
    }
    .content pre {
      background: var(--code-bg);
      padding: 1rem;
      border-radius: 8px;
      overflow-x: auto;
      margin: 1.5rem 0;
    }
    .content pre code {
      background: transparent;
      padding: 0;
    }
    .content hr {
      border: none;
      border-top: 1px solid var(--border);
      margin: 2.5rem 0;
    }
    .content mark {
      background-color: #fde68a;
      color: #1e1b18;
      padding: 0.1em 0.25em;
      border-radius: 3px;
    }
    .content a {
      color: var(--accent);
      text-decoration: underline;
    }
    .media-figure {
      margin: 1.5rem 0;
      text-align: center;
    }
    .media-figure img {
      max-width: 100%;
      max-height: 460px;
      border-radius: 10px;
      border: 1px solid var(--border);
    }
    .media-figure figcaption {
      font-size: 0.8rem;
      color: var(--muted);
      margin-top: 0.4rem;
    }
    .media-attachment-badge {
      padding: 0.75rem 1rem;
      border: 1px solid var(--border);
      border-radius: 8px;
      background: var(--code-bg);
      margin: 1rem 0;
      font-size: 0.9rem;
    }
    @media print {
      body { padding: 0; background: #fff; color: #1a1816; }
      header { margin-bottom: 1.5rem; }
    }
  </style>
</head>
<body>
  <div class="container">
    <header>
      <h1 class="title">${escapeHtml(note.title || 'Untitled Note')}</h1>
      <div class="metadata">Saved with Writely &bull; ${dateStr}</div>
    </header>
    <main class="content">
      ${htmlBody}
    </main>
  </div>
</body>
</html>`;
}

export function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}
