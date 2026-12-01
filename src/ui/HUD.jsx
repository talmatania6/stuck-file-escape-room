import { useEffect, useRef, useState } from 'react';
import { HintButton } from './Hint';
import { useGame, useUI, remainingMs, formatTime, leaveRoom } from '../game/store';
import { layerLabel } from '../game/rooms';
import { setMuted, setTension } from '../audio/audio';
import { doorPos } from '../hub/HubScene';
import { IconBack, IconBook, IconCompass, IconMore, IconMute, IconRestart, IconSound } from './Icons';
import { IconGear } from './Settings';
import { LayerVideoButton } from './LayerVideo';
import { usePointer } from '../game/settings';

export function useNow(ms = 250) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    // tick often enough to stay on the second, but only re-render when the second changes
    const id = setInterval(() => setNow((prev) => (Math.floor(Date.now() / 1000) === Math.floor(prev / 1000) ? prev : Date.now())), ms);
    return () => clearInterval(id);
  }, [ms]);
  return now;
}

export function Timer() {
  const game = useGame();
  const now = useNow();
  const rem = remainingMs(game, now);
  const level = rem > 10 * 60000 ? 0 : rem > 5 * 60000 ? 1 : 2;
  useEffect(() => {
    setTension(level);
  }, [level]);
  if (game.practice) return <span className="timer practice">מצב תרגול</span>;
  return (
    <span className={`timer ${rem < 5 * 60000 ? 'urgent' : ''}${game.pauseAt ? ' held' : ''}`} role="timer" aria-label={`הזמן שנותר: ${formatTime(rem)}${game.pauseAt ? ' (השעון עוצר)' : ''}`} title={game.pauseAt ? 'השעון עוצר בזמן ההסבר' : undefined}>
      {game.pauseAt && <span className="timer-held" aria-hidden="true">❚❚</span>}
      {formatTime(rem)}
    </span>
  );
}

/** Sound, restart and settings: used rarely, so they live in one small menu. */
export function SettingsButtons() {
  const muted = useGame((s) => s.muted);
  const [open, setOpen] = useState(false);
  const wrap = useRef();
  useEffect(() => {
    if (!open) return undefined;
    const away = (e) => { if (!wrap.current?.contains(e.target)) setOpen(false); };
    const esc = (e) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('pointerdown', away);
    window.addEventListener('keydown', esc);
    return () => { window.removeEventListener('pointerdown', away); window.removeEventListener('keydown', esc); };
  }, [open]);
  const g = useGame.getState;
  return (
    <div className="more" ref={wrap}>
      <button type="button" className="icon-btn more-btn" aria-expanded={open} aria-label="עוד: סאונד, הגדרות, איפוס" title="סאונד, הגדרות, איפוס" onClick={() => setOpen(!open)}>
        <IconMore />
      </button>
      {open && (
        <div className="more-menu" role="menu">
          <button type="button" role="menuitem" onClick={() => { g().setMuted(!muted); setMuted(!muted); }}>
            {muted ? <IconMute /> : <IconSound />}<span>{muted ? 'הפעלת סאונד' : 'השתקה'}</span>
          </button>
          <button type="button" role="menuitem" onClick={() => { setOpen(false); usePointer.getState().setSettingsOpen(true); }}>
            <IconGear /><span>הגדרות</span>
          </button>
          <button type="button" role="menuitem" className="danger" onClick={() => { setOpen(false); useUI.getState().setResetOpen(true); }}>
            <IconRestart /><span>משחק חדש</span>
          </button>
        </div>
      )}
    </div>
  );
}

/** The stuck file, in seven pieces: one dot lights up per layer fixed. */
export function FileProgress() {
  const solved = useGame((s) => s.solved);
  const k = solved.filter((n) => n <= 7).length;
  const next = [1, 2, 3, 4, 5, 6, 7].find((n) => !solved.includes(n));
  return (
    <div className="file-progress" role="img" aria-label={`הקובץ של נועה: תוקנו ${k} מתוך 7 שכבות`} title={`הקובץ של נועה · ${k}/7 שכבות`}>
      {[1, 2, 3, 4, 5, 6, 7].map((n) => (
        <span key={n} className={`fp-dot ${solved.includes(n) ? 'on' : ''} ${n === next ? 'next' : ''}`} />
      ))}
    </div>
  );
}

function JournalButton() {
  const open = useUI((s) => s.journalOpen);
  const set = useUI((s) => s.setJournalOpen);
  const ping = useUI((s) => s.journalPing);
  const count = useGame((s) => s.journal.length);
  const [glow, setGlow] = useState(false);
  useEffect(() => {
    if (!ping) return;
    setGlow(true);
    const t = setTimeout(() => setGlow(false), 2600);
    return () => clearTimeout(t);
  }, [ping]);
  return (
    <button type="button" className={`hud-btn journal-btn ${glow ? 'glow' : ''}`} aria-expanded={open} onClick={() => set(!open)}>
      <IconBook />
      <span>יומן</span>
      {count > 0 && <b className="badge">{count}</b>}
    </button>
  );
}

/**
 * Top of the screen, no bar: where you are (and the file's progress) on one side,
 * the clock and the few actions on the other. The room stays the star.
 */
export function HUD({ room }) {
  const lookAt = useUI((s) => s.lookAt);
  const solved = useGame((s) => s.solved);
  const next = [1, 2, 3, 4, 5, 6, 7].find((k) => !solved.includes(k));
  const coreAction = useUI((s) => s.coreAction);
  const inRoom = Boolean(room);
  return (
    <header className="hud">
      <div className="hud-where">
        {inRoom && (
          <button type="button" className="hud-back" onClick={() => leaveRoom(room.n)} title="חזרה לאולם הליבה (ההתקדמות נשמרת)" aria-label="חזרה לאולם הליבה">
            <IconBack />
          </button>
        )}
        <div className="hud-title">
          <span className="hud-kicker">{inRoom ? (room.n === 8 ? 'CONTROL ROOM' : `${layerLabel(room.n)} · ${room.en}`) : 'אולם הליבה'}</span>
          <strong>{inRoom ? (room.n === 8 ? 'הצעד האחרון' : room.he) : next ? `הדלת הבאה: ${layerLabel(next)}` : 'כל השכבות תקינות'}</strong>
          <FileProgress />
        </div>
      </div>
      <div className="hud-actions">
        {!inRoom && !next && coreAction && (
          <button type="button" className="hud-btn compass-btn send-btn" onClick={coreAction}>
            <IconCompass />
            <span>לשלוח את הקובץ</span>
          </button>
        )}
        {!inRoom && next && (
          <button type="button" className="hud-btn compass-btn" onClick={() => lookAt(doorPos(next))}>
            <IconCompass />
            <span>לדלת הפעילה</span>
          </button>
        )}
        {inRoom && room.n <= 7 && <LayerVideoButton n={room.n} />}
        <HintButton />
        <JournalButton />
        <Timer />
        <SettingsButtons />
      </div>
    </header>
  );
}
