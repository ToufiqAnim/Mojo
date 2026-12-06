// A tiny browser cache for PUBLIC data that rarely changes (site settings, categories).
// Pages show the saved copy at once and then fetch fresh data in the background, so visitors never wait
// for the server to wake up just to see the phone number or the category list. Never store anything private here.
// Storage can be blocked or full (private mode), so every call is wrapped and simply does nothing on failure.
const PREFIX = 'mojo:cache:v1:';
const MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000; // ignore anything older than a week

export const readCache = (key) => {
  try {
    const raw = localStorage.getItem(PREFIX + key);
    if (!raw) return null;
    const { value, at } = JSON.parse(raw);
    return Date.now() - at < MAX_AGE_MS ? value : null;
  } catch {
    return null;
  }
};

export const writeCache = (key, value) => {
  try {
    if (value === null || value === undefined) localStorage.removeItem(PREFIX + key);
    else localStorage.setItem(PREFIX + key, JSON.stringify({ value, at: Date.now() }));
  } catch {
    // storage unavailable: the site still works, it just fetches every time
  }
};
