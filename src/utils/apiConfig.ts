// Dynamic API URL resolver ensuring AI features work on Vercel, custom domains, AI Studio, and Android APKs
export const PRODUCTION_BACKEND_URL =
  'https://ais-dev-bulpuxeluk7awhbes3qmgi-24420755510.asia-southeast1.run.app';

export function getApiUrl(endpoint: string): string {
  const cleanEndpoint = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;

  const customBase = (import.meta as any).env?.VITE_API_BASE_URL;
  if (typeof customBase === 'string' && customBase.trim()) {
    return `${customBase.replace(/\/$/, '')}${cleanEndpoint}`;
  }

  // On any standard web origin (Vercel, custom domain, localhost, AI Studio preview), use same-origin /api
  if (
    typeof window !== 'undefined' &&
    (window.location.protocol === 'https:' || window.location.protocol === 'http:')
  ) {
    return cleanEndpoint;
  }

  // Fallback for packaged Android APK WebViews (file://, capacitor://, ionic://)
  return `${PRODUCTION_BACKEND_URL}${cleanEndpoint}`;
}
