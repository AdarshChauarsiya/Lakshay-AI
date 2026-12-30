// Minimal stale-while-revalidate cache for GET requests.
// Revisiting a page renders instantly from cache, then refreshes in the background.
// Concurrent requests for the same key are de-duplicated. Any write marks the cache stale.
import { useCallback, useEffect, useSyncExternalStore } from 'react';
import { api, setMutationListener } from './api';

const store = new Map(); // key -> { data, error, promise, fetchedAt }
const listeners = new Set();
const emit = () => listeners.forEach((l) => l());
let version = 0;

function fetchKey(key) {
  const entry = store.get(key) || {};
  if (entry.promise) return entry.promise;
  const promise = api
    .get(key)
    .then(({ data }) => store.set(key, { data, fetchedAt: Date.now() }))
    .catch((error) => store.set(key, { ...store.get(key), error, promise: null }))
    .finally(() => {
      version += 1;
      emit();
    });
  store.set(key, { ...entry, promise });
  return promise;
}

export const prefetch = (key) => {
  if (!store.get(key)?.data) fetchKey(key);
};

export const invalidate = (prefix = '') => {
  for (const [k, v] of store) if (k.startsWith(prefix)) store.set(k, { ...v, fetchedAt: 0 });
};

/** Writes to a resource mark related cached reads stale (next mount revalidates). */
setMutationListener(() => invalidate());

const subscribe = (l) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

export function useApi(key, { maxAge = 0 } = {}) {
  useSyncExternalStore(subscribe, () => version);
  const entry = key ? store.get(key) : undefined;

  useEffect(() => {
    if (!key) return;
    const e = store.get(key);
    if (!e?.data || Date.now() - (e.fetchedAt || 0) > maxAge) fetchKey(key);
  }, [key, maxAge]);

  const mutate = useCallback(
    (updater) => {
      const cur = store.get(key);
      store.set(key, { ...cur, data: typeof updater === 'function' ? updater(cur?.data) : updater });
      version += 1;
      emit();
    },
    [key],
  );
  const reload = useCallback(() => fetchKey(key), [key]);

  return { data: entry?.data, error: entry?.error, loading: !entry?.data && !entry?.error, mutate, reload };
}

export const clearApiCache = () => {
  store.clear();
  version += 1;
  emit();
};

