export interface TagColorConfig {
  id: string;
  bg: string;
  text: string;
  stripe: string;
  border: string;
  darkBg: string;
  darkText: string;
  darkStripe: string;
  darkBorder: string;
}

export interface NoteTagContext {
  title?: string;
  plainText?: string;
  tags?: string[];
}

/**
 * 12 harmonious, accessible palettes so tags look distinct across light & dark themes
 * instead of collapsing onto 2-3 repeating colors.
 */
export const TAG_PALETTES: TagColorConfig[] = [
  {
    id: 'indigo',
    bg: '#E8EEFF',
    text: '#2B4ACB',
    stripe: '#4F46E5',
    border: '#C7D6FE',
    darkBg: '#1E2547',
    darkText: '#A5B4FC',
    darkStripe: '#818CF8',
    darkBorder: '#313D72',
  },
  {
    id: 'emerald',
    bg: '#DFF7EC',
    text: '#0E6B47',
    stripe: '#10B981',
    border: '#B4EBD1',
    darkBg: '#122E24',
    darkText: '#6EE7B7',
    darkStripe: '#34D399',
    darkBorder: '#1D4B3A',
  },
  {
    id: 'coral',
    bg: '#FDE9E1',
    text: '#9E3E22',
    stripe: '#E25B36',
    border: '#F9CFC0',
    darkBg: '#3A1F18',
    darkText: '#FDA98D',
    darkStripe: '#F97352',
    darkBorder: '#5C2F24',
  },
  {
    id: 'violet',
    bg: '#F1E8FF',
    text: '#6728B5',
    stripe: '#8B5CF6',
    border: '#DEC9FE',
    darkBg: '#2A1C46',
    darkText: '#C4B5FD',
    darkStripe: '#A78BFA',
    darkBorder: '#432D6F',
  },
  {
    id: 'amber',
    bg: '#FEF2D6',
    text: '#8F5608',
    stripe: '#D97706',
    border: '#FBE0A2',
    darkBg: '#362711',
    darkText: '#FCD34D',
    darkStripe: '#FBBF24',
    darkBorder: '#573F1A',
  },
  {
    id: 'teal',
    bg: '#DCF6F3',
    text: '#0F6660',
    stripe: '#0D9488',
    border: '#ADE9E2',
    darkBg: '#12312F',
    darkText: '#5EEAD4',
    darkStripe: '#2DD4BF',
    darkBorder: '#1C4D4A',
  },
  {
    id: 'rose',
    bg: '#FFE6EE',
    text: '#A61B4D',
    stripe: '#E11D48',
    border: '#FFC4D6',
    darkBg: '#3B1624',
    darkText: '#FDA4AF',
    darkStripe: '#FB7185',
    darkBorder: '#602239',
  },
  {
    id: 'sky',
    bg: '#E0F2FE',
    text: '#0A5985',
    stripe: '#0284C7',
    border: '#B8E3FC',
    darkBg: '#122B3D',
    darkText: '#7DD3FC',
    darkStripe: '#38BDF8',
    darkBorder: '#1D4461',
  },
  {
    id: 'fuchsia',
    bg: '#FAE8FF',
    text: '#86198F',
    stripe: '#C026D3',
    border: '#F2C6FE',
    darkBg: '#35173E',
    darkText: '#F0ABFC',
    darkStripe: '#E879F9',
    darkBorder: '#572466',
  },
  {
    id: 'lime',
    bg: '#ECF7D8',
    text: '#3F6612',
    stripe: '#65A30D',
    border: '#D2EBAB',
    darkBg: '#223114',
    darkText: '#BEF264',
    darkStripe: '#A3E635',
    darkBorder: '#364F1F',
  },
  {
    id: 'gold',
    bg: '#FCF4CE',
    text: '#7A5B06',
    stripe: '#CA8A04',
    border: '#F5E493',
    darkBg: '#322A0E',
    darkText: '#FDE047',
    darkStripe: '#FACC15',
    darkBorder: '#4F4216',
  },
  {
    id: 'slate',
    bg: '#E8EEF5',
    text: '#334866',
    stripe: '#475569',
    border: '#CBD7E6',
    darkBg: '#1F2937',
    darkText: '#CBD5E1',
    darkStripe: '#94A3B8',
    darkBorder: '#334155',
  },
];

const SEMANTIC_RULES: { keywords: string[]; paletteId: string }[] = [
  {
    keywords: ['work', 'project', 'meeting', 'office', 'client', 'sprint', 'roadmap', 'code', 'dev', 'engineering', 'api', 'launch', 'build', 'career'],
    paletteId: 'indigo',
  },
  {
    keywords: ['welcome', 'start', 'onboarding', 'calm', 'mind', 'mindful', 'breath', 'peace', 'wellness', 'meditation', 'health', 'nature'],
    paletteId: 'emerald',
  },
  {
    keywords: ['personal', 'life', 'family', 'home', 'journal', 'diary', 'reflection', 'feeling', 'gratitude', 'morning', 'evening'],
    paletteId: 'coral',
  },
  {
    keywords: ['books', 'book', 'reading', 'read', 'study', 'learn', 'course', 'research', 'lecture', 'notes', 'summary', 'philosophy'],
    paletteId: 'violet',
  },
  {
    keywords: ['guide', 'howto', 'manual', 'docs', 'reference', 'wiki', 'tips', 'faq', 'tutorial', 'help'],
    paletteId: 'amber',
  },
  {
    keywords: ['travel', 'trip', 'vacation', 'flight', 'explore', 'map', 'city', 'beach', 'adventure', 'hotel', 'itinerary'],
    paletteId: 'teal',
  },
  {
    keywords: ['urgent', 'important', 'todo', 'task', 'priority', 'deadline', 'bug', 'fix', 'alert', 'review'],
    paletteId: 'rose',
  },
  {
    keywords: ['finance', 'money', 'budget', 'invoice', 'tax', 'bank', 'invest', 'savings', 'receipt', 'cloud', 'tech'],
    paletteId: 'sky',
  },
  {
    keywords: ['music', 'art', 'design', 'ui', 'ux', 'photo', 'video', 'film', 'podcast', 'creative', 'sketch'],
    paletteId: 'fuchsia',
  },
  {
    keywords: ['fitness', 'gym', 'workout', 'run', 'food', 'recipe', 'cook', 'diet', 'matcha', 'habit', 'routine'],
    paletteId: 'lime',
  },
  {
    keywords: ['idea', 'ideas', 'brainstorm', 'spark', 'concept', 'dream', 'vision', 'goal', 'goals', 'highlight'],
    paletteId: 'gold',
  },
  {
    keywords: ['archive', 'log', 'changelog', 'draft', 'backup', 'system', 'misc', 'config'],
    paletteId: 'slate',
  },
];

function findPaletteById(id: string): TagColorConfig {
  return TAG_PALETTES.find((p) => p.id === id) || TAG_PALETTES[0];
}

function hashString(input: string): number {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return Math.abs(hash);
}

/**
 * Infers a contextual palette index from note title + body when a custom tag doesn't match a direct keyword.
 */
function inferContextPaletteIndex(context?: NoteTagContext): number | null {
  if (!context) return null;
  const corpus = `${context.title || ''} ${context.plainText || ''}`.toLowerCase();
  if (!corpus.trim()) return null;

  for (const rule of SEMANTIC_RULES) {
    if (rule.keywords.some((kw) => new RegExp(`\\b${kw}\\b`, 'i').test(corpus))) {
      const idx = TAG_PALETTES.findIndex((p) => p.id === rule.paletteId);
      if (idx >= 0) return idx;
    }
  }
  return null;
}

/**
 * Normalizes a tag string consistently across the app.
 */
export function normalizeTag(rawTag: string): string {
  return rawTag.replace(/^#/, '').trim().toLowerCase();
}

/**
 * Resolves a single tag's color deterministically using:
 * 1) Direct semantic meaning of the tag (`work`, `guide`, `welcome`, `travel`, `ideas`, etc.)
 * 2) Note content context (offset + distinct dispersion so generic tags reflect the note's domain)
 * 3) Rich 12-palette FNV hash fallback avoiding repetitive 2-3 color clustering.
 */
export function getContextualTagStyle(
  rawTag: string,
  context?: NoteTagContext,
  usedPaletteIds?: Set<string>
): TagColorConfig {
  const key = normalizeTag(rawTag);
  if (!key) return TAG_PALETTES[0];

  // 1. Direct or partial semantic tag match
  for (const rule of SEMANTIC_RULES) {
    if (rule.keywords.some((kw) => key === kw || key.includes(kw))) {
      const candidate = findPaletteById(rule.paletteId);
      if (!usedPaletteIds || !usedPaletteIds.has(candidate.id)) {
        usedPaletteIds?.add(candidate.id);
        return candidate;
      }
    }
  }

  // 2. Context-aware base index (shifts by note's topic when available) + FNV hash of tag
  const contextIdx = inferContextPaletteIndex(context);
  const tagHash = hashString(key);
  const startIdx =
    contextIdx !== null
      ? (contextIdx + (tagHash % (TAG_PALETTES.length - 1)) + 1) % TAG_PALETTES.length
      : tagHash % TAG_PALETTES.length;

  // 3. Ensure sibling tags in the same note pick distinct palettes whenever possible
  for (let offset = 0; offset < TAG_PALETTES.length; offset++) {
    const candidate = TAG_PALETTES[(startIdx + offset) % TAG_PALETTES.length];
    if (!usedPaletteIds || !usedPaletteIds.has(candidate.id)) {
      usedPaletteIds?.add(candidate.id);
      return candidate;
    }
  }

  return TAG_PALETTES[startIdx];
}

/**
 * Resolves styles for all tags on a note together so every tag badge on the same note
 * gets a unique, context-harmonized color with zero duplicate colors.
 */
export function getNoteTagStyles(
  tags: string[] | undefined,
  context?: NoteTagContext
): Array<{ tag: string; style: TagColorConfig }> {
  if (!tags || tags.length === 0) return [];
  const usedIds = new Set<string>();
  const seenTags = new Set<string>();
  const result: Array<{ tag: string; style: TagColorConfig }> = [];

  for (const raw of tags) {
    const clean = normalizeTag(raw);
    if (!clean || seenTags.has(clean)) continue;
    seenTags.add(clean);
    result.push({
      tag: clean,
      style: getContextualTagStyle(clean, context, usedIds),
    });
  }

  return result;
}

/**
 * Builds a deterministic, contextual color map for a list of workspace tags using each tag's
 * associated note title & content, while preventing duplicate color assignments across visible tags.
 */
export function buildTagStyleMap(
  notes: Array<{ isDeleted?: boolean; title?: string; plainText?: string; tags?: string[] }>,
  availableTags: string[]
): Record<string, TagColorConfig> {
  const usedIds = new Set<string>();
  const map: Record<string, TagColorConfig> = {};

  for (const rawTag of availableTags) {
    const clean = normalizeTag(rawTag);
    if (!clean || map[clean]) continue;

    // Aggregate note context for notes carrying this tag
    const matchingNotes = notes.filter(
      (n) =>
        !n.isDeleted &&
        Array.isArray(n.tags) &&
        n.tags.some((t) => normalizeTag(t) === clean)
    );

    const context: NoteTagContext | undefined =
      matchingNotes.length > 0
        ? {
            title: matchingNotes.map((n) => n.title || '').join(' '),
            plainText: matchingNotes
              .map((n) => (n.plainText || '').slice(0, 140))
              .join(' '),
            tags: [clean],
          }
        : undefined;

    map[clean] = getContextualTagStyle(clean, context, usedIds);
  }

  return map;
}
