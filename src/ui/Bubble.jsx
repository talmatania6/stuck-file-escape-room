import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useGame, useUI } from '../game/store';
import { COMPANION_NAME } from '../game/rooms';
import { companionPortrait } from '../companion/companionSheet';
import { companionAnchor } from '../companion/Companion';
import { IconChevron, IconClose, IconSound, IconMute } from './Icons';
import { playVoice, stopVoice, voiceDuration, voiceBusyOrQueued } from '../audio/voice';
import { useSettings } from '../game/settings';

const NAMES = { companion: COMPANION_NAME, glitch: 'גליץ׳' };
const readTime = (text) => Math.max(3800, text.length * 62);
/** How long a line stays up: the reading time, or – if Ping reads it aloud – until she finishes. */
const lineTime = (text) => Math.max(readTime(text), voiceDuration(text) * 1000 + 700);

/**
 * Speech bubbles. While the companion is on screen the bubble sits next to her
 * head, with a tail pointing at her, so it reads as her speaking. Lines advance
 * on their own (a "next" button skips ahead); after the last one the bubble
 * shrinks to a small "hear again" button. When a puzzle is open it docks at the top.
 */
export function Bubble() {
  const bubble = useUI((s) => s.bubble);
  const collapsed = useUI((s) => s.bubbleCollapsed);
  const next = useUI((s) => s.nextLine);
  const collapse = useUI((s) => s.collapseBubble);
  const replay = useUI((s) => s.replayBubble);
  const calm = useGame((s) => s.reduceMotion);
  const docked = useUI((s) => Boolean(s.overlay));
  const spotlight = useUI((s) => s.spotlight);
  const [face, setFace] = useState(null);
  const el = useRef();
  const [side, setSide] = useState('free'); // 'left' | 'right' | 'free'
  const skipped = useRef(false); // the team clicked "next": that line may cut in

  useEffect(() => {
    companionPortrait().then(setFace);
  }, []);

  const narration = useSettings((s) => s.narration !== false);

  // auto-advance: nobody has to click through a speech
  useEffect(() => {
    if (!bubble || collapsed || spotlight) return; // paused while the tour is pointing at something
    const line = bubble.lines[bubble.i];
    const last = bubble.i === bubble.lines.length - 1;
    // never move on while Ping is still saying something (or a clip waits its turn)
    let t;
    const go = () => {
      if (voiceBusyOrQueued()) { t = setTimeout(go, 300); return; }
      (last ? collapse : next)();
    };
    t = setTimeout(go, last ? lineTime(line.text) + 3500 : lineTime(line.text));
    return () => clearTimeout(t);
  }, [bubble, collapsed, collapse, next, spotlight, narration]);

  // Ping reads the line that's on screen (one clip at a time; stops when the bubble closes)
  useEffect(() => {
    if (!bubble || collapsed || spotlight) { stopVoice('bubble'); return; }
    playVoice(bubble.lines[bubble.i].text, { who: 'bubble', force: skipped.current });
    skipped.current = false;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bubble?.key, bubble?.i, collapsed, spotlight, narration]);
  useEffect(() => () => stopVoice('bubble'), []);

  // follow the companion on screen
  useLayoutEffect(() => {
    if (docked && el.current) {
      // a puzzle is open: drop the follow-the-companion position so the docked style takes over
      // (otherwise the old inline position leaves the bubble sitting on top of the answer fields)
      const st = el.current.style;
      st.left = ''; st.top = ''; st.transform = '';
    }
    if (!bubble || collapsed || docked) return;
    let raf;
    const place = () => {
      const node = el.current;
      if (node) {
        const a = companionAnchor;
        const w = node.offsetWidth, h = node.offsetHeight;
        const vw = window.innerWidth, vh = window.innerHeight;
        const usable = a.visible && a.x > 40 && a.x < vw - 40 && a.y > 60 && a.y < vh - 40;
        if (usable) {
          const right = a.x < vw / 2; // bubble on the side with more room
          let x = right ? a.x + 34 : a.x - 34 - w;
          x = Math.max(12, Math.min(vw - w - 12, x));
          let y = a.y - 28;
          y = Math.max(86, Math.min(vh - h - 16, y));
          node.style.left = `${x}px`;
          node.style.top = `${y}px`;
          node.style.transform = 'none';
          const s = right ? 'right' : 'left';
          if (node.dataset.side !== s) { node.dataset.side = s; setSide(s); }
        } else {
          node.style.left = '50%';
          node.style.top = `${vh - h - 20}px`;
          node.style.transform = 'translateX(-50%)';
          if (node.dataset.side !== 'free') { node.dataset.side = 'free'; setSide('free'); }
        }
      }
      raf = requestAnimationFrame(place);
    };
    place();
    return () => cancelAnimationFrame(raf);
  }, [bubble, collapsed, docked]);

  if (!bubble || spotlight) return null;
  const line = bubble.lines[bubble.i];
  const more = bubble.i < bubble.lines.length - 1;
  const glitch = line.who === 'glitch';

  if (collapsed) {
    if (docked) return null;
    return (
      <button type="button" className="bubble-mini" onClick={replay} aria-label={`השמעה חוזרת של ${COMPANION_NAME}`}>
        {face ? <img src={face} alt="" /> : <span className="face-fallback" />}
        <span>{COMPANION_NAME} · השמעה חוזרת</span>
      </button>
    );
  }
  return (
    <div
      ref={el}
      className={`bubble ${glitch ? 'glitch' : ''} ${calm ? 'calm' : ''} ${docked ? 'docked' : `anchored side-${side}`}`}
      key={`${bubble.key}-${bubble.i}`}
      role="status"
      aria-live="polite"
    >
      {(docked || side === 'free' || glitch) && (
        <div className="bubble-face">
          {glitch ? <span className="glitch-face" aria-hidden="true">{'>_<'}</span> : face ? <img src={face} alt="" /> : <span className="face-fallback" />}
        </div>
      )}
      <div className="bubble-body">
        <b>{NAMES[line.who] || COMPANION_NAME}</b>
        <p key={`${bubble.key}-${bubble.i}`} className={calm ? '' : 'words'}>
          {calm
            ? line.text
            : line.text.split(' ').map((w, i) => (
                <span key={i} style={{ animationDelay: `${Math.min(i * 38, 1400)}ms` }}>
                  {w}{' '}
                </span>
              ))}
        </p>
        {more && (
          <div className="bubble-progress" aria-hidden="true">
            <span style={{ animationDuration: `${lineTime(line.text)}ms` }} />
          </div>
        )}
      </div>
      <div className="bubble-actions">
        <button
          type="button"
          className="icon-btn small voice-toggle"
          aria-pressed={narration}
          aria-label={narration ? 'כיבוי הקריינות' : 'הפעלת הקריינות'}
          title={narration ? 'הקריינות פועלת. לחצו לכיבוי' : 'הקריינות כבויה. לחצו להפעלה'}
          onClick={() => useSettings.getState().update({ narration: !narration })}
        >
          {narration ? <IconSound /> : <IconMute />}
        </button>
        {more ? (
          <button type="button" className="bubble-next" onClick={() => { skipped.current = true; next(); }} aria-label="למשפט הבא">
            <IconChevron />
          </button>
        ) : (
          <button type="button" className="icon-btn small" onClick={collapse} aria-label="סגירת בועת הדיבור">
            <IconClose />
          </button>
        )}
      </div>
    </div>
  );
}
