# Ping's voice (same as the videos)

Ping's 104 in-game lines are recorded with the same voice as the intro film and the layer videos:
Google AI Studio → Generate speech, Gemini 3.8 Flash TTS, voice **Kira**, same style prompt (see the layer video README).

1. `chunks.json` groups the lines (text from `../lines.tsv`, with niqqud) into 12 recordings, `P_01.wav` … `P_12.wav`, one line per paragraph.
2. `python3 process.py P_*.wav` finds each line inside a recording (`dp.py`: silence gaps matched to the expected length of each line),
   adds the hologram colour used in the videos, normalises loudness and writes `out/<key>.mp3`.
3. Copy `out/*.mp3` to `public/voice/` and update the durations in `public/voice/index.json`.

Glitch's two lines stay on the edge-tts male voice (`../generate.sh`), on purpose: he is a different character.
Do not run `../generate.sh` for Ping's lines; it would bring back the old voice.
