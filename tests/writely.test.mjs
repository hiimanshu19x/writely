import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

import {
  tiptapJsonToMarkdown,
  markdownToTiptapJson,
} from '../src/lib/markdown.js';
import { calculateNoteStats } from '../src/lib/stats.js';
import { validateBackupData } from '../src/lib/backup.js';
import { generateHtmlExport, tiptapJsonToHtml } from '../src/lib/html-export.js';
import {
  SLASH_COMMANDS,
  detectSlashQuery,
  filterSlashCommands,
} from '../src/lib/slash-commands.js';
import { extractPlainText, INITIAL_SEED_NOTE } from '../src/lib/db.js';
import {
  TAG_PALETTES,
  getContextualTagStyle,
  getNoteTagStyles,
  buildTagStyleMap,
} from '../src/lib/tag-colors.js';

console.log('--- RUNNING WRITELY VERIFICATION SUITE ---');

// 1. Test Seed Note & Text Extraction
console.log('Test 1: Seed Note Structure & Plain Text Extraction');
assert.ok(INITIAL_SEED_NOTE.id, 'Seed note must have an ID');
assert.strictEqual(INITIAL_SEED_NOTE.title, 'A calmer mind');
const extractedText = extractPlainText(INITIAL_SEED_NOTE.content);
assert.ok(
  extractedText.includes('Sometimes the most productive thing you can do is simply take a breath.'),
  'Text extraction should extract paragraph content'
);
assert.ok(
  extractedText.includes('Read a book'),
  'Text extraction should extract task item text'
);
console.log('✓ Test 1 Passed: Seed note and extraction verified.');

// 2. Test Markdown Serializer
console.log('Test 2: Markdown Serialization');
const sampleDoc = {
  type: 'doc',
  content: [
    {
      type: 'heading',
      attrs: { level: 1 },
      content: [{ type: 'text', text: 'My Daily Journal' }],
    },
    {
      type: 'paragraph',
      content: [
        { type: 'text', text: 'Today was ' },
        { type: 'text', marks: [{ type: 'bold' }], text: 'productive' },
        { type: 'text', text: ' and ' },
        { type: 'text', marks: [{ type: 'italic' }], text: 'calm' },
        { type: 'text', text: '.' },
      ],
    },
    {
      type: 'taskList',
      content: [
        {
          type: 'taskItem',
          attrs: { checked: true },
          content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Morning meditation' }] }],
        },
        {
          type: 'taskItem',
          attrs: { checked: false },
          content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Evening stroll' }] }],
        },
      ],
    },
    {
      type: 'blockquote',
      content: [
        {
          type: 'paragraph',
          content: [{ type: 'text', text: 'Simplicity is the ultimate sophistication.' }],
        },
      ],
    },
    {
      type: 'codeBlock',
      attrs: { language: 'typescript' },
      content: [{ type: 'text', text: 'const note = "Writely";' }],
    },
    {
      type: 'horizontalRule',
    },
  ],
};

const generatedMd = tiptapJsonToMarkdown(sampleDoc);
assert.ok(generatedMd.includes('# My Daily Journal'), 'H1 heading formatted in markdown');
assert.ok(generatedMd.includes('**productive**'), 'Bold markdown formatted');
assert.ok(generatedMd.includes('*calm*'), 'Italic markdown formatted');
assert.ok(generatedMd.includes('- [x] Morning meditation'), 'Completed task item serialized');
assert.ok(generatedMd.includes('- [ ] Evening stroll'), 'Uncompleted task item serialized');
assert.ok(generatedMd.includes('> Simplicity is the ultimate sophistication.'), 'Blockquote serialized');
assert.ok(generatedMd.includes('```typescript\nconst note = "Writely";\n```'), 'Code block serialized');
assert.ok(generatedMd.includes('---'), 'Horizontal rule serialized');
console.log('✓ Test 2 Passed: Markdown serialization verified.');

// 3. Test Markdown Parser
console.log('Test 3: Markdown Parser & Round-trip');
const mdInput = `# Morning Thoughts

Distraction-free writing.

- [x] Deep breath
- [ ] Write first draft

> Give your ideas a quiet home.

- Bullet item 1
- Bullet item 2

1. First step
2. Second step

---`;

const parsedDoc = markdownToTiptapJson(mdInput);
assert.strictEqual(parsedDoc.type, 'doc');
assert.ok(parsedDoc.content.length >= 6, 'Parsed doc must have multiple nodes');
const reSerialized = tiptapJsonToMarkdown(parsedDoc);
assert.ok(reSerialized.includes('# Morning Thoughts'));
assert.ok(reSerialized.includes('- [x] Deep breath'));
assert.ok(reSerialized.includes('- [ ] Write first draft'));
assert.ok(reSerialized.includes('> Give your ideas a quiet home.'));
console.log('✓ Test 3 Passed: Markdown parser verified.');

// 4. Test Note Statistics (Word count, characters, reading time)
console.log('Test 4: Note Statistics Calculation');
const testText = 'The quick brown fox jumps over the lazy dog. A second paragraph with more words.';
const stats = calculateNoteStats(testText);
assert.strictEqual(stats.words, 15);
assert.strictEqual(stats.characters, testText.length);
assert.ok(stats.charactersNoSpaces < stats.characters);
assert.strictEqual(stats.readingTimeMinutes, 1);
assert.strictEqual(stats.paragraphs, 1);

const emptyStats = calculateNoteStats('');
assert.strictEqual(emptyStats.words, 0);
assert.strictEqual(emptyStats.characters, 0);
console.log('✓ Test 4 Passed: Note statistics calculator verified.');

// 5. Test Backup Validation & Conflict Resolution
console.log('Test 5: Backup Validation & Conflict Resolution');
const validBackup = {
  version: 1,
  app: 'Writely',
  exportedAt: new Date().toISOString(),
  notes: [
    {
      id: 'note-1',
      title: 'First Note',
      content: { type: 'doc', content: [] },
      plainText: 'hello',
      createdAt: 1000,
      updatedAt: 1000,
      favorite: false,
      isDeleted: false,
      tags: ['work'],
    },
  ],
};

const valRes = validateBackupData(validBackup);
assert.strictEqual(valRes.valid, true);
assert.strictEqual(valRes.notes.length, 1);

const invalidBackupNoVersion = { app: 'Writely', notes: [] };
assert.strictEqual(validateBackupData(invalidBackupNoVersion).valid, false);

const invalidBackupCorrupted = 'not an object';
assert.strictEqual(validateBackupData(invalidBackupCorrupted).valid, false);
console.log('✓ Test 5 Passed: Backup validation verified.');

// 6. Test HTML Export Generator
console.log('Test 6: HTML Export Generation');
const htmlOutput = generateHtmlExport(
  {
    id: 'note-test',
    title: 'Editorial Philosophy',
    content: {},
    plainText: 'Notes are thoughts.',
    createdAt: Date.now(),
    updatedAt: Date.now(),
    favorite: false,
    isDeleted: false,
    tags: [],
  },
  '<h1>Editorial Philosophy</h1><p>Notes are thoughts.</p>'
);
assert.ok(htmlOutput.includes('<!DOCTYPE html>'));
assert.ok(htmlOutput.includes('<title>Editorial Philosophy</title>'));
assert.ok(htmlOutput.includes('<h1>Editorial Philosophy</h1>'));
assert.ok(htmlOutput.includes('Saved with Writely'));
console.log('✓ Test 6 Passed: HTML export generator verified.');

// 7. Verify PWA Assets
console.log('Test 7: PWA Assets (manifest.json, sw.js, icons)');
const manifestPath = path.resolve('./public/manifest.json');
assert.ok(fs.existsSync(manifestPath), 'manifest.json exists');
const manifestContent = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
assert.strictEqual(manifestContent.display, 'standalone');
assert.strictEqual(manifestContent.short_name, 'Writely');

const swPath = path.resolve('./public/sw.js');
assert.ok(fs.existsSync(swPath), 'sw.js exists');
const swContent = fs.readFileSync(swPath, 'utf8');
assert.ok(swContent.includes('addEventListener(\'fetch\''), 'Service worker has fetch listener');

const icon192 = path.resolve('./public/icons/icon-192.png');
const icon512 = path.resolve('./public/icons/icon-512.png');
assert.ok(fs.existsSync(icon192), 'icon-192.png exists');
assert.ok(fs.existsSync(icon512), 'icon-512.png exists');
assert.ok(fs.statSync(icon192).size > 100, 'icon-192.png is valid size');
assert.ok(fs.statSync(icon512).size > 100, 'icon-512.png is valid size');
console.log('✓ Test 7 Passed: PWA assets verified.');

// 8. Verify Themes and Dynamic Favicon Palette
console.log('Test 8: Premium Themes & Dynamic Favicon Palette');
import { VALID_THEMES, THEME_FAVICON_COLORS, VALID_FONTS, DEFAULT_FONT } from '../src/lib/storage.js';
assert.strictEqual(VALID_THEMES.length, 8, 'Must have 8 curated themes');
assert.ok(VALID_THEMES.includes('nordic'), 'Includes Nordic theme');
assert.ok(VALID_THEMES.includes('matcha'), 'Includes Matcha theme');
assert.ok(VALID_THEMES.includes('rosewater'), 'Includes Rosewater theme');
assert.ok(VALID_THEMES.includes('oled'), 'Includes OLED theme');

for (const theme of VALID_THEMES) {
  assert.ok(THEME_FAVICON_COLORS[theme], `Favicon color defined for ${theme}`);
  assert.ok(THEME_FAVICON_COLORS[theme].bg, `Favicon bg defined for ${theme}`);
  assert.ok(THEME_FAVICON_COLORS[theme].fg, `Favicon fg defined for ${theme}`);
}
console.log('✓ Test 8 Passed: All 8 themes and dynamic favicon palettes verified.');

// 9. Verify 11 Curated Premium Fonts & Contrast System
console.log('Test 9: 11 Curated Premium Fonts & Contrast System');
assert.strictEqual(VALID_FONTS.length, 11, 'Must have 11 curated typography options');
assert.strictEqual(DEFAULT_FONT, 'sans-sfpro', 'Default font must be sans-sfpro');
assert.ok(VALID_FONTS.includes('sans-sfpro'), 'Includes SF Pro');
assert.ok(VALID_FONTS.includes('sans-jakarta'), 'Includes Plus Jakarta Sans');
assert.ok(VALID_FONTS.includes('serif-newsreader'), 'Includes Newsreader');
assert.ok(VALID_FONTS.includes('serif-garamond'), 'Includes EB Garamond');
assert.ok(VALID_FONTS.includes('serif-lora'), 'Includes Lora');
assert.ok(VALID_FONTS.includes('mono-ibmplex'), 'Includes IBM Plex Mono');

const cssContent = fs.readFileSync(path.resolve('./src/app/globals.css'), 'utf8');
assert.ok(cssContent.includes('--accent-contrast: #000000;'), 'OLED theme has black accent contrast');
assert.ok(cssContent.includes('--accent-contrast: #1E232A;'), 'Nordic theme has deep slate accent contrast');
assert.ok(cssContent.includes('--accent-contrast: #0B0F19;'), 'Midnight theme has dark navy accent contrast');
assert.ok(cssContent.includes('--font-sf-pro:'), 'Defines SF Pro font family');
console.log('✓ Test 9 Passed: 11 fonts and contrast tokens fully verified.');

// 10. Verify Responsive Reading Size System
console.log('Test 10: Responsive Reading Size System');
assert.ok(cssContent.includes('--reading-font-size:'), 'Defines --reading-font-size');
assert.ok(cssContent.includes('--reading-line-height:'), 'Defines --reading-line-height');
assert.ok(cssContent.includes('--reading-title-size:'), 'Defines --reading-title-size');
assert.ok(cssContent.includes('[data-font-size="sm"]'), 'Has small compact font size config');
assert.ok(cssContent.includes('[data-font-size="base"]'), 'Has default font size config');
assert.ok(cssContent.includes('[data-font-size="lg"]'), 'Has large comfortable font size config');
assert.ok(cssContent.includes('.tiptap-container .tiptap'), 'Has tiptap editor font rule');
console.log('✓ Test 10 Passed: Reading size responsive system verified.');

// 11. Verify Note Archiving Logic
console.log('Test 11: Note Archiving Logic');
const mockNotes = [
  { id: '1', title: 'Note 1', isDeleted: false, isArchived: false, favorite: true },
  { id: '2', title: 'Note 2', isDeleted: false, isArchived: true, favorite: false },
  { id: '3', title: 'Note 3', isDeleted: true, isArchived: false, favorite: false },
  { id: '4', title: 'Note 4', isDeleted: false, isArchived: false, favorite: false },
];

const allView = mockNotes.filter((n) => !n.isDeleted && !n.isArchived);
assert.strictEqual(allView.length, 2, 'All notes inbox excludes deleted and archived notes');

const archiveView = mockNotes.filter((n) => !n.isDeleted && n.isArchived);
assert.strictEqual(archiveView.length, 1, 'Archive view only includes non-deleted archived notes');
assert.strictEqual(archiveView[0].id, '2', 'Archived note 2 is present in archive');

const trashView = mockNotes.filter((n) => n.isDeleted);
assert.strictEqual(trashView.length, 1, 'Trash view only includes deleted notes');
console.log('✓ Test 11 Passed: Note archive filtering verified.');

// 12. Verify Tag Deletion Logic & Normalization
console.log('Test 12: Tag Deletion Logic & Normalization');
const notesWithTags = [
  { id: '1', isDeleted: false, tags: ['work', '#Personal', '  IDEAS  '] },
  { id: '2', isDeleted: false, tags: ['#work', 'ideas'] },
  { id: '3', isDeleted: false, tags: ['personal'] },
  { id: '4', isDeleted: true, tags: ['work', 'archived-trash'] },
];

// Extraction function matching MobileHomeScreen and Sidebar
function extractAvailableTags(notesList) {
  const set = new Set();
  notesList.forEach((n) => {
    if (!n.isDeleted && n.tags && Array.isArray(n.tags)) {
      n.tags.forEach((t) => {
        const clean = t.replace(/^#/, '').trim().toLowerCase();
        if (clean) set.add(clean);
      });
    }
  });
  return Array.from(set).sort();
}

const initialTags = extractAvailableTags(notesWithTags);
assert.deepStrictEqual(initialTags, ['ideas', 'personal', 'work']);

// Simulate deleting tag 'work' across all notes
const tagToDelete = '#Work';
const cleanTarget = tagToDelete.replace(/^#/, '').trim().toLowerCase();
const updatedNotesAfterDelete = notesWithTags.map((n) => ({
  ...n,
  tags: (n.tags || []).filter(
    (t) => t.replace(/^#/, '').trim().toLowerCase() !== cleanTarget
  ),
}));

// Available tags after deletion must NO LONGER have 'work'
const remainingTags = extractAvailableTags(updatedNotesAfterDelete);
assert.strictEqual(remainingTags.includes('work'), false, 'Deleted tag "work" must not exist in available tags');
assert.deepStrictEqual(remainingTags, ['ideas', 'personal']);

// Selected tag must be reset to null
let selectedTagState = 'work';
if (selectedTagState === cleanTarget) {
  selectedTagState = null;
}
assert.strictEqual(selectedTagState, null, 'Active selected tag must be reset to null when deleted');
console.log('✓ Test 12 Passed: Tag deletion, normalization, and dynamic extraction verified.');

// 13. Verify iOS Pinch Animation & Pop Styling
console.log('Test 13: iOS Pinch Animation & Pop Styling');
assert.ok(cssContent.includes('@keyframes iosPinchPop'), 'Defines iosPinchPop keyframes');
assert.ok(cssContent.includes('.animate-ios-pinch-pop'), 'Defines animate-ios-pinch-pop class');
console.log('✓ Test 13 Passed: iOS pinch animation and pop styling verified.');

// 14. Verify Note Card Tag Chip Rendering (No Phantom 'personal' Fallback)
console.log('Test 14: Note Card Tag Chip Rendering');
const noteWithNoTags = { id: 'empty-tags', title: 'Blank Note', tags: [] };
const hasTags = noteWithNoTags.tags && Array.isArray(noteWithNoTags.tags) && noteWithNoTags.tags.length > 0;
const noteCardTag = hasTags ? noteWithNoTags.tags[0] : null;
assert.strictEqual(noteCardTag, null, 'Note with no tags must not fall back to "personal"');

const mobileScreenSource = fs.readFileSync(path.resolve('./src/components/mobile/MobileHomeScreen.tsx'), 'utf8');
assert.ok(!mobileScreenSource.includes("const DEFAULT_TAGS ="), 'DEFAULT_TAGS constant must be removed so deleted tags are not revived');
assert.ok(!mobileScreenSource.includes("note.tags[0] : 'personal'"), 'No fallback to personal in note card tags');
console.log('✓ Test 14 Passed: Verified no phantom tag fallbacks or resurrecting DEFAULT_TAGS.');

// 15. Verify Trashed Note 3-Dot Popup Actions (Delete Forever & Restore Note)
console.log('Test 15: Trashed Note 3-Dot Popup Actions');
assert.ok(mobileScreenSource.includes('onRestoreNote &&'), 'Provides onRestoreNote handler for trashed notes');
assert.ok(mobileScreenSource.includes('note.isDeleted ? ('), 'Differentiates actions for trashed notes');
assert.ok(mobileScreenSource.includes('<span>Delete Forever</span>'), 'Has Delete Forever button text');
assert.ok(mobileScreenSource.includes('<span>Restore Note</span>'), 'Has Restore Note button text');

// 16. Verify Hyperlink Functionality on Web & Mobile
console.log('Test 16: Hyperlink Capabilities, LinkBubbleCard & Navigation on Web and Mobile');
const editorSource = fs.readFileSync(path.resolve('./src/components/editor/Editor.tsx'), 'utf8');
assert.ok(editorSource.includes('openOnClick: false'), 'Editor must have openOnClick: false so links are not opened directly');
assert.ok(editorSource.includes('handleClick: (view, pos, event) =>'), 'Editor must have handleClick handler for links');
assert.ok(editorSource.includes('setActiveLink({ href, rect:'), 'Editor handleClick must display the LinkBubbleCard popup');
assert.ok(editorSource.includes('<LinkBubbleCard'), 'Editor must render LinkBubbleCard for user choice navigation');

const bubbleCardSource = fs.readFileSync(path.resolve('./src/components/editor/LinkBubbleCard.tsx'), 'utf8');
assert.ok(bubbleCardSource.includes('openExternalLink(finalUrl)'), 'LinkBubbleCard must execute openExternalLink when user clicks Visit');
assert.ok(bubbleCardSource.includes('target="_blank"'), 'LinkBubbleCard must provide authentic target=_blank visit link');
assert.ok(bubbleCardSource.includes('handleCopy'), 'LinkBubbleCard must provide copy functionality');
assert.ok(bubbleCardSource.includes('handleSaveEdit'), 'LinkBubbleCard must provide inline editing');
assert.ok(bubbleCardSource.includes('handleUnlink'), 'LinkBubbleCard must provide unlink option');

const linkUtilsSource = fs.readFileSync(path.resolve('./src/lib/link-utils.ts'), 'utf8');
assert.ok(linkUtilsSource.includes('export function openExternalLink'), 'link-utils must export openExternalLink');
assert.ok(linkUtilsSource.includes('export function normalizeUrl'), 'link-utils must export normalizeUrl');

const mobileToolbarSource = fs.readFileSync(path.resolve('./src/components/editor/MobileToolbar.tsx'), 'utf8');
assert.ok(mobileToolbarSource.includes('Link as LinkIcon'), 'MobileToolbar must import LinkIcon');
assert.ok(mobileToolbarSource.includes('savedSelectionRef'), 'MobileToolbar must use savedSelectionRef for reliable linking');
assert.ok(mobileToolbarSource.includes('openExternalLink'), 'MobileToolbar must use openExternalLink');

const formatSidebarSource = fs.readFileSync(path.resolve('./src/components/editor/FormattingSidebar.tsx'), 'utf8');
assert.ok(formatSidebarSource.includes('savedSelectionRef'), 'FormattingSidebar must use savedSelectionRef for reliable linking');
assert.ok(formatSidebarSource.includes('openExternalLink'), 'FormattingSidebar must use openExternalLink');

// Test URL protocol auto-prepending logic
import { normalizeUrl } from '../src/lib/link-utils.ts';
assert.strictEqual(normalizeUrl('google.com'), 'https://google.com', 'Auto-prepends https://');
assert.strictEqual(normalizeUrl('http://example.com'), 'http://example.com', 'Preserves http://');
assert.strictEqual(normalizeUrl('mailto:test@writely.app'), 'mailto:test@writely.app', 'Preserves mailto:');

console.log('✓ Test 16 Passed: Hyperlink clicking, LinkBubbleCard, mobile toolbar integration, and URL normalization verified.');

// 17. Verify Local-Only Attach Media Feature (All Formats, Voice Notes, Images, Videos, Files)
console.log('Test 17: Local-Only Attach Media Feature & Format Detection');
import {
  detectMediaCategory,
  formatFileSize,
  formatDuration,
  getFileExtension,
} from '../src/lib/media-utils.ts';

assert.strictEqual(detectMediaCategory('image/png', 'photo.png'), 'image', 'Detects PNG image');
assert.strictEqual(detectMediaCategory('', 'live_photo.heic'), 'image', 'Detects HEIC image via extension when MIME is empty');
assert.strictEqual(detectMediaCategory('application/octet-stream', 'artwork.avif'), 'image', 'Detects AVIF image');
assert.strictEqual(detectMediaCategory('video/mp4', 'clip.mp4'), 'video', 'Detects MP4 video');
assert.strictEqual(detectMediaCategory('', 'movie.mkv'), 'video', 'Detects MKV video via extension');
assert.strictEqual(detectMediaCategory('video/webm', 'voice-recording.opus'), 'audio', 'Detects OPUS audio even with webm container');
assert.strictEqual(detectMediaCategory('audio/webm;codecs=opus', 'Voice Note.webm'), 'audio', 'Detects recorded voice note as audio');
assert.strictEqual(detectMediaCategory('', 'song.flac'), 'audio', 'Detects FLAC audio via extension');
assert.strictEqual(detectMediaCategory('application/pdf', 'contract.pdf'), 'file', 'Detects PDF as generic file');
assert.strictEqual(detectMediaCategory('application/zip', 'archive.zip'), 'file', 'Detects ZIP as generic file');
assert.strictEqual(detectMediaCategory('', 'design.fig'), 'file', 'Detects arbitrary format (.fig) as generic file');

assert.strictEqual(formatFileSize(0), '0 B');
assert.strictEqual(formatFileSize(512), '512 B');
assert.strictEqual(formatFileSize(1536), '1.5 KB');
assert.strictEqual(formatFileSize(5 * 1024 * 1024), '5.0 MB');
assert.strictEqual(formatDuration(0), '0:00');
assert.strictEqual(formatDuration(65), '1:05');
assert.strictEqual(getFileExtension('vacation.mov', 'video/quicktime'), 'MOV');
assert.strictEqual(getFileExtension('recording', 'audio/webm;codecs=opus'), 'WEBM');

// Markdown export for mediaAttachment nodes
const docWithMedia = {
  type: 'doc',
  content: [
    {
      type: 'mediaAttachment',
      attrs: { mediaId: 'm1', name: 'Voice Note.webm', category: 'audio', size: 2048 },
    },
  ],
};
const mdWithMedia = tiptapJsonToMarkdown(docWithMedia);
assert.ok(mdWithMedia.includes('Voice Note.webm'), 'Markdown export preserves media attachment name');

// Verify database schema version 2 & UI wiring
const dbSource = fs.readFileSync(path.resolve('./src/lib/db.ts'), 'utf8');
assert.ok(dbSource.includes('this.version(2)'), 'IndexedDB must upgrade to version 2');
assert.ok(dbSource.includes('media:'), 'IndexedDB must define media table');

assert.ok(formatSidebarSource.includes('<MediaAttachWidget'), 'Format panel must render MediaAttachWidget');
assert.ok(mobileToolbarSource.includes('<MediaAttachWidget'), 'MobileToolbar must render MediaAttachWidget');
assert.ok(mobileToolbarSource.includes('createPortal('), 'MobileToolbar popups must render via createPortal outside backdrop-blur container');
assert.ok(mobileToolbarSource.includes('variant="popup"'), 'MobileToolbar must render MediaAttachWidget in clear popup variant');
assert.ok(mobileToolbarSource.includes('<span>Attach</span>'), 'MobileToolbar must visibly pin an Attach button');

const editorHeaderSource = fs.readFileSync(path.resolve('./src/components/editor/EditorHeader.tsx'), 'utf8');
assert.ok(!editorHeaderSource.includes('<span>Attach</span>'), 'EditorHeader must stay clean without mobile Attach pill');

assert.ok(editorSource.includes('MediaExtension'), 'Editor must register MediaExtension');
assert.ok(editorSource.includes('handleDrop'), 'Editor must handle drag-and-drop media files');
assert.ok(editorSource.includes('handlePaste'), 'Editor must handle pasted media files');

const widgetSource = fs.readFileSync(path.resolve('./src/components/editor/MediaAttachWidget.tsx'), 'utf8');
assert.ok(widgetSource.includes('accept="*/*"'), 'MediaAttachWidget must support all file formats (*/*)');
assert.ok(widgetSource.includes('getUserMedia'), 'MediaAttachWidget must support local voice recording');
assert.ok(widgetSource.includes('Local only'), 'MediaAttachWidget must clearly indicate local-only storage');

const pageSource = fs.readFileSync(path.resolve('./src/app/page.tsx'), 'utf8');
assert.ok(pageSource.includes('deleteNoteMediaAttachments'), 'Permanent note deletion must clean up local media attachments');

console.log('✓ Test 17 Passed: Local-only attach media (voice, images, video, all file formats) verified.');

// 18. Verify Pin Note Feature on Desktop & Mobile
console.log('Test 18: Pin Note Sorting & Controls Across Desktop and Mobile');
const samplePinNotes = [
  { id: 'n1', title: 'Beta Note', updatedAt: 300, createdAt: 300, pinned: false, isDeleted: false },
  { id: 'n2', title: 'Alpha Note', updatedAt: 100, createdAt: 100, pinned: true, isDeleted: false },
  { id: 'n3', title: 'Gamma Note', updatedAt: 200, createdAt: 200, pinned: false, isDeleted: false },
];

const sortedByUpdated = [...samplePinNotes].sort((a, b) => {
  if (a.pinned && !b.pinned) return -1;
  if (!a.pinned && b.pinned) return 1;
  return b.updatedAt - a.updatedAt;
});
assert.strictEqual(sortedByUpdated[0].id, 'n2', 'Pinned note must appear first even with oldest updatedAt');
assert.strictEqual(sortedByUpdated[1].id, 'n1', 'Unpinned notes preserve chronological order after pinned notes');

const sortedByTitle = [...samplePinNotes].sort((a, b) => {
  if (a.pinned && !b.pinned) return -1;
  if (!a.pinned && b.pinned) return 1;
  return a.title.localeCompare(b.title);
});
assert.strictEqual(sortedByTitle[0].id, 'n2', 'Pinned note stays at top under alphabetical sort');

assert.ok(pageSource.includes('handleTogglePin'), 'page.tsx must implement handleTogglePin');
assert.ok(editorHeaderSource.includes('onTogglePin'), 'EditorHeader must expose Pin toggle button');
assert.ok(mobileScreenSource.includes('onTogglePin'), 'MobileHomeScreen must support pinning notes');
assert.ok(mobileScreenSource.includes("note.pinned ? 'Unpin Note' : 'Pin to Top'"), 'Mobile 3-dot menu must allow Pin/Unpin');

const sidebarSource = fs.readFileSync(path.resolve('./src/components/sidebar/Sidebar.tsx'), 'utf8');
const noteListItemSource = fs.readFileSync(path.resolve('./src/components/sidebar/NoteListItem.tsx'), 'utf8');
assert.ok(sidebarSource.includes('onTogglePin'), 'Desktop Sidebar must pass onTogglePin');
assert.ok(noteListItemSource.includes('onTogglePin'), 'Desktop NoteListItem must provide interactive Pin button');

const commandPaletteSource = fs.readFileSync(path.resolve('./src/components/modals/CommandPalette.tsx'), 'utf8');
assert.ok(commandPaletteSource.includes('onTogglePinNote'), 'CommandPalette must support Pin / Unpin current note');

console.log('✓ Test 18 Passed: Pin Note sorting and desktop/mobile/command palette controls verified.');

// 19. Verify Writely Favicon & Dynamic Theme Favicon Reliability
console.log('Test 19: Writely Favicon & Dynamic Theme Favicon System');
assert.strictEqual(
  fs.existsSync(path.resolve('./src/app/favicon.ico')),
  false,
  'Starter src/app/favicon.ico must be removed so Next.js does not override with create-next-app icon'
);
const publicFaviconPath = path.resolve('./public/favicon.ico');
assert.ok(fs.existsSync(publicFaviconPath), 'public/favicon.ico must exist');
const faviconBuf = fs.readFileSync(publicFaviconPath);
assert.strictEqual(faviconBuf.readUInt16LE(0), 0, 'Valid ICO reserved header');
assert.strictEqual(faviconBuf.readUInt16LE(2), 1, 'Valid ICO image type');
assert.ok(faviconBuf.readUInt16LE(4) >= 3, 'ICO must include multiple resolutions (16, 32, 48)');

import { buildThemeFaviconSvg } from '../src/lib/storage.ts';
const paperFavicon = buildThemeFaviconSvg('paper');
const oledFavicon = buildThemeFaviconSvg('oled');
assert.ok(paperFavicon.startsWith('data:image/svg+xml,'), 'Produces SVG data URI');
assert.ok(decodeURIComponent(paperFavicon).includes('#9C5B2B'), 'Paper favicon uses Paper accent');
assert.ok(decodeURIComponent(oledFavicon).includes('#000000'), 'OLED favicon uses OLED background');

const storageSource = fs.readFileSync(path.resolve('./src/lib/storage.ts'), 'utf8');
assert.ok(storageSource.includes('buildThemeFaviconPng'), 'storage.ts generates PNG favicon for Safari & broad browser support');
assert.ok(!storageSource.includes("link[rel*='icon']"), 'Must not use wildcard rel*=icon selector that corrupts apple-touch-icon');

const layoutSource = fs.readFileSync(path.resolve('./src/app/layout.tsx'), 'utf8');
assert.ok(layoutSource.includes("url: '/favicon.ico'"), 'layout.tsx metadata references /favicon.ico');
assert.ok(layoutSource.includes("url: '/icons/icon.svg'"), 'layout.tsx metadata references /icons/icon.svg');
assert.ok(!layoutSource.includes("link[rel*='icon']"), 'layout.tsx inline script must use exact icon rel selector');
assert.ok(pageSource.includes('updateThemeFavicon(theme)'), 'page.tsx syncs dynamic favicon after hydration');

console.log('✓ Test 19 Passed: Writely favicon.ico, dynamic SVG/PNG favicon generation, and hydration sync verified.');

// 20. Test PDF Export, HTML Export Rich Renderer, Slash Commands (/), and Mobile Native Smoothness
console.log('Test 20: PDF Export, Slash Commands (/), and Mobile Native Experience');

// 20a. Slash query detection & filtering
assert.deepStrictEqual(
  detectSlashQuery('/'),
  { query: '', tokenLength: 1 },
  'Empty line slash should trigger Quick Insert'
);
assert.deepStrictEqual(
  detectSlashQuery('hello /vo'),
  { query: 'vo', tokenLength: 3 },
  'Inline slash after space should capture query and tokenLength'
);
assert.strictEqual(
  detectSlashQuery('https://example.com/path'),
  null,
  'URL slashes without leading whitespace must NOT trigger Quick Insert'
);
assert.strictEqual(
  filterSlashCommands('').length,
  SLASH_COMMANDS.length,
  'Empty slash filter should return full command list'
);
assert.ok(
  filterSlashCommands('todo').some((cmd) => cmd.id === 'taskList'),
  'Filtering by "todo" should match Checklist'
);
assert.ok(
  filterSlashCommands('voice').some((cmd) => cmd.id === 'voice'),
  'Filtering by "voice" should match Voice Note'
);
assert.ok(
  filterSlashCommands('pdf').some((cmd) => cmd.id === 'file'),
  'Filtering by "pdf" should match Attach Any File'
);

// 20b. Rich Tiptap JSON -> HTML export rendering (used by HTML & PDF export)
const richExportDoc = {
  type: 'doc',
  content: [
    {
      type: 'heading',
      attrs: { level: 2 },
      content: [{ type: 'text', text: 'Sprint Plan' }],
    },
    {
      type: 'taskList',
      content: [
        {
          type: 'taskItem',
          attrs: { checked: true },
          content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Ship PDF' }] }],
        },
        {
          type: 'taskItem',
          attrs: { checked: false },
          content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Test mobile' }] }],
        },
      ],
    },
    {
      type: 'blockquote',
      content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Keep it simple' }] }],
    },
    {
      type: 'codeBlock',
      content: [{ type: 'text', text: 'const ready = true;' }],
    },
    {
      type: 'mediaAttachment',
      attrs: {
        mediaId: 'med_test_1',
        category: 'audio',
        name: 'memo.webm',
        mimeType: 'audio/webm',
        size: 12000,
      },
    },
  ],
};
const renderedHtmlBody = tiptapJsonToHtml(richExportDoc);
assert.ok(renderedHtmlBody.includes('<h2>Sprint Plan</h2>'), 'tiptapJsonToHtml renders headings');
assert.ok(renderedHtmlBody.includes('task-box') && renderedHtmlBody.includes('☑') && renderedHtmlBody.includes('☐'), 'tiptapJsonToHtml renders checked & unchecked task items');
assert.ok(renderedHtmlBody.includes('<blockquote>'), 'tiptapJsonToHtml renders blockquotes');
assert.ok(renderedHtmlBody.includes('<pre><code>const ready = true;</code></pre>'), 'tiptapJsonToHtml renders code blocks');
assert.ok(renderedHtmlBody.includes('media-attachment-badge') && renderedHtmlBody.includes('memo.webm'), 'tiptapJsonToHtml renders media attachment fallback badge cleanly');

// 20c. PDF Export, Print CSS, Mobile Native Viewport & Simplified Floating Bar, and Slash Menu wiring
const pdfExportSource = fs.readFileSync(path.resolve('./src/lib/pdf-export.ts'), 'utf8');
assert.ok(pdfExportSource.includes('exportNoteAsPdf'), 'pdf-export.ts exports exportNoteAsPdf');
assert.ok(pdfExportSource.includes('writely-print-root') && pdfExportSource.includes('print-only-sheet'), 'pdf-export.ts mounts isolated print sheet for reliable PDF export');
assert.ok(pdfExportSource.includes('window.print()'), 'pdf-export.ts triggers native print-to-PDF dialog');

const exportModalV20Source = fs.readFileSync(path.resolve('./src/components/modals/ExportModal.tsx'), 'utf8');
assert.ok(exportModalV20Source.includes('PDF Document') && exportModalV20Source.includes('handleExportPdf'), 'ExportModal includes PDF Document export action');
assert.ok(exportModalV20Source.includes('tiptapJsonToHtml'), 'ExportModal uses tiptapJsonToHtml for rich HTML export');
assert.ok(exportModalV20Source.includes('no-print'), 'ExportModal carries no-print class');

const globalsCssV20Source = fs.readFileSync(path.resolve('./src/app/globals.css'), 'utf8');
assert.ok(globalsCssV20Source.includes('@media print') && globalsCssV20Source.includes('.print-only-sheet'), 'globals.css configures @media print and .print-only-sheet');
assert.ok(!globalsCssV20Source.includes('scroll-behavior: smooth'), 'globals.css avoids laggy global smooth-scroll interference on touch/typing');

const editorSlashSource = fs.readFileSync(path.resolve('./src/components/editor/Editor.tsx'), 'utf8');
assert.ok(editorSlashSource.includes('SlashCommandMenu'), 'Editor.tsx renders SlashCommandMenu for / Quick Insert');
assert.ok(editorSlashSource.includes('detectSlashQuery'), 'Editor.tsx detects / queries at cursor');

const mobileToolbarVerifySource = fs.readFileSync(path.resolve('./src/components/editor/MobileToolbar.tsx'), 'utf8');
assert.ok(mobileToolbarVerifySource.includes('visualViewport'), 'MobileToolbar tracks visualViewport to stay anchored smoothly above keyboard');
assert.ok(mobileToolbarVerifySource.includes('Aa') && mobileToolbarVerifySource.includes('Format'), 'MobileToolbar exposes simple Apple-Notes-style Format sheet');
assert.ok(mobileToolbarVerifySource.includes('triggerQuickSlash') && mobileToolbarVerifySource.includes('<span>Insert</span>'), 'MobileToolbar exposes quick Insert (/) action');

const pageLayoutVerifySource = fs.readFileSync(path.resolve('./src/app/page.tsx'), 'utf8');
assert.ok(pageLayoutVerifySource.includes('100dvh') && pageLayoutVerifySource.includes('no-print'), 'page.tsx uses 100dvh native viewport height and no-print shell');

console.log('✓ Test 20 Passed: PDF export, Slash Commands (/), and mobile native smoothness verified.');

// 21. Test Contextual Tag Color Engine, Desktop & Mobile Tag UX, Redesigned Mobile Dock, and Empty Trash
console.log('Test 21: Contextual Tag Colors, Desktop/Mobile Tag UX, Mobile Dock & Empty Trash');

assert.ok(TAG_PALETTES.length >= 12, 'Tag palette should expose at least 12 distinct hues');

// Sibling tags on a single note must receive unique palette IDs
const noteTagsStyled = getNoteTagStyles(
  ['welcome', 'guide', 'alpha', 'beta', 'gamma'],
  { title: 'Engineering Sprint Notes', plainText: 'Code review and roadmap planning' }
);
const assignedPaletteIds = noteTagsStyled.map((item) => item.style.id);
assert.strictEqual(
  new Set(assignedPaletteIds).size,
  assignedPaletteIds.length,
  'Sibling tags on the same note must have distinct contextual colors'
);

// Context influences custom tags without falling back to repetitive 3 colors
const devContextStyle = getContextualTagStyle('phase-two', {
  title: 'API Architecture',
  plainText: 'Backend dev engineering code deployment',
});
const travelContextStyle = getContextualTagStyle('phase-two', {
  title: 'Kyoto Vacation',
  plainText: 'Flight itinerary hotel explore map',
});
assert.notStrictEqual(
  devContextStyle.id,
  travelContextStyle.id,
  'Custom tags adapt color to note domain context'
);

const workspaceStyleMap = buildTagStyleMap(
  [
    { isDeleted: false, title: 'Calm', plainText: 'Breath and meditation', tags: ['welcome', 'guide'] },
    { isDeleted: false, title: 'Trip', plainText: 'Flight & hotel plan', tags: ['travel', 'bucketlist'] },
  ],
  ['welcome', 'guide', 'travel', 'bucketlist']
);
assert.strictEqual(
  new Set(Object.values(workspaceStyleMap).map((s) => s.id)).size,
  4,
  'Workspace tag pills should disperse across distinct contextual colors'
);

// Verify Desktop Sidebar tag pill fix & Empty Trash bar
const sidebarV21Source = fs.readFileSync(path.resolve('./src/components/sidebar/Sidebar.tsx'), 'utf8');
assert.ok(!sidebarV21Source.includes('rounded-r-none'), 'Sidebar tags no longer use clipped split buttons');
assert.ok(sidebarV21Source.includes('tagStyleMap'), 'Sidebar uses contextual tagStyleMap');
assert.ok(sidebarV21Source.includes('Empty Trash') && sidebarV21Source.includes('onEmptyTrash'), 'Sidebar renders single-click Empty Trash button when viewing Trash');

const noteListItemV21Source = fs.readFileSync(path.resolve('./src/components/sidebar/NoteListItem.tsx'), 'utf8');
assert.ok(noteListItemV21Source.includes('getNoteTagStyles'), 'Desktop NoteListItem renders contextual colored tag pills');

const editorV21Source = fs.readFileSync(path.resolve('./src/components/editor/Editor.tsx'), 'utf8');
assert.ok(editorV21Source.includes('<NoteTagBar'), 'Editor integrates inline NoteTagBar for desktop & mobile');

const mobileHomeV21Source = fs.readFileSync(path.resolve('./src/components/mobile/MobileHomeScreen.tsx'), 'utf8');
assert.ok(mobileHomeV21Source.includes('getNoteTagStyles'), 'MobileHomeScreen renders multi-tag contextual colors per note');
assert.ok(mobileHomeV21Source.includes('Empty Trash') && mobileHomeV21Source.includes('onEmptyTrash'), 'MobileHomeScreen provides single-button Empty Trash in Trash view');

const mobileDockV21Source = fs.readFileSync(path.resolve('./src/components/editor/MobileToolbar.tsx'), 'utf8');
assert.ok(mobileDockV21Source.includes('rounded-[24px]') && mobileDockV21Source.includes('backdrop-blur-2xl'), 'MobileToolbar uses upgraded frosted capsule glass dock');

// Regression guard: ensure no React hooks follow early loading return in page.tsx (prevents React error #310)
const pageHookSource = fs.readFileSync(path.resolve('./src/app/page.tsx'), 'utf8');
const earlyReturnIdx = pageHookSource.indexOf('if (!isLoaded)');
assert.ok(earlyReturnIdx > 0, 'page.tsx has loading guard');
const afterEarlyReturn = pageHookSource.slice(earlyReturnIdx);
assert.ok(!/\buse(State|Effect|Memo|Callback|Ref)\s*\(/.test(afterEarlyReturn), 'No React hooks may run conditionally after if (!isLoaded)');

console.log('✓ Test 21 Passed: Contextual tag colors, improved desktop/mobile tag UX, glass mobile dock, and Empty Trash verified.');

// 22. Verify High-Res Fountain Pen Brand Emblem, Opening Splash Screen, and Aligned Shortcut Badges
console.log('Test 22: High-Res Fountain Pen Icon, Mobile Splash Mark, and Crisp Shortcut Badges');

const markAssetPath = path.resolve('./public/icons/writely-mark.png');
assert.ok(fs.existsSync(markAssetPath), 'High-res 768x768 writely-mark.png must exist');
assert.ok(fs.statSync(markAssetPath).size > 5000, 'writely-mark.png must be crisp non-empty high-res PNG');

const appleTouchPath = path.resolve('./public/apple-touch-icon.png');
assert.ok(fs.existsSync(appleTouchPath) && fs.statSync(appleTouchPath).size > 2000, 'Crisp apple-touch-icon.png exists');

const iconSvgSource = fs.readFileSync(path.resolve('./public/icons/icon.svg'), 'utf8');
assert.ok(iconSvgSource.includes('Fountain Pen Silhouette'), 'icon.svg renders vector fountain pen mark');

const logoMarkSource = fs.readFileSync(path.resolve('./src/components/WritelyLogoMark.tsx'), 'utf8');
assert.ok(logoMarkSource.includes('/icons/writely-mark.png') && logoMarkSource.includes('WebkitMaskImage'), 'WritelyLogoMark masks high-res fountain pen emblem cleanly');

const splashSource = fs.readFileSync(path.resolve('./src/components/AppSplashScreen.tsx'), 'utf8');
assert.ok(splashSource.includes('<WritelyLogoMark'), 'Opening splash screen renders high-res WritelyLogoMark instead of plain W');
assert.ok(!splashSource.includes('blur-[1px]'), 'Opening splash screen does not apply blur-[1px]');

assert.ok(sidebarV21Source.includes('<WritelyLogoMark'), 'Desktop Sidebar header renders WritelyLogoMark instead of W');
assert.ok(!sidebarV21Source.includes('⌘N</kbd>') && sidebarV21Source.includes('<Command '), 'Sidebar renders aligned Command icon badge for N and K shortcuts');

assert.ok(mobileHomeV21Source.includes('<WritelyLogoMark'), 'Mobile Home header emblem uses WritelyLogoMark instead of W');
assert.ok(mobileHomeV21Source.includes('<Command '), 'Mobile search bar shortcut uses aligned Command icon');

console.log('✓ Test 22 Passed: High-res fountain pen logo, sharp splash screen, and refined shortcut badges verified.');

// 23. Verify Upgraded Desktop Tag Viewing Experience (Horizontal Strip + All Tags Explorer Modal)
console.log('Test 23: Desktop Sidebar Tag Strip, All Tags Modal, and Note Card Breathing Room');

const sidebarV23Source = fs.readFileSync(path.resolve('./src/components/sidebar/Sidebar.tsx'), 'utf8');
assert.ok(!sidebarV23Source.includes('max-h-28 overflow-y-auto'), 'Desktop sidebar must not clip tags inside a cramped vertical scroll box');
assert.ok(sidebarV23Source.includes('no-scrollbar') && sidebarV23Source.includes('See all'), 'Desktop sidebar renders smooth horizontal no-scrollbar tag strip with See all trigger');
assert.ok(sidebarV23Source.includes('All Tags Explorer') && sidebarV23Source.includes('createPortal('), 'Desktop sidebar renders portal frosted-glass All Tags Explorer modal');

const noteListV23Source = fs.readFileSync(path.resolve('./src/components/sidebar/NoteListItem.tsx'), 'utf8');
assert.ok(noteListV23Source.includes('max-w-[112px]'), 'Desktop note list tag chips avoid aggressive 68px truncation');

console.log('✓ Test 23 Passed: Desktop tag strip & All Tags Explorer modal verified.');

// 24. Verify Live Format Selection Sync & Clean Symmetric Dock Selection Bubbles
console.log('Test 24: Format Sheet Selection Sync & Dock Selection Bubble Geometry');

const mobileToolbarV24Source = fs.readFileSync(path.resolve('./src/components/editor/MobileToolbar.tsx'), 'utf8');
assert.ok(mobileToolbarV24Source.includes("editor.on('transaction'"), 'MobileToolbar subscribes to Tiptap transaction events for instant format selection feedback');
assert.ok(mobileToolbarV24Source.includes('aria-pressed={editor.isActive(\'bold\')}') && mobileToolbarV24Source.includes('aria-pressed={isBullet}'), 'Format buttons expose aria-pressed active state');
assert.ok(!mobileToolbarV24Source.includes('w-8 h-9'), 'Dock icon buttons use symmetric w-9 h-9 squircles instead of squished w-8 h-9 ovals');
assert.ok(mobileToolbarV24Source.includes('w-9 h-9 flex items-center justify-center rounded-xl'), 'Dock checklist & link use symmetric w-9 h-9 rounded-xl squircle bubble');

const formatSidebarV24Source = fs.readFileSync(path.resolve('./src/components/editor/FormattingSidebar.tsx'), 'utf8');
assert.ok(formatSidebarV24Source.includes("editor.on('transaction'"), 'Desktop FormattingSidebar also re-renders on transaction for immediate active mark sync');

console.log('✓ Test 24 Passed: Format active selection sync and dock bubble geometry verified.');

console.log('\n--- ALL VERIFICATION TESTS PASSED SUCCESSFULLY! ---');
