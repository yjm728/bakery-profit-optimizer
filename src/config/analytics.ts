/**
 * Lightweight optional free analytics loader.
 * Set VITE_CLARITY_PROJECT_ID or VITE_CF_WEB_ANALYTICS_TOKEN in Cloudflare Pages
 * Environment Variables to enable tracking with zero code changes.
 */
export function initAnalytics(): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;

  const clarityId = import.meta.env.VITE_CLARITY_PROJECT_ID as string | undefined;
  if (clarityId && clarityId.trim().length > 3) {
    const w = window as unknown as Record<string, unknown>;
    w.clarity =
      w.clarity ||
      function (...args: unknown[]) {
        const fn = w.clarity as { q?: unknown[] };
        fn.q = fn.q || [];
        fn.q.push(args);
      };
    const s = document.createElement('script');
    s.async = true;
    s.src = `https://www.clarity.ms/tag/${encodeURIComponent(clarityId.trim())}`;
    document.head.appendChild(s);
  }

  const cfToken = import.meta.env.VITE_CF_WEB_ANALYTICS_TOKEN as string | undefined;
  if (cfToken && cfToken.trim().length > 5) {
    const s = document.createElement('script');
    s.defer = true;
    s.src = 'https://static.cloudflareinsights.com/beacon.min.js';
    s.setAttribute('data-cf-beacon', JSON.stringify({ token: cfToken.trim() }));
    document.head.appendChild(s);
  }
}
