# How-to video recorder

Records the short tutorial videos on `how-to.html` (files in `assets/video/`).

The site runs in a headless browser against `mock-supabase.js`, a stand-in for the database with **made-up** houses, owners
and 555 phone numbers. Nothing behind the real login is used, so the videos are safe to keep in this public repo.
`overlay.js` adds the title cards, captions, the big pointer and the "Sample data" badge. Each file in `videos/` is one
video: its title card, its end card, and the clicks and captions in between.

Re-record after the app's screens change:

```sh
cd tools/tutorials
npm i --no-save playwright leaflet@1.9.4 leaflet.markercluster@1.5.3
node rec.js 4-call            # writes raw/4-call.webm and raw/4-call.trim
t=$(cat raw/4-call.trim)
ffmpeg -y -ss $t -i raw/4-call.webm -an -c:v libx264 -preset slow -crf 27 -pix_fmt yuv420p -r 25 \
  -movflags +faststart -tune stillimage ../../assets/video/4-call.mp4
ffmpeg -y -ss 1.2 -i ../../assets/video/4-call.mp4 -frames:v 1 -q:v 4 ../../assets/video/4-call.jpg
```

Then update the written steps for that video in `how-to.html` if they changed.
