import { useCallback, useEffect, useState } from 'react';

/**
 * Load data when `deps` change and expose { data, loading, error, reload, setData }.
 *
 * `loading` is DERIVED ("the data we hold is not for the current deps yet") instead of being
 * switched on inside the effect, so no state is set synchronously while an effect runs.
 * `reload()` fetches again with the same deps (e.g. after saving or deleting something).
 * While reloading, `data` still holds the previous result.
 */
export const useAsyncData = (load, deps = []) => {
  const [state, setState] = useState({ key: null, data: undefined, error: null });
  const [version, setVersion] = useState(0);
  const key = JSON.stringify([...deps, version]);

  useEffect(() => {
    let cancelled = false;
    Promise.resolve()
      .then(() => load())
      .then((data) => { if (!cancelled) setState({ key, data, error: null }); })
      .catch((error) => { if (!cancelled) setState({ key, data: undefined, error }); });
    return () => { cancelled = true; };
    // `load` is intentionally not a dependency: it closes over `deps`, which are what `key` is made from
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const reload = useCallback(() => setVersion((v) => v + 1), []);
  const setData = useCallback(
    (updater) => setState((s) => ({ ...s, data: typeof updater === 'function' ? updater(s.data) : updater })),
    []
  );

  return { data: state.data, error: state.error, loading: state.key !== key, reload, setData };
};
