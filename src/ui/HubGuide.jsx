import { useEffect, useState } from 'react';
import { useGame, useUI } from '../game/store';
import { useSettings, usePointer } from '../game/settings';
import { IconCompass, IconMouse } from './Icons';
import { useClockHold } from '../game/clockHold';

/**
 * First time in the hall: three things you need – look, walk, go through a door.
 * Stays until the team goes into a room (or presses "הבנתי"); never blocks the 3D view.
 */
export function HubGuide() {
  const done = useGame((s) => s.hubGuideDone || s.solved.length > 0);
  const finish = useGame((s) => s.finishHubGuide);
  const mode = useSettings((s) => s.controlMode);
  const busy = useUI((s) => Boolean(s.overlay) || s.helpOpen || s.journalOpen || s.hintOpen || s.videoOpen || s.fading);
  const settings = usePointer((s) => s.settingsOpen);
  const [show, setShow] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setShow(true), 1200);
    return () => clearTimeout(t);
  }, []);
  const visible = !(done || busy || settings || !show);
  useClockHold(visible);
  if (!visible) return null;
  return (
    <aside className="hub-guide" role="note" aria-label="איך מתמצאים במשחק">
      <div className="hg-item">
        <span className="hg-keys"><span className="hg-icon"><IconMouse /></span></span>
        <span className="hg-text"><b>מסתכלים</b>{mode === 'mouse' ? 'לחצו על המסך והזיזו את העכבר · Esc משחרר את הסמן' : 'גוררים את המסך'}</span>
      </div>
      <div className="hg-item">
        <span className="hg-keys" dir="ltr"><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd></span>
        <span className="hg-text"><b>הולכים</b>או החיצים</span>
      </div>
      <div className="hg-item main">
        <span className="hg-keys"><kbd className="wide">Enter</kbd></span>
        <span className="hg-text"><b>נכנסים לחדר</b>מסתכלים על הדלת המוארת</span>
      </div>
      <div className="hg-item">
        <span className="hg-keys"><span className="hg-icon"><IconCompass /></span></span>
        <span className="hg-text"><b>איתור הדלת</b>לחצו על ״לדלת הפעילה״ למעלה</span>
      </div>
      <button type="button" className="btn ghost hg-ok" onClick={finish}>הבנתי</button>
    </aside>
  );
}
