import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { directiveTexts, RETRY_LINE } from './directive';

export const GAME_MS = 30 * 60 * 1000;
export const HINT_PENALTY_MS = 2 * 60 * 1000;
export const WRONG_ROUTE_PENALTY_MS = 60 * 1000;
export const TWIST_ROOM = 8;

const fresh = {
  screen: 'start', // start | onboarding | hub | room | victory
  team: '',
  startedAt: null, // the clock starts only when the team presses "יוצאים לדרך"
  finishedAt: null,
  penaltyMs: 0,
  pausedMs: 0, // time spent watching a layer video – the clock doesn't count it
  pauseAt: null, // set while a layer video is open
  hintsUsed: 0,
  hintTier: {}, // room -> paid hints revealed
  currentRoom: null,
  solved: [], // 1..7, and 8 = the twist
  journal: [], // ids of clues the team has found
  notes: '', // the team's own free notes in the journal (kept apart from the clues)
  roomState: {}, // small per-room flags worth keeping across reloads
  practice: false, // after the 30 minutes ran out
  hubEvent: null, // { type: 'intro' } | { type: 'solved', n }
  celebrated: [], // rooms whose "return to hub" celebration already played
  tourDone: false, // first-visit tour of the screen (room 1)
  journalTipDone: false, // the "your clues are saved here" pointer
  adminFree: false, // admin: every door open
  tutorialDone: false,
  hubGuideDone: false, // first time in the hall: how to look, walk and go through a door
};

/** Game progress – saved in localStorage so a page refresh doesn't lose anything. */
export const useGame = create(
  persist(
    (set, get) => ({
      ...fresh,
      muted: false,
      reduceMotion: false,
      begin(team) {
        set({ ...fresh, team: team.trim() || 'קבוצה בלי שם', screen: 'onboarding' });
      },
      startMission() {
        set({ startedAt: Date.now(), screen: 'hub', hubEvent: { type: 'intro' } });
      },
      newGame() {
        set({ ...fresh });
      },
      setScreen(screen) {
        set({ screen });
      },
      enterRoom(n) {
        set({ currentRoom: n, screen: 'room', hubGuideDone: true });
      },
      backToHub() {
        set({ screen: 'hub', currentRoom: null, hubEvent: null });
      },
      solveRoom(n) {
        const s = get();
        if (s.solved.includes(n)) return;
        set({ solved: [...s.solved, n], ...(n === TWIST_ROOM ? { finishedAt: Date.now() } : {}) });
      },
      completeRoom(n) {
        const s = get();
        if (n === TWIST_ROOM) return set({ screen: 'victory' });
        if (s.celebrated.includes(n)) return set({ screen: 'hub', currentRoom: null, hubEvent: null });
        set({ screen: 'hub', currentRoom: null, hubEvent: { type: 'solved', n }, celebrated: [...s.celebrated, n] });
      },
      consumeHubEvent() {
        set({ hubEvent: null });
      },
      setNotes(notes) {
        set({ notes: String(notes).slice(0, 2000) });
      },
      addJournal(id) {
        const { journal } = get();
        if (!journal.includes(id)) set({ journal: [...journal, id] });
      },
      setRoomFlag(room, key, value = true) {
        set((s) => ({ roomState: { ...s.roomState, [room]: { ...(s.roomState[room] || {}), [key]: value } } }));
      },
      /** Stop / restart the 30-minute clock (used while a layer video plays). */
      pauseClock() {
        if (!get().pauseAt) set({ pauseAt: Date.now() });
      },
      resumeClock() {
        const s = get();
        if (s.pauseAt) set({ pausedMs: s.pausedMs + Math.max(0, Date.now() - s.pauseAt), pauseAt: null });
      },
      penalize(ms) {
        set((s) => ({ penaltyMs: s.practice ? s.penaltyMs : s.penaltyMs + ms }));
      },
      buyHint(room) {
        set((s) => ({
          hintsUsed: s.hintsUsed + 1,
          penaltyMs: s.practice ? s.penaltyMs : s.penaltyMs + HINT_PENALTY_MS,
          hintTier: { ...s.hintTier, [room]: (s.hintTier[room] || 0) + 1 },
        }));
      },
      enterPractice() {
        set({ practice: true });
      },
      finishTutorial() {
        set({ tutorialDone: true });
      },
      finishHubGuide() {
        set({ hubGuideDone: true });
      },
      finishTour() {
        set({ tourDone: true });
      },
      finishJournalTip() {
        set({ journalTipDone: true });
      },
      /* ---- admin tools ---- */
      adminEnsureStarted() {
        const s = get();
        if (!s.startedAt) set({ team: s.team || 'מנהל', startedAt: Date.now(), practice: true, tutorialDone: true, tourDone: true, journalTipDone: true, hubGuideDone: true });
      },
      adminGo(screen, room) {
        const s = get();
        if (screen !== 'start' && screen !== 'onboarding') s.adminEnsureStarted();
        if (screen === 'victory' && !get().finishedAt) set({ finishedAt: Date.now(), solved: [1, 2, 3, 4, 5, 6, 7, 8] });
        set({ screen, ...(room ? { currentRoom: room } : {}), hubEvent: null });
      },
      adminSetSolved(n, on) {
        const s = get();
        set({
          solved: on ? [...new Set([...s.solved, n])] : s.solved.filter((k) => k !== n),
          celebrated: on ? [...new Set([...s.celebrated, n])] : s.celebrated.filter((k) => k !== n),
        });
      },
      adminSetFree(adminFree) {
        set({ adminFree });
      },
      adminTimer(off) {
        set({ practice: off });
      },
      adminResetClock() {
        set({ startedAt: Date.now(), penaltyMs: 0, pausedMs: 0, pauseAt: null, practice: false, finishedAt: null });
      },
      setMuted(muted) {
        set({ muted });
      },
      setReduceMotion(reduceMotion) {
        set({ reduceMotion });
      },
    }),
    { name: 'stuck-file-v2' },
  ),
);

export const roomFlag = (s, room, key) => Boolean(s.roomState[room]?.[key]);

/** After a fixed layer: watch its summary video (then the hall), or go straight back to the hall. */
export function afterSolve(n, watch) {
  useGame.getState().setRoomFlag(n, 'video');
  useUI.setState({ videoOffer: null, successOpen: false });
  if (watch) useUI.getState().openVideo(n);
  else leaveRoom(n);
}

/** Leave a room with a short fade: solved rooms celebrate in the hub, others just return. */
export function leaveRoom(n) {
  const ui = useUI.getState();
  const g0 = useGame.getState();
  // a fixed layer ends with its short summary video (once); the video then leads back to the hall
  if (n <= 7 && g0.solved.includes(n) && !roomFlag(g0, n, 'video')) {
    // first time out of a fixed room: offer the short summary video (watch or skip)
    ui.setSuccessOpen(false);
    useUI.setState({ videoOffer: n });
    return;
  }
  ui.setFading(true);
  ui.setSuccessOpen(false);
  setTimeout(() => {
    const g = useGame.getState();
    if (g.solved.includes(n)) g.completeRoom(n);
    else g.backToHub();
    useUI.getState().setFading(false);
  }, 650);
}

/**
 * Restart the whole game: progress, room states, journal, hints, timer and every bit of
 * on-screen state go back to how they were before the first click, and the team lands
 * on the opening screen. (Settings like sound/graphics and the local leaderboard stay.)
 */
export function resetGame() {
  try { document.exitPointerLock?.(); } catch { /* not locked */ }
  useUI.setState({
    hovered: null, standpoint: 'center', lookTarget: null, overlay: null, helpOpen: false, journalOpen: false,
    journalPing: 0, successOpen: false, fading: false, tutorialStep: 0, bubble: null, bubbleCollapsed: false,
    lastLines: null, hintOpen: false, resetOpen: false, videoOpen: null, videoOffer: null, spotlight: false, roomHints: {}, hintNew: false,
  });
  useGame.getState().newGame();
}

/** Record a found clue in the journal and point the team at it. */
export function findClue(id, line) {
  const g = useGame.getState();
  const isNew = !g.journal.includes(id);
  g.addJournal(id);
  if (isNew) {
    useUI.getState().pingJournal();
    useUI.getState().noteClue(id);
    if (line) useUI.getState().say('companion', line);
  }
  return isNew;
}

/** Milliseconds left on the 20-minute clock. Never negative; frozen once the game is won. */
export function remainingMs(s, now = Date.now()) {
  if (!s.startedAt) return GAME_MS;
  const end = s.finishedAt || s.pauseAt || now;
  return Math.max(0, GAME_MS - (end - s.startedAt) - s.penaltyMs + (s.pausedMs || 0));
}

export function elapsedMs(s, now = Date.now()) {
  if (!s.startedAt) return 0;
  return (s.finishedAt || s.pauseAt || now) - s.startedAt + s.penaltyMs - (s.pausedMs || 0);
}

export function formatTime(ms) {
  const total = Math.ceil(ms / 1000);
  const m = Math.floor(total / 60);
  const sec = total % 60;
  return `${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
}

/** Transient UI state (not saved). */
export const useUI = create((set, get) => ({
  hovered: null,
  setHovered: (hovered) => set({ hovered }),
  standpoint: 'center',
  setStandpoint: (standpoint) => set({ standpoint }),
  lookTarget: null, // { p: [x,y,z], key }
  lookAt: (p) => set({ lookTarget: { p, key: Date.now() } }),
  overlay: null,
  openOverlay: (overlay) => set({ overlay }),
  closeOverlay: () => set({ overlay: null }),
  helpOpen: false,
  setHelpOpen: (helpOpen) => set({ helpOpen }),
  journalOpen: false,
  setJournalOpen: (journalOpen) => set({ journalOpen }),
  journalPing: 0,
  pingJournal: () => set({ journalPing: Date.now() }),
  /** The clue just added to the journal – shown for a moment as "נוסף ליומן המשימה". */
  clueNote: null,
  noteClue: (id) => {
    const prev = get().clueNote;
    const now = Date.now();
    // two clues found by one click (room 3's status board) share one note
    const ids = prev && now - prev.key < 800 ? [...prev.ids, id] : [id];
    set({ clueNote: { ids, key: now } });
  },
  successOpen: false,
  setSuccessOpen: (successOpen) => set({ successOpen }),
  fading: false,
  setFading: (fading) => set({ fading }),
  tutorialStep: 0, // room-1 coach marks: 0 drag, 1 click, 2 done
  setTutorialStep: (tutorialStep) => set({ tutorialStep }),
  hintOpen: false,
  setHintOpen: (hintOpen) => set(hintOpen ? { hintOpen, hintNew: false } : { hintOpen }),
  /** Ping's "what to do" lines per room, collected as they come up; shown only in the hint panel. */
  roomHints: {},
  hintNew: false,
  addRoomHint: (n, text) => set((s) => {
    const cur = s.roomHints[n] || [];
    if (cur.includes(text)) return s;
    return { roomHints: { ...s.roomHints, [n]: [...cur, text] }, hintNew: !s.hintOpen };
  }),
  resetOpen: false,
  setResetOpen: (resetOpen) => set({ resetOpen }),
  toastMsg: null,
  toast: (text) => set({ toastMsg: { text, key: Date.now() } }),
  adminOpen: false,
  setAdminOpen: (adminOpen) => set({ adminOpen }),
  /** The layer video being watched (room number), or null. */
  videoOpen: null,
  /** A fixed room asking whether to watch its summary video (room number), or null. */
  videoOffer: null,
  openVideo: (videoOpen) => set({ videoOpen }),
  closeVideo: () => {
    const n = get().videoOpen;
    set({ videoOpen: null });
    // the videos are the summary after a solved layer: when it ends (or is skipped), back to the hall
    if (n) leaveRoom(n);
  },

  /* Speech bubbles: a short queue of lines, advanced by the player. */
  bubble: null, // { lines: [{ who, text }], i, key }
  voiceBusy: false, // a recorded line is playing right now
  bubbleCollapsed: false,
  lastLines: null,
  speak(lines, { replace = true } = {}) {
    let list = (Array.isArray(lines) ? lines : [lines]).map((l) => (typeof l === 'string' ? { who: 'companion', text: l } : l));
    // lines that tell the team what to do wait in the "רמז" panel instead of being said
    const g = useGame.getState();
    if (g.screen === 'room' && g.currentRoom) {
      const dir = directiveTexts(g.currentRoom);
      const kept = [];
      for (const l of list) {
        const d = l.who === 'companion' && dir.get(String(l.text).trim());
        if (!d) { kept.push(l); continue; }
        get().addRoomHint(g.currentRoom, l.text);
        if (d.retry) kept.push({ who: 'companion', text: RETRY_LINE });
      }
      list = kept;
      if (!list.length) return;
    }
    const cur = get().bubble;
    // Ping is in the middle of a sentence: the new line waits its turn instead of cutting her off
    // (only the newest waiting line is kept, so she never falls far behind the game)
    if (replace && cur && !get().bubbleCollapsed && get().voiceBusy) {
      const said = cur.lines.slice(0, cur.i + 1);
      const fresh = list.filter((l) => !said.some((s) => s.text === l.text));
      if (!fresh.length) return;
      const lines = [...said, ...fresh];
      set({ bubble: { ...cur, lines }, bubbleCollapsed: false, lastLines: lines });
      return;
    }
    if (!replace && cur) {
      set({ bubble: { ...cur, lines: [...cur.lines, ...list] }, bubbleCollapsed: false, lastLines: [...cur.lines, ...list] });
      return;
    }
    set({ bubble: { lines: list, i: 0, key: Date.now() }, bubbleCollapsed: false, lastLines: list });
  },
  say(who, text) {
    get().speak([{ who, text }]);
  },
  nextLine() {
    const b = get().bubble;
    if (!b) return;
    if (b.i < b.lines.length - 1) set({ bubble: { ...b, i: b.i + 1 } });
    else set({ bubbleCollapsed: true });
  },
  collapseBubble: () => set({ bubbleCollapsed: true }),
  replayBubble() {
    const lines = get().lastLines;
    if (lines) set({ bubble: { lines, i: 0, key: Date.now() }, bubbleCollapsed: false });
  },
}));
