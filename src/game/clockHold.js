// The 30-minute clock stops while the team is reading an explanation or watching a video.
// Several things can hold it at once (a tour step over an open video, say): it runs again
// only when the last one lets go.
import { useEffect, useId } from 'react';
import { useGame } from './store';

const holds = new Set();

export function holdClock(id, on) {
  if (on) holds.add(id);
  else holds.delete(id);
  const g = useGame.getState();
  if (holds.size) g.pauseClock();
  else g.resumeClock();
}

/** Stops the clock for as long as `active` is true and the component is on screen. */
export function useClockHold(active) {
  const id = useId();
  useEffect(() => {
    if (!active) return undefined;
    holdClock(id, true);
    return () => holdClock(id, false);
  }, [active, id]);
}
