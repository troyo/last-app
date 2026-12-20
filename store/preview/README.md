# App Store preview video

Built from the real simulator clips in `store/preview-raw/` (Apple only allows captured app footage).

1. In a work folder next to `page.html`, `render.js`, `scenes.json`, `endbg.jpg`: copy `assets/icon.png` and `store/fonts/*.otf`.
2. Backdrop frames: `ffmpeg -i assets/video/opening-loop.mp4 -vf scale=864:1536 -q:v 3 film/%04d.jpg`
3. Clip frames, per clip: `ffmpeg -i store/preview-raw/NAME.mp4 -vf fps=30,scale=636:-2 -q:v 2 clips/NAME/%04d.jpg`
4. `node render.js` writes `frames/`; pass times (seconds) to render only stills.
5. Encode 886x1920, 30 fps, H.264 High 4.0 ~10 Mbps, stereo AAC 256k, under 30 s, with `music.mp3`.

`scenes.json` is the edit: each entry is a clip, when it starts in the video, the offset into the clip, and the headline (null keeps the last one).
Music: made on Higgsfield (ElevenLabs Music v2.5), instrumental.
