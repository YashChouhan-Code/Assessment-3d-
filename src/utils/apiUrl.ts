const API_BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/+$/, '');

/**
 * Resolves a backend API or static upload path.
 * In Vite dev mode (port 5173), relative paths go through Vite's dev proxy.
 * In production split-origin deployments, prefixes VITE_API_BASE_URL.
 */
export function resolveApiUrl(path: string): string {
  if (!path) return path;
  if (path.startsWith('http://') || path.startsWith('https://') || path.startsWith('data:')) {
    return path;
  }
  const normalized = path.startsWith('/') ? path : `/${path}`;
  if (!API_BASE) return normalized;
  if (typeof window !== 'undefined' && window.location.port === '5173') {
    return normalized;
  }
  return `${API_BASE}${normalized}`;
}
