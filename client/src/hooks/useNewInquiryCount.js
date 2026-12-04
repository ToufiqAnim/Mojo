import { useCallback, useEffect, useState } from 'react';
import { inquiryApi } from '@/api/inquiryApi';

const POLL_MS = 60_000;

/**
 * How many inquiries are still "new" (for the admin menu badge).
 * Refreshes every minute while the tab is visible, when the tab regains focus,
 * and straight away when the inquiries page changes something
 * (it dispatches a window "inquiries:changed" event).
 */
export const useNewInquiryCount = (enabled = true) => {
  const [count, setCount] = useState(0);

  const refresh = useCallback(async () => {
    try {
      const res = await inquiryApi.getNewCount();
      setCount(res.data.count);
    } catch {
      // keep the last known value; the badge is a convenience, not critical
    }
  }, []);

  useEffect(() => {
    if (!enabled) return undefined; // e.g. visitors and customers never ask for the admin count
    refresh(); // eslint-disable-line react-hooks/set-state-in-effect -- state is set after the request finishes
    const timer = setInterval(() => {
      if (document.visibilityState === 'visible') refresh();
    }, POLL_MS);
    window.addEventListener('focus', refresh);
    window.addEventListener('inquiries:changed', refresh);
    return () => {
      clearInterval(timer);
      window.removeEventListener('focus', refresh);
      window.removeEventListener('inquiries:changed', refresh);
    };
  }, [refresh, enabled]);

  return enabled ? count : 0;
};
