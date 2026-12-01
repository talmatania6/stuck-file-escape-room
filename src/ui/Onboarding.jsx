import { useEffect } from 'react';
import { useGame, useUI } from '../game/store';
import { IconHand, IconMouse, IconSearch } from './Icons';
import { useSettings } from '../game/settings';
import { useClockHold } from '../game/clockHold';

/** Coach marks inside the first room: turn around, then click something. */
export function Tutorial() {
  const step = useUI((s) => s.tutorialStep);
  const done = useGame((s) => s.tutorialDone);
  const finish = useGame((s) => s.finishTutorial);
  const busy = useUI((s) => Boolean(s.overlay) || s.successOpen || s.helpOpen || s.journalOpen);
  useEffect(() => {
    if (!done && step >= 2) {
      const t = setTimeout(finish, 3500);
      return () => clearTimeout(t);
    }
  }, [step, done, finish]);
  useEffect(() => {
    if (done) return;
    const t = setTimeout(finish, 45000); // never nag forever
    return () => clearTimeout(t);
  }, [done, finish]);
  useClockHold(!done && !busy);
  if (done || busy) return null;
  const content = [
    { icon: <IconMouse />, text: useSettings.getState().controlMode === 'mouse' ? 'לחצו על המסך והזיזו את העכבר כדי להסתובב. נסו להביט גם לאחור.' : 'גררו את המסך כדי להסתובב. נסו להביט גם לאחור.' },
    { icon: <IconHand />, text: 'יופי. עכשיו לחצו על חפץ שמוקף בהילה, למשל המכשיר שעל שולחן העבודה.' },
    { icon: <IconSearch />, text: 'ככה מסתובבים בחדר. חלק מהחפצים נפתחים, אז שווה לבדוק ארונות ומגירות.' },
  ][Math.min(step, 2)];
  return (
    <div className={`coach ${step >= 2 ? 'done' : ''}`} role="status">
      <span className={`coach-icon ${step === 0 ? 'drag' : step === 1 ? 'tap' : ''}`}>{content.icon}</span>
      <span>{content.text}</span>
      <button type="button" className="link-btn" onClick={finish}>דילוג</button>
    </div>
  );
}
