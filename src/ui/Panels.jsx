import { useEffect, useRef, useState } from 'react';
import { useGame, useUI, formatTime, remainingMs, elapsedMs, afterSolve } from '../game/store';
import { COMPANION_NAME, GENERIC_HELP, GLITCH_NO_MORE, JOURNAL, ROOMS, roomByNumber, layerLabel } from '../game/rooms';
import { sfx } from '../audio/audio';
import { playVoice, stopVoice } from '../audio/voice';
import { companionPortrait } from '../companion/companionSheet';
import { IconBulb, IconClose, IconFile } from './Icons';
import { usePointer } from '../game/settings';
import { logWarn } from '../game/log';
import { NotesField } from './Device';

/* ------------------------------------------------------------------ */
/* "נתקענו?" – free clarifications from the companion + paid Glitch hints */
/* ------------------------------------------------------------------ */

function answer(room, text) {
  for (const it of room.help.intents) if (it.match.test(text)) return it.reply;
  if (/(שכבה|תפקיד)/.test(text)) return room.learn;
  return GENERIC_HELP.fallback;
}

export function HelpPanel({ roomN }) {
  const open = useUI((s) => s.helpOpen);
  const setOpen = useUI((s) => s.setHelpOpen);
  const room = roomByNumber(roomN || 1);
  const inHub = !roomN;
  const tier = useGame((s) => s.hintTier[room.n] || 0);
  const used = useGame((s) => s.hintsUsed);
  const practice = useGame((s) => s.practice);
  const [msgs, setMsgs] = useState([]);
  const [text, setText] = useState('');
  const [confirm, setConfirm] = useState(false);
  const [face, setFace] = useState(null);
  const list = useRef();
  useEffect(() => { companionPortrait().then(setFace); }, []);
  useEffect(() => { setMsgs([]); setConfirm(false); }, [roomN]);
  useEffect(() => { list.current?.scrollTo({ top: list.current.scrollHeight, behavior: 'smooth' }); }, [msgs]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, setOpen]);
  if (!open) return null;

  const ask = (q) => {
    const t = q.trim();
    if (!t) return;
    const reply = inHub
      ? 'הביטו לכיוון הדלת המוארת ולחצו על Enter או ישירות על הדלת. לחיצה על ״לדלת הפעילה״ בחלק העליון של המסך תפנה אתכם לכיוונה.'
      : answer(room, t);
    setMsgs((m) => [...m, { from: 'p', text: t }, { from: 'c', text: reply }]);
    setText('');
  };
  const hints = room.hints;
  const revealed = hints.slice(0, tier);
  const more = tier < hints.length;

  return (
    <aside className="side-panel help-panel" aria-label="עזרה">
      <div className="sp-head">
        <strong>צריכים עזרה?</strong>
        <button type="button" className="icon-btn" onClick={() => setOpen(false)} aria-label="סגירה"><IconClose /></button>
      </div>
      <section className="help-chat">
        <p className="sp-section">שאלה ל{COMPANION_NAME} <small>(ללא עלות בזמן)</small></p>
        <div className="help-msgs" ref={list} aria-live="polite">
          {msgs.length === 0 && (
            <p className="msg from-c">
              {face && <img src={face} alt="" />}
              <span>{inHub ? 'מה לא ברור?' : `אנחנו ב${room.place}. במה אוכל לעזור לכם?`}</span>
            </p>
          )}
          {msgs.map((m, i) => (
            <p key={i} className={`msg from-${m.from}`}>
              {m.from === 'c' && face && <img src={face} alt="" />}
              <span>{m.text}</span>
            </p>
          ))}
        </div>
        {!inHub && (
          <div className="help-quick">
            {room.help.quick.map((q) => <button type="button" key={q} onClick={() => ask(q)}>{q}</button>)}
          </div>
        )}
        <form className="help-form" onSubmit={(e) => { e.preventDefault(); ask(text); }}>
          <label htmlFor="help-input" className="sr-only">שאלה</label>
          <input id="help-input" value={text} onChange={(e) => setText(e.target.value)} placeholder="כתבו שאלה…" autoComplete="off" />
          <button type="submit" className="btn small">שאלה</button>
        </form>
        <p className="fine">התשובות נכתבו מראש ואינן נוצרות באמצעות בינה מלאכותית.</p>
      </section>
      {!inHub && (
        <section className="help-hints">
          <p className="sp-section glitchy"><IconBulb /> רמז מגליץ׳ <small>(עולה 2 דקות)</small></p>
          {revealed.length > 0 && (
            <ol className="hint-list">{revealed.map((h, i) => <li key={i}>{h}</li>)}</ol>
          )}
          {more ? (
            confirm ? (
              <div className="confirm">
                <p>{practice ? 'במצב תרגול אפשר לקבל רמזים ללא הפסד זמן.' : 'קבלת הרמז תוריד 2 דקות מהזמן שנותר. לאשר?'}</p>
                <div className="row">
                  <button type="button" className="btn warn small" onClick={() => { useGame.getState().buyHint(room.n); sfx.hint(); setConfirm(false); }}>כן, לקבל רמז {practice ? '' : '(2- דק׳)'}</button>
                  <button type="button" className="btn ghost small" onClick={() => setConfirm(false)}>לא עכשיו</button>
                </div>
              </div>
            ) : (
              <button type="button" className="btn-hint" onClick={() => setConfirm(true)}>
                <IconBulb /> {revealed.length ? 'עוד רמז' : 'לקבל רמז'} <small>{tier + 1}/{hints.length}</small>
              </button>
            )
          ) : (
            <p className="muted small">{GLITCH_NO_MORE}</p>
          )}
          <p className="fine">רמזים שקיבלתם במהלך המשחק: {used}</p>
        </section>
      )}
    </aside>
  );
}

/* ------------------------------------------------------------------ */
/* Mission journal – everything found so far, always one click away   */
/* ------------------------------------------------------------------ */

// Clues from another room that matter in this one (the twist needs the staff card from room 7).
const CARRY = { 8: ['r7-email'] };

/** Mission journal – one page per room, so it never piles up. Other rooms are a tab away. */
export function Journal({ roomN }) {
  const open = useUI((s) => s.journalOpen);
  const setOpen = useUI((s) => s.setJournalOpen);
  const journal = useGame((s) => s.journal);
  const solved = useGame((s) => s.solved);
  const roomsWith = ROOMS.filter((r) => journal.some((id) => JOURNAL[id]?.room === r.n)).map((r) => r.n);
  const [tab, setTab] = useState(null);
  useEffect(() => {
    if (open) setTab(roomN || roomsWith[roomsWith.length - 1] || null);
    // reset to the current room each time it opens
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, roomN]);
  if (!open) return null;
  const tabs = [...new Set([...(roomN ? [roomN] : []), ...roomsWith])].sort((a, b) => a - b);
  const page = tab ?? tabs[0];
  const room = page ? roomByNumber(page) : null;
  const items = page ? [...journal.filter((id) => JOURNAL[id]?.room === page), ...(CARRY[page] || []).filter((id) => journal.includes(id))] : [];
  return (
    <aside className="side-panel journal" aria-label="יומן המשימה">
      <div className="sp-head">
        <strong>יומן המשימה</strong>
        <button type="button" className="icon-btn" onClick={() => setOpen(false)} aria-label="סגירה"><IconClose /></button>
      </div>
      <div className="journal-mission">
        <IconFile />
        <p>
          <b>המשימה:</b> לשלוח את הקובץ של נועה לפני חצות. <span className="muted">תוקנו {solved.filter((n) => n <= 7).length}/7 שכבות.</span>
        </p>
      </div>
      {tabs.length > 0 && (
        <div className="journal-tabs" role="tablist" aria-label="חדרים">
          {tabs.map((n) => (
            <button key={n} type="button" role="tab" aria-selected={n === page} className={n === page ? 'on' : ''} onClick={() => setTab(n)} title={roomByNumber(n).he}>
              {n === 8 ? 'בקרה' : String(n).padStart(2, '0')}
              {n === roomN && <small>כאן</small>}
            </button>
          ))}
        </div>
      )}
      <div className="journal-page">
        {room && <h3>{room.n === 8 ? 'חדר הבקרה' : `${layerLabel(room.n)} · ${room.he}`}</h3>}
        {items.length === 0 && <p className="muted journal-empty">עדיין לא אספתם מידע בחדר הזה. כל מידע שתמצאו כאן יישמר בעמוד הזה.</p>}
        {items.map((id) => {
          const e = JOURNAL[id];
          return (
            <article key={id} className="journal-entry">
              <h4><span className="je-check" aria-label="נאסף">✓</span> {e.title}</h4>
              {e.lines.map((l, i) => <p key={i} dir={e.ltr ? 'ltr' : undefined}>{l}</p>)}
            </article>
          );
        })}
      </div>
      <NotesField />
    </aside>
  );
}

/** The choice after a fixed layer: its short summary video, or straight back to the hall. */
export const VIDEO_OFFER = {
  text: 'לפני שממשיכים, אפשר לצפות בסרטון קצר (פחות משתי דקות) שמסכם את מה שלמדתם בשכבה הזאת. השעון מושהה בזמן הצפייה.',
  watch: 'צפייה בסרטון',
  skip: 'דילוג וחזרה לאולם',
};

/** Shown when leaving a fixed room some other way (the back button): watch or skip. */
export function VideoOffer() {
  const n = useUI((s) => s.videoOffer);
  useEffect(() => {
    if (!n) return undefined;
    const onKey = (e) => e.key === 'Escape' && useUI.setState({ videoOffer: null });
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [n]);
  if (!n) return null;
  const room = roomByNumber(n);
  return (
    <div className="overlay" role="dialog" aria-modal="true" aria-label="סרטון סיכום">
      <div className="modal video-offer">
        <h2>{room.he} תוקנה</h2>
        <p>{VIDEO_OFFER.text}</p>
        <div className="row">
          <button type="button" className="btn" autoFocus onClick={() => afterSolve(n, true)}>{VIDEO_OFFER.watch}</button>
          <button type="button" className="btn ghost" onClick={() => afterSolve(n, false)}>{VIDEO_OFFER.skip}</button>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* After each puzzle: the file piece is released + what we learned     */
/* ------------------------------------------------------------------ */

export function SuccessCard({ roomN, onBack }) {
  const open = useUI((s) => s.successOpen);
  const solved = useGame((s) => s.solved);
  const room = roomByNumber(roomN);
  useEffect(() => {
    if (!open) return undefined;
    sfx.fragment();
    // Ping reads "what we learned" once the success chime has played
    const t = setTimeout(() => playVoice(room.learn), 900);
    return () => { clearTimeout(t); stopVoice(); };
  }, [open, room.learn]);
  if (!open || roomN === 8) return null;
  return (
    <div className="success" role="dialog" aria-label="השכבה תוקנה">
      <div className="success-card">
        <div className="fragments" aria-hidden="true">
          {[1, 2, 3, 4, 5, 6, 7].map((n) => (
            <span key={n} className={`frag ${solved.includes(n) ? 'on' : ''} ${n === roomN ? 'new' : ''}`} />
          ))}
        </div>
        <span className="kicker">{layerLabel(room.n)} · {room.en} · תוקן</span>
        <h2>{room.lines.solved}</h2>
        <p className="learned"><b>מה למדנו:</b> {room.learn}</p>
        <p className="video-offer-text">{VIDEO_OFFER.text}</p>
        <div className="row">
          <button type="button" className="btn" onClick={() => afterSolve(roomN, true)}>{VIDEO_OFFER.watch}</button>
          <button type="button" className="btn ghost" onClick={() => afterSolve(roomN, false)}>{VIDEO_OFFER.skip}</button>
          <button type="button" className="link-btn" onClick={() => useUI.getState().setSuccessOpen(false)}>להישאר עוד רגע בחדר</button>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */

export function TimeUp() {
  const game = useGame();
  // checks the clock in the background; only re-renders once, when time is actually up
  const [up, setUp] = useState(false);
  useEffect(() => {
    const id = setInterval(() => {
      const s = useGame.getState();
      setUp(Boolean(s.startedAt) && !s.finishedAt && remainingMs(s) <= 0);
    }, 500);
    return () => clearInterval(id);
  }, []);
  if (!game.startedAt || game.practice || game.finishedAt || !['hub', 'room'].includes(game.screen)) return null;
  if (!up || remainingMs(game) > 0) return null;
  return (
    <div className="overlay" role="alertdialog" aria-modal="true" aria-label="הזמן נגמר">
      <div className="modal">
        <h2>נגמר הזמן</h2>
        <p>חצות כבר עברה והקובץ עדיין לא נשלח. המשימה התחרותית הסתיימה, אבל תוכלו להמשיך לתקן את השכבות במצב תרגול, ללא הגבלת זמן.</p>
        <div className="row">
          <button type="button" className="btn" onClick={game.enterPractice}>להמשיך במצב תרגול</button>
        </div>
      </div>
    </div>
  );
}

export function HoverLabel() {
  const label = useUI((s) => s.hovered);
  const locked = usePointer((s) => s.locked);
  const [pos, setPos] = useState({ x: 0, y: 0 });
  useEffect(() => {
    const onMove = (e) => setPos({ x: e.clientX, y: e.clientY });
    window.addEventListener('pointermove', onMove);
    return () => window.removeEventListener('pointermove', onMove);
  }, []);
  if (!label) return null;
  // with the mouse locked, the label sits just under the crosshair
  // near the right edge the (longer) sentence opens to the left of the cursor instead of running off screen
  const nearEdge = !locked && pos.x > window.innerWidth - 360;
  const at = locked
    ? { left: window.innerWidth / 2 + 18, top: window.innerHeight / 2 + 16 }
    : nearEdge ? { right: window.innerWidth - pos.x + 12, top: pos.y + 16 } : { left: pos.x + 18, top: pos.y + 16 };
  return <div className="hover-label" style={at}>{label}</div>;
}

export function Fade() {
  const fading = useUI((s) => s.fading);
  // safety net: a fade is a moment, never a state – if anything leaves it on, lift it
  useEffect(() => {
    if (!fading) return;
    const t = setTimeout(() => {
      if (useUI.getState().fading) {
        logWarn('fade', 'black fade was still on after 4 s – lifted');
        useUI.getState().setFading(false);
      }
    }, 4000);
    return () => clearTimeout(t);
  }, [fading]);
  return <div className={`fade ${fading ? 'on' : ''}`} aria-hidden="true" />;
}

export { elapsedMs, formatTime };
