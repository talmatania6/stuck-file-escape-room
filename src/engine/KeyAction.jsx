import { useEffect } from 'react';
import { create } from 'zustand';
import { useUI } from '../game/store';
import { usePointer } from '../game/settings';

/**
 * Keyboard use: Enter (or E) does what a click would do on the thing in front of you.
 * Two sources fill the slot: the object under the cursor / crosshair (any Interactable),
 * and in the hall, the door you are standing at. The hovered object wins.
 */
export const useKeyAction = create((set) => ({
  hover: null, // { label, run }
  near: null, // { label, run } – e.g. the closest hall door
  setHover: (hover) => set({ hover }),
  setNear: (near) => set((s) => (s.near?.label === near?.label && Boolean(s.near) === Boolean(near) ? s : { near })),
}));

const typing = (e) => /^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName) || e.target?.isContentEditable;

/** Global key listener + the small on-screen prompt. Mount once per 3D screen. */
export function KeyActionPrompt() {
  const hover = useKeyAction((s) => s.hover);
  const near = useKeyAction((s) => s.near);
  const busy = useUI((s) => Boolean(s.overlay) || s.helpOpen || s.journalOpen || s.successOpen || s.fading || s.hintOpen || s.videoOpen || s.videoOffer);
  const settings = usePointer((s) => s.settingsOpen);
  const act = hover || near;

  useEffect(() => {
    const onKey = (e) => {
      if (e.code !== 'KeyE' && e.code !== 'Enter' && e.code !== 'NumpadEnter') return;
      if (typing(e) || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      // a focused button already reacts to Enter on its own
      if (e.code !== 'KeyE' && e.target?.tagName === 'BUTTON') return;
      const ui = useUI.getState();
      if (ui.overlay || ui.helpOpen || ui.journalOpen || ui.successOpen || ui.fading || ui.videoOpen || ui.videoOffer || usePointer.getState().settingsOpen) return;
      const k = useKeyAction.getState();
      const a = k.hover || k.near;
      if (!a) return;
      e.preventDefault();
      a.run();
    };
    // a HUD button clicked with the mouse keeps the focus, and Enter would press it again
    // instead of going through the door: let go of that focus right after the click
    const onUp = (e) => {
      const b = e.target?.closest?.('.hud button, .standpoints button');
      if (b) setTimeout(() => { if (document.activeElement === b) b.blur(); }, 0);
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('pointerup', onUp);
    return () => { window.removeEventListener('keydown', onKey); window.removeEventListener('pointerup', onUp); };
  }, []);

  useEffect(() => () => useKeyAction.setState({ hover: null, near: null }), []);

  if (!act || busy || settings) return null;
  return (
    <div className="key-prompt" role="status">
      <kbd>Enter</kbd>
      <span>{act.label}</span>
    </div>
  );
}
