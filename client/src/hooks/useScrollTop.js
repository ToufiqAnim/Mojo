import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

// Go to the top of a new page, or to the section named in the link (e.g. /#how-it-works).
// A section on a page that is still loading may not exist yet, so it is looked for for up to 2 seconds.
export const useScrollTop = () => {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (!hash) {
      window.scrollTo(0, 0);
      return undefined;
    }
    const id = decodeURIComponent(hash.slice(1));
    let tries = 0;
    const timer = setInterval(() => {
      const el = document.getElementById(id);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        clearInterval(timer);
      } else if (++tries > 20) {
        clearInterval(timer);
      }
    }, 100);
    return () => clearInterval(timer);
  }, [pathname, hash]);
};
