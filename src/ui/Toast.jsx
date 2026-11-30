import { useEffect, useState } from 'react';
import { useGame, useUI } from '../game/store';
import { JOURNAL } from '../game/rooms';

/** A short, quiet notice at the top of the screen (auto-hides). */
export function Toast() {
  const msg = useUI((s) => s.toastMsg);
  const [shown, setShown] = useState(null);
  useEffect(() => {
    if (!msg) return;
    setShown(msg);
    const t = setTimeout(() => setShown(null), 6000);
    return () => clearTimeout(t);
  }, [msg]);
  if (!shown) return null;
  return (
    <div className="toast" role="status" key={shown.key} onClick={() => setShown(null)}>
      {shown.text}
    </div>
  );
}

/** "נוסף ליומן המשימה" – the same short confirmation for every clue, in every room. Only for new clues. */
export function ClueNote() {
  const note = useUI((s) => s.clueNote);
  const tipDone = useGame((s) => s.journalTipDone); // the very first clue gets the bigger "נשמר ביומן!" pointer instead
  const [shown, setShown] = useState(null);
  useEffect(() => {
    if (!note) return undefined;
    setShown(note);
    const t = setTimeout(() => setShown(null), 3200);
    return () => clearTimeout(t);
  }, [note]);
  if (!shown || !tipDone) return null;
  const title = shown.ids.map((id) => JOURNAL[id]?.title).filter(Boolean).join(' · ');
  return (
    <button type="button" className="clue-note" role="status" key={shown.key}
      onClick={() => { setShown(null); useUI.getState().setJournalOpen(true); }}>
      <span className="cn-check" aria-hidden="true">✓</span>
      <span><b>נוסף ליומן המשימה</b>{title && <small>{title}</small>}</span>
    </button>
  );
}
