import { useEffect, useState } from 'react';

/**
 * Every room module exports { Scene, Overlays, standpoints }. Room 8 is the "layer 8" control room.
 * Rooms are loaded on demand (each is its own chunk), so the first screen loads faster and a
 * room's code is only fetched when the team walks in. The next room is prefetched from the hub.
 */
const LOADERS = {
  1: () => import('./room1'),
  2: () => import('./room2/index.jsx'),
  3: () => import('./room3/index.jsx'),
  4: () => import('./room4/index.jsx'),
  5: () => import('./room5/index.jsx'),
  6: () => import('./room6/index.jsx'),
  7: () => import('./room7/index.jsx'),
  8: () => import('./room8/index.jsx'),
};
const cache = {};

export function loadRoom(n) {
  if (cache[n]) return Promise.resolve(cache[n]);
  const load = LOADERS[n];
  if (!load) return Promise.resolve(null);
  return load().then((m) => (cache[n] = m));
}

/** Fetch a room's code ahead of time (errors are ignored – the room screen retries). */
export function preloadRoom(n) {
  loadRoom(n).catch(() => {});
}

/** The room module: undefined while loading, null if there is no such room. */
export function useRoomModule(n) {
  const [mod, setMod] = useState(() => cache[n]);
  useEffect(() => {
    let alive = true;
    if (cache[n]) { setMod(cache[n]); return undefined; }
    setMod(undefined);
    loadRoom(n).then((m) => alive && setMod(m || null)).catch(() => alive && setMod(null));
    return () => { alive = false; };
  }, [n]);
  return mod;
}
