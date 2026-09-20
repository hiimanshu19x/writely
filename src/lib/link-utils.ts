/**
 * Helper utilities for robust hyperlink management and navigation across web and mobile browsers.
 */

export function normalizeUrl(rawUrl: string): string {
  if (!rawUrl) return '';
  let finalUrl = rawUrl.trim();
  if (!/^https?:\/\//i.test(finalUrl) && !/^mailto:/i.test(finalUrl)) {
    finalUrl = `https://${finalUrl}`;
  }
  return finalUrl;
}

export function openExternalLink(rawUrl: string): boolean {
  if (typeof window === 'undefined' || !rawUrl) return false;
  const url = normalizeUrl(rawUrl);
  if (!url) return false;

  // Primary method: Create and click an authentic DOM anchor element.
  // This avoids popup blockers on Chrome, Safari, Firefox, iOS, and Android.
  try {
    const a = document.createElement('a');
    a.href = url;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      if (document.body.contains(a)) {
        document.body.removeChild(a);
      }
    }, 200);
    return true;
  } catch (err) {
    // Fallback: window.open
    try {
      const win = window.open(url, '_blank', 'noopener,noreferrer');
      if (win) {
        win.focus();
        return true;
      }
    } catch {
      // Last resort fallback
      window.location.href = url;
      return true;
    }
  }
  return false;
}
