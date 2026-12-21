/**
 * Cloudflare Web Analytics: free, no cookies, no personal data (visitors, page views, top pages, countries, devices).
 *
 * It only runs in the live site and only when a token is set, so nothing is sent from your own computer.
 * To switch it on: Cloudflare dashboard > Analytics & Logs > Web Analytics > Add a site, copy the token from the snippet
 * (the long code in data-cf-beacon='{"token": "..."}'), and set it as VITE_CF_BEACON_TOKEN in the project's build variables
 * (or put it in the line below). The security headers (public/_headers) already allow Cloudflare's address.
 */
const BEACON_TOKEN = import.meta.env.VITE_CF_BEACON_TOKEN || '';

export const initAnalytics = () => {
  if (!import.meta.env.PROD || !BEACON_TOKEN) return;
  const script = document.createElement('script');
  script.defer = true;
  script.src = 'https://static.cloudflareinsights.com/beacon.min.js';
  script.setAttribute('data-cf-beacon', JSON.stringify({ token: BEACON_TOKEN }));
  document.head.appendChild(script);
};
