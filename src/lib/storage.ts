import { ThemeId, FontFamilyId, FontSizeId } from '@/types/note';

const KEYS = {
  THEME: 'writely_theme',
  FONT_FAMILY: 'writely_font_family',
  FONT_SIZE: 'writely_font_size',
  SIDEBAR_OPEN: 'writely_sidebar_open',
  LAST_NOTE_ID: 'writely_last_note_id',
} as const;

export const DEFAULT_THEME: ThemeId = 'paper';
export const DEFAULT_FONT: FontFamilyId = 'sans-sfpro';
export const DEFAULT_FONT_SIZE: FontSizeId = 'base';

export const VALID_THEMES: ThemeId[] = [
  'paper',
  'light',
  'dark',
  'midnight',
  'nordic',
  'matcha',
  'rosewater',
  'oled',
];

export const VALID_FONTS: FontFamilyId[] = [
  'sans-sfpro',
  'sans-inter',
  'sans-geist',
  'sans-jakarta',
  'serif-georgia',
  'serif-sourceserif',
  'serif-newsreader',
  'serif-garamond',
  'serif-lora',
  'mono-jetbrains',
  'mono-ibmplex',
];

export const THEME_FAVICON_COLORS: Record<ThemeId, { bg: string; fg: string }> = {
  paper: { bg: '#FAF6EE', fg: '#9C5B2B' },
  light: { bg: '#FFFFFF', fg: '#2563EB' },
  dark: { bg: '#18181B', fg: '#60A5FA' },
  midnight: { bg: '#0B0F19', fg: '#38BDF8' },
  nordic: { bg: '#2E3440', fg: '#88C0D0' },
  matcha: { bg: '#ECF1EC', fg: '#2E6B47' },
  rosewater: { bg: '#F3EBEB', fg: '#9E4D60' },
  oled: { bg: '#000000', fg: '#FFFFFF' },
};

export function buildThemeFaviconSvg(theme: ThemeId): string {
  const colors = THEME_FAVICON_COLORS[theme] || THEME_FAVICON_COLORS.paper;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect x="1" y="1" width="62" height="62" rx="16" fill="${colors.bg}" stroke="${colors.fg}" stroke-opacity="0.18" stroke-width="2"/><g transform="translate(39 24) rotate(32)" fill="${colors.fg}"><rect x="-3" y="-14" width="6" height="17" rx="2.5"/><path d="M-2.2 5 L-3.8 10 L-0.4 17 L0.4 17 L3.8 10 L2.2 5 Z"/></g><path d="M12 49 C17 41 26 39 29 42 C31 44 25 48 28 50 C31 52 36 49 38 45" stroke="${colors.fg}" stroke-width="2.6" stroke-linecap="round" fill="none"/></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

function buildThemeFaviconPng(theme: ThemeId): string | null {
  if (typeof document === 'undefined') return null;
  try {
    const canvas = document.createElement('canvas');
    canvas.width = 64;
    canvas.height = 64;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    const colors = THEME_FAVICON_COLORS[theme] || THEME_FAVICON_COLORS.paper;

    // Rounded squircle tile
    const x = 1, y = 1, w = 62, h = 62, r = 16;
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
    ctx.fillStyle = colors.bg;
    ctx.fill();

    // Subtle border for visibility on matching light/dark browser tabs
    ctx.save();
    ctx.globalAlpha = 0.18;
    ctx.strokeStyle = colors.fg;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();

    // Tilted Fountain Pen Silhouette
    ctx.save();
    ctx.translate(39, 24);
    ctx.rotate((32 * Math.PI) / 180);
    ctx.fillStyle = colors.fg;
    ctx.beginPath();
    if (typeof ctx.roundRect === 'function') {
      ctx.roundRect(-3, -14, 6, 17, 2.5);
    } else {
      ctx.rect(-3, -14, 6, 17);
    }
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-2.2, 5);
    ctx.lineTo(-3.8, 10);
    ctx.lineTo(0, 17.5);
    ctx.lineTo(3.8, 10);
    ctx.lineTo(2.2, 5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Calligraphic Ink Swash
    ctx.beginPath();
    ctx.moveTo(12, 49);
    ctx.bezierCurveTo(17, 41, 26, 39, 29, 42);
    ctx.bezierCurveTo(31, 44, 25, 48, 28, 50);
    ctx.bezierCurveTo(31, 52, 36, 49, 38, 45);
    ctx.strokeStyle = colors.fg;
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    ctx.stroke();

    return canvas.toDataURL('image/png');
  } catch {
    return null;
  }
}

export function updateThemeFavicon(theme: ThemeId): void {
  if (typeof document === 'undefined') return;
  const svgUrl = buildThemeFaviconSvg(theme);
  const pngUrl = buildThemeFaviconPng(theme);

  // Never match apple-touch-icon; only target standard icon links
  const iconLinks = Array.from(
    document.querySelectorAll<HTMLLinkElement>("link[rel='icon'], link[rel='shortcut icon']")
  );

  let hasSvgLink = false;
  let hasPngLink = false;

  for (const link of iconLinks) {
    if (link.type === 'image/svg+xml' || link.href.endsWith('.svg') || link.href.startsWith('data:image/svg+xml')) {
      link.type = 'image/svg+xml';
      link.href = svgUrl;
      hasSvgLink = true;
    } else if (pngUrl) {
      link.type = 'image/png';
      link.setAttribute('sizes', '64x64');
      link.href = pngUrl;
      hasPngLink = true;
    } else {
      link.type = 'image/svg+xml';
      link.removeAttribute('sizes');
      link.href = svgUrl;
      hasSvgLink = true;
    }
  }

  if (!hasSvgLink) {
    const svgLink = document.createElement('link');
    svgLink.rel = 'icon';
    svgLink.type = 'image/svg+xml';
    svgLink.href = svgUrl;
    document.head.appendChild(svgLink);
  }

  if (pngUrl && !hasPngLink) {
    const pngLink = document.createElement('link');
    pngLink.rel = 'icon';
    pngLink.type = 'image/png';
    pngLink.setAttribute('sizes', '64x64');
    pngLink.href = pngUrl;
    document.head.appendChild(pngLink);
  }
}

export function getStoredTheme(): ThemeId {
  if (typeof window === 'undefined') return DEFAULT_THEME;
  const val = localStorage.getItem(KEYS.THEME) as ThemeId;
  if (val && VALID_THEMES.includes(val)) {
    return val;
  }
  return DEFAULT_THEME;
}

export function setStoredTheme(theme: ThemeId): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(KEYS.THEME, theme);
  document.documentElement.setAttribute('data-theme', theme);
  updateThemeFavicon(theme);
}

export function getStoredFont(): FontFamilyId {
  if (typeof window === 'undefined') return DEFAULT_FONT;
  const val = localStorage.getItem(KEYS.FONT_FAMILY) as FontFamilyId;
  if (val && VALID_FONTS.includes(val)) {
    return val;
  }
  return DEFAULT_FONT;
}

export function setStoredFont(font: FontFamilyId): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(KEYS.FONT_FAMILY, font);
  document.documentElement.setAttribute('data-font', font);
}

export function getStoredFontSize(): FontSizeId {
  if (typeof window === 'undefined') return DEFAULT_FONT_SIZE;
  const val = localStorage.getItem(KEYS.FONT_SIZE) as FontSizeId;
  if (val && ['sm', 'base', 'lg'].includes(val)) {
    return val;
  }
  return DEFAULT_FONT_SIZE;
}

export function setStoredFontSize(size: FontSizeId): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(KEYS.FONT_SIZE, size);
  document.documentElement.setAttribute('data-font-size', size);
}

export function getStoredSidebarOpen(): boolean {
  if (typeof window === 'undefined') return true;
  const val = localStorage.getItem(KEYS.SIDEBAR_OPEN);
  return val !== null ? val === 'true' : true;
}

export function setStoredSidebarOpen(open: boolean): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(KEYS.SIDEBAR_OPEN, String(open));
}

export function getStoredLastNoteId(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem(KEYS.LAST_NOTE_ID);
}

export function setStoredLastNoteId(id: string): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(KEYS.LAST_NOTE_ID, id);
}

/**
 * Requests the browser to mark storage as persistent (cannot be automatically evicted)
 */
export async function enablePersistentStorage(): Promise<boolean> {
  if (typeof window === 'undefined' || !navigator.storage || !navigator.storage.persist) {
    return false;
  }
  try {
    const isPersisted = await navigator.storage.persisted();
    if (!isPersisted) {
      return await navigator.storage.persist();
    }
    return true;
  } catch {
    return false;
  }
}
