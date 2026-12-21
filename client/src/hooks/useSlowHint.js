import { useEffect, useState } from 'react';

/**
 * True once `active` has been true for `delay` ms. Used to say "the server is starting up"
 * when loading takes unusually long (the free hosting plan puts the server to sleep when it is quiet).
 */
export const useSlowHint = (active, delay = 4000) => {
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    if (!active) return undefined;
    const timer = setTimeout(() => setSlow(true), delay);
    return () => {
      clearTimeout(timer);
      setSlow(false);
    };
  }, [active, delay]);
  return slow;
};
