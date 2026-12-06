import { useEffect, useState } from 'react';
import { categoryApi } from '@/api/categoryApi';
import { readCache, writeCache } from '@/utils/localCache';

/**
 * The public category list. Shows the copy saved on the last visit straight away and refreshes it in the background.
 * Returns { categories, loaded } where `loaded` is true once we have either a saved copy or a fresh answer.
 */
export const useCachedCategories = () => {
  const [state, setState] = useState(() => {
    const saved = readCache('categories');
    return { categories: saved || [], loaded: Boolean(saved) };
  });

  useEffect(() => {
    let cancelled = false;
    categoryApi
      .getAll()
      .then((res) => {
        const categories = res.data?.categories || [];
        writeCache('categories', categories);
        if (!cancelled) setState({ categories, loaded: true });
      })
      .catch(() => {
        if (!cancelled) setState((s) => ({ ...s, loaded: true }));
      });
    return () => { cancelled = true; };
  }, []);

  return state;
};
