# How-to video recorder

Records the five short tutorial videos on `how-to.html` (files in `assets/video/`), with a spoken voice-over.

The site runs in a headless browser against `mock-supabase.js`, a stand-in for the database with **made-up** houses, owners
and 555 phone numbers. Nothing behind the real login is used, so the videos are safe to keep in this public repo.
`overlay.js` adds the title cards, captions, the big pointer and the "Sample data" badge. Each file in `videos/` is one
video: its title card, its end card, and the clicks and captions in between.

## Voice-over

Every caption is also spoken. The voice is **Brandon (Warm, Calm American Narrator)** from ElevenLabs
(voice id `TN1kP6pZcw9FN1fZzGwC`, model `eleven_v4`, each line prefixed with `[warmly] `).

- `voice/<video>/NN.mp3` is the spoken take for line NN of that video.
- `voice/<video>/lines.json` lists the exact text each take says. A take is only used when its text matches the
  caption exactly, so if you change a caption, make a new take for that line (or the video falls back to silence there).
- The lines of a video are the title (`title[1]` + "."), every `h.cap` / `h.say` caption (HTML stripped),
  and the end card (`end[1]` + ". " + `end[2]`). `node rec.js <video>` writes them to `raw/<video>.lines.json`.

`rec.js` waits on each caption for as long as its take lasts, so the picture follows the voice.

## Re-record after the app's screens change

```sh
cd tools/tutorials
npm i --no-save playwright leaflet@1.9.4 leaflet.markercluster@1.5.3
node rec.js 3-call     # records raw/3-call.webm, raw/3-call.trim and raw/3-call.lines.json
node build.js 3-call   # mixes the voice in, writes ../../assets/video/3-call.mp4 and .jpg
```

`build.js` prints how many lines were narrated (for example `3-call 14/14 lines narrated`).
Then update the written steps for that video in `how-to.html` if they changed.
