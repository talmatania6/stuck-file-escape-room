import { useEffect, useLayoutEffect, useState } from 'react';
import { useGame, useUI } from '../game/store';
import { useClockHold } from '../game/clockHold';

/**
 * Highlights one element on screen: dims everything else, rings the element,
 * and points at it with a bouncing arrow and a short explanation.
 */
function Spotlight({ selector, title, text, step, total, onNext, onSkip, nextLabel = 'הבנתי', holdBubble = true }) {
  const [rect, setRect] = useState(null);
  useEffect(() => {
    if (!holdBubble) return undefined; // a short tip lets Ping finish her sentence
    useUI.setState({ spotlight: true });
    return () => useUI.setState({ spotlight: false });
  }, [holdBubble]);
  useLayoutEffect(() => {
    let raf;
    const measure = () => {
      const el = document.querySelector(selector);
      if (el) {
        const r = el.getBoundingClientRect();
        setRect((old) => (old && Math.abs(old.x - r.x) < 0.5 && Math.abs(old.y - r.y) < 0.5 && Math.abs(old.width - r.width) < 0.5 ? old : { x: r.x, y: r.y, width: r.width, height: r.height }));
      } else setRect(null);
      raf = requestAnimationFrame(measure);
    };
    measure();
    return () => cancelAnimationFrame(raf);
  }, [selector]);
  useClockHold(Boolean(rect));
  if (!rect) return null;
  const pad = 8;
  const below = rect.y + rect.height + 200 < window.innerHeight;
  const cardW = Math.min(320, window.innerWidth - 24);
  let left = rect.x + rect.width / 2 - cardW / 2;
  left = Math.max(12, Math.min(window.innerWidth - cardW - 12, left));
  const top = below ? rect.y + rect.height + pad + 46 : Math.max(12, rect.y - pad - 46 - 170);
  const arrowX = rect.x + rect.width / 2;
  return (
    <div className="tour" role="dialog" aria-live="polite" aria-label={title}>
      <div className="tour-ring" style={{ left: rect.x - pad, top: rect.y - pad, width: rect.width + pad * 2, height: rect.height + pad * 2 }} />
      <div className={`tour-arrow ${below ? 'up' : 'down'}`} style={{ left: arrowX - 16, top: below ? rect.y + rect.height + pad + 4 : rect.y - pad - 40 }} aria-hidden="true">
        <svg width="32" height="36" viewBox="0 0 32 36"><path d="M16 2 L30 18 H21 V34 H11 V18 H2 Z" fill="currentColor" /></svg>
      </div>
      <div className="tour-card" style={{ left, top, width: cardW }}>
        <b>{title}</b>
        <p>{text}</p>
        <div className="tour-foot">
          {total > 1 && <span className="tour-step">{step}/{total}</span>}
          {onSkip && <button type="button" className="link-btn" onClick={onSkip}>דילוג</button>}
          <button type="button" className="btn small" onClick={onNext}>{nextLabel}</button>
        </div>
      </div>
    </div>
  );
}

const ROOM_TOUR = [
  { selector: '.standpoints', title: 'מפת החדר', text: 'מעבר מהיר לכל אזור חשוב בחדר. אפשר גם ללכת עם W A S D או עם החיצים. חפץ שאפשר להפעיל מקבל הילה כשעוברים עליו.' },
  { selector: '.hud .timer', title: 'השעון', text: 'יש לכם 30 דקות לכל המשימה. השעון ממשיך לרוץ גם כשאתם נמצאים באולם ובין החדרים.' },
  { selector: '.file-progress', title: 'הקובץ של נועה', text: 'כל שכבה שתתקנו מדליקה עוד נקודה, ככה רואים כמה כבר התקדמתם.' },
  { selector: '.hud .hint-btn', title: 'נתקעתם?', text: 'פה מקבלים כיוון. משם אפשר גם לשאול את פינג (בחינם) או לקחת רמז מגליץ׳ (2 דקות).' },
];

/** First visit to room 1: a short tour of the screen, after the "turn around / click" coach marks. */
export function RoomTour() {
  const tutorialDone = useGame((s) => s.tutorialDone);
  const done = useGame((s) => s.tourDone);
  const finish = useGame((s) => s.finishTour);
  const busy = useUI((s) => Boolean(s.overlay) || s.successOpen || s.helpOpen || s.journalOpen || s.fading || s.hintOpen);
  const [i, setI] = useState(0);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    if (!tutorialDone || done) return;
    const t = setTimeout(() => setReady(true), 900);
    return () => clearTimeout(t);
  }, [tutorialDone, done]);
  if (!tutorialDone || done || busy || !ready) return null;
  const s = ROOM_TOUR[i];
  return (
    <Spotlight
      {...s}
      step={i + 1}
      total={ROOM_TOUR.length}
      nextLabel={i === ROOM_TOUR.length - 1 ? 'יאללה, מתחילים' : 'הבא'}
      onNext={() => (i < ROOM_TOUR.length - 1 ? setI(i + 1) : finish())}
      onSkip={finish}
    />
  );
}

/** The first time a clue is saved: point straight at the journal button. */
export function JournalTip() {
  const count = useGame((s) => s.journal.length);
  const done = useGame((s) => s.journalTipDone);
  const finish = useGame((s) => s.finishJournalTip);
  const busy = useUI((s) => Boolean(s.overlay) || s.successOpen || s.helpOpen || s.fading || s.hintOpen);
  const journalOpen = useUI((s) => s.journalOpen);
  const tourRunning = useGame((s) => s.currentRoom === 1 && s.tutorialDone && !s.tourDone);
  useEffect(() => {
    if (journalOpen && count > 0 && !done) finish();
  }, [journalOpen, count, done, finish]);
  const show = !(done || count === 0 || busy || tourRunning);
  // in the middle of the game the mouse is locked to the view, so the tip must not wait for a click
  // on its button: it goes away by itself, or with any click / key in the game
  useEffect(() => {
    if (!show) return undefined;
    const t = setTimeout(finish, 6000);
    const onKey = (e) => { if (!['Shift', 'Control', 'Alt', 'Meta'].includes(e.key)) finish(); };
    const onDown = () => { if (document.pointerLockElement) finish(); };
    window.addEventListener('keydown', onKey);
    window.addEventListener('mousedown', onDown);
    return () => { clearTimeout(t); window.removeEventListener('keydown', onKey); window.removeEventListener('mousedown', onDown); };
  }, [show, finish]);
  if (!show) return null;
  return (
    <Spotlight
      selector=".journal-btn"
      title="נשמר ביומן"
      text="כל מה שתמצאו נשמר פה, עמוד לכל חדר. ככה לא צריך לחזור לחפש או לזכור בעל פה."
      step={1}
      total={1}
      nextLabel="פתיחת היומן"
      holdBubble={false}
      onNext={() => { finish(); useUI.getState().setJournalOpen(true); }}
      onSkip={finish}
    />
  );
}
