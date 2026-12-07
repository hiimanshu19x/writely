export type SlashCommandId =
  | 'heading1'
  | 'heading2'
  | 'heading3'
  | 'taskList'
  | 'bulletList'
  | 'orderedList'
  | 'blockquote'
  | 'codeBlock'
  | 'divider'
  | 'date'
  | 'time'
  | 'voice'
  | 'image'
  | 'video'
  | 'file';

export interface SlashCommandItem {
  id: SlashCommandId;
  title: string;
  subtitle: string;
  group: 'Format' | 'Insert & Media';
  keywords: string[];
  shortcut?: string;
}

export const SLASH_COMMANDS: SlashCommandItem[] = [
  {
    id: 'heading1',
    title: 'Heading 1',
    subtitle: 'Large section title',
    group: 'Format',
    keywords: ['h1', 'title', 'heading', 'large', 'big'],
    shortcut: '#',
  },
  {
    id: 'heading2',
    title: 'Heading 2',
    subtitle: 'Medium section header',
    group: 'Format',
    keywords: ['h2', 'heading', 'subtitle', 'section'],
    shortcut: '##',
  },
  {
    id: 'heading3',
    title: 'Heading 3',
    subtitle: 'Small subsection header',
    group: 'Format',
    keywords: ['h3', 'heading', 'small', 'subheading'],
    shortcut: '###',
  },
  {
    id: 'taskList',
    title: 'Checklist',
    subtitle: 'Interactive to-do items',
    group: 'Format',
    keywords: ['todo', 'task', 'check', 'checklist', 'checkbox'],
    shortcut: '[]',
  },
  {
    id: 'bulletList',
    title: 'Bullet List',
    subtitle: 'Simple bulleted list',
    group: 'Format',
    keywords: ['bullet', 'list', 'ul', 'points'],
    shortcut: '-',
  },
  {
    id: 'orderedList',
    title: 'Numbered List',
    subtitle: 'Ordered step-by-step list',
    group: 'Format',
    keywords: ['numbered', 'ordered', 'list', 'ol', 'steps'],
    shortcut: '1.',
  },
  {
    id: 'blockquote',
    title: 'Quote',
    subtitle: 'Highlighted quote block',
    group: 'Format',
    keywords: ['quote', 'blockquote', 'callout', 'note'],
    shortcut: '>',
  },
  {
    id: 'codeBlock',
    title: 'Code Block',
    subtitle: 'Monospace code snippet',
    group: 'Format',
    keywords: ['code', 'snippet', 'pre', 'block'],
    shortcut: '```',
  },
  {
    id: 'divider',
    title: 'Divider',
    subtitle: 'Clean horizontal separator',
    group: 'Format',
    keywords: ['divider', 'hr', 'line', 'separator'],
    shortcut: '---',
  },
  {
    id: 'voice',
    title: 'Voice Note',
    subtitle: 'Record audio locally on device',
    group: 'Insert & Media',
    keywords: ['voice', 'audio', 'record', 'mic', 'sound', 'media'],
  },
  {
    id: 'image',
    title: 'Attach Image',
    subtitle: 'Photos & graphics (all formats)',
    group: 'Insert & Media',
    keywords: ['image', 'photo', 'picture', 'img', 'png', 'jpg', 'media'],
  },
  {
    id: 'video',
    title: 'Attach Video',
    subtitle: 'Video clip (all formats)',
    group: 'Insert & Media',
    keywords: ['video', 'movie', 'clip', 'mp4', 'mov', 'media'],
  },
  {
    id: 'file',
    title: 'Attach Any File',
    subtitle: 'PDF, audio, zip, document...',
    group: 'Insert & Media',
    keywords: ['file', 'attach', 'attachment', 'pdf', 'zip', 'doc', 'media'],
  },
  {
    id: 'date',
    title: "Today's Date",
    subtitle: 'Insert current formatted date',
    group: 'Insert & Media',
    keywords: ['date', 'today', 'day', 'calendar'],
  },
  {
    id: 'time',
    title: 'Current Time',
    subtitle: 'Insert current timestamp',
    group: 'Insert & Media',
    keywords: ['time', 'now', 'clock', 'timestamp'],
  },
];

/**
 * Detects an active `/query` token at the end of text before the cursor.
 * Only triggers at the start of a line or right after whitespace so URLs like https:// never trigger it.
 */
export function detectSlashQuery(textBeforeCursor: string): {
  query: string;
  tokenLength: number;
} | null {
  if (!textBeforeCursor) return null;
  const match = textBeforeCursor.match(/(?:^|\s)(\/([a-zA-Z0-9_-]*))$/);
  if (!match) return null;
  const fullToken = match[1];
  const query = match[2] || '';
  return {
    query,
    tokenLength: fullToken.length,
  };
}

/**
 * Filters SlashCommandItems cleanly by title, subtitle, or keywords.
 */
export function filterSlashCommands(query: string): SlashCommandItem[] {
  const q = query.trim().toLowerCase();
  if (!q) return SLASH_COMMANDS;
  return SLASH_COMMANDS.filter(
    (item) =>
      item.title.toLowerCase().includes(q) ||
      item.subtitle.toLowerCase().includes(q) ||
      item.keywords.some((kw) => kw.includes(q))
  );
}
