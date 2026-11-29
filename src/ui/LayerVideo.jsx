// The seven layer videos (public/videos/layerN.mp4): one short explainer per layer, in Ping's voice.
// They are optional: a "להיזכר בחומר" button in each room's top bar opens the video,
// and the 30-minute clock stops while it plays.
import { useEffect, useRef, useState } from 'react';
import { useGame, useUI } from '../game/store';
import { ROOMS, layerLabel } from '../game/rooms';
import { getCtx } from '../audio/audio';
import { stopVoice } from '../audio/voice';
import { IconClose, IconPlay } from './Icons';

const BASE = import.meta.env.BASE_URL;
export const layerVideo = (n) => `${BASE}videos/layer${n}.mp4`;
const poster = (n) => `${BASE}videos/layer${n}-poster.jpg`;

/** Wording for the videos (kept here, next to the player). */
export const LAYER_VIDEO_TEXT = {
  button: 'להיזכר בחומר',
  tooltip: 'רוצים להיזכר בחומר? סרטון קצר על השכבה (השעון עוצר בזמן הצפייה)',
  nudge: 'רוצים להיזכר בחומר? יש כאן סרטון קצר על השכבה.',
  paused: 'השעון עצור בזמן הצפייה',
  close: 'חזרה לחדר',
};

/** The top-bar button. The first time in each room it glows for a moment, with a short nudge. */
export function LayerVideoButton({ n }) {
  const open = useUI((s) => s.openVideo);
  // the nudge is shown once in the whole game (the first room you enter), not in every room
  const seen = useGame((s) => Object.values(s.roomState || {}).some((r) => r && r.videoTip));
  const tourDone = useGame((s) => s.tourDone);
  const [nudge, setNudge] = useState(false);
  useEffect(() => {
    if (seen || !tourDone) return undefined;
    const a = setTimeout(() => { setNudge(true); useGame.getState().setRoomFlag(n, 'videoTip'); }, 4500);
    return () => clearTimeout(a);
  }, [n, seen, tourDone]);
  useEffect(() => {
    if (!nudge) return undefined;
    const b = setTimeout(() => setNudge(false), 7000);
    return () => clearTimeout(b);
  }, [nudge]);
  return (
    <span className="lv-wrap">
      <button type="button" className={`hud-btn lv-btn ${nudge ? 'glow' : ''}`} title={LAYER_VIDEO_TEXT.tooltip}
        onClick={() => { setNudge(false); open(n); }}>
        <IconPlay />
        <span>{LAYER_VIDEO_TEXT.button}</span>
      </button>
      {nudge && <span className="lv-nudge" role="status">{LAYER_VIDEO_TEXT.nudge}</span>}
    </span>
  );
}

/** Full-screen player. Esc, the close button or the end of the video return to the room. */
export function LayerVideo() {
  const n = useUI((s) => s.videoOpen);
  const close = useUI((s) => s.closeVideo);
  const vid = useRef();
  const closeBtn = useRef();
  useEffect(() => {
    if (!n) return undefined;
    try { document.exitPointerLock?.(); } catch { /* not locked */ }
    stopVoice();
    useGame.getState().pauseClock();
    let ctx = null;
    try { ctx = getCtx(); ctx.suspend?.(); } catch { /* no sound yet */ }
    closeBtn.current?.focus({ preventScroll: true });
    const onKey = (e) => e.key === 'Escape' && close();
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      useGame.getState().resumeClock();
      try { ctx?.resume?.(); } catch { /* ignore */ }
    };
  }, [n, close]);
  if (!n) return null;
  const room = ROOMS.find((r) => r.n === n);
  return (
    <div className="overlay lv-overlay" role="dialog" aria-modal="true" aria-label={`סרטון: ${room?.he || layerLabel(n)}`}>
      <div className="lv-modal">
        <div className="lv-head">
          <div className="lv-title">
            <span className="hud-kicker">{layerLabel(n)} · {room?.en}</span>
            <strong>{room?.he}</strong>
          </div>
          <span className="lv-paused">⏸ {LAYER_VIDEO_TEXT.paused}</span>
          <button type="button" className="btn ghost small" ref={closeBtn} onClick={close}>
            <IconClose /> {LAYER_VIDEO_TEXT.close}
          </button>
        </div>
        <video ref={vid} key={n} className="lv-video" src={layerVideo(n)} poster={poster(n)} controls autoPlay playsInline preload="auto"
          onEnded={() => setTimeout(close, 900)} />
      </div>
    </div>
  );
}
