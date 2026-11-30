// The seven layer videos (public/videos/layerN.mp4): one short explainer per layer, in Ping's voice.
// A "רוצה להיזכר בחומר?" button in each room's top bar opens the video of that layer.
// The 30-minute clock stops while it plays.
import { useEffect, useRef } from 'react';
import { IconClose, IconPlay } from './Icons';
import { useGame, useUI } from '../game/store';
import { ROOMS, layerLabel } from '../game/rooms';
import { getCtx } from '../audio/audio';
import { stopVoice } from '../audio/voice';

const BASE = import.meta.env.BASE_URL;
export const layerVideo = (n) => `${BASE}videos/layer${n}.mp4`;
const poster = (n) => `${BASE}videos/layer${n}-poster.jpg`;

/** Wording for the videos (kept here, next to the player). */
export const LAYER_VIDEO_TEXT = {
  button: 'רוצה להיזכר בחומר?',
  close: 'חזרה לחדר',
  paused: 'השעון עצור בזמן הצפייה',
};

/** Full-screen player. Esc, the button or the end of the video lead back to the room. */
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

/** The top-bar button in each room (layers 1–7). */
export function LayerVideoButton({ n }) {
  const open = useUI((s) => s.openVideo);
  return (
    <button type="button" className="hud-btn lv-btn" onClick={() => open(n)}>
      <IconPlay />
      <span>{LAYER_VIDEO_TEXT.button}</span>
    </button>
  );
}
