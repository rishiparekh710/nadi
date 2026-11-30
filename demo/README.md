# How the demo video was made

The video is the live app, screen-recorded in a headless browser. Nothing in it is mocked up except the microphone.

- `stage.html` lays out the scene: captions on the left, Papa's phone (the real app in a frame) on the right, and
  Riya's phone (the real family link) for the alert.
- `hook.js` is injected before the app loads. It does two things:
  - it logs every sound the app plays, so the soundtrack is rebuilt exactly;
  - it stands in for the phone's speech recognition. A computer here has no microphone, so Papa's answers
    are handed to the app as text, at the point where the phone's recogniser would put them. The video says so on
    screen. Everything after that, the understanding, the replies and Nadi's voice, is the real app.
- `narr.mjs` records the English narration once with ElevenLabs (built-in voice "George"; needs `ELEVENLABS_API_KEY`).
- `record.mjs` runs it: `npm run build`, copy `stage.html` and `narr/` into `dist/`, start the server, then
  `node demo/record.mjs http://localhost:8080`. It writes frames and `audio.wav` to `demo/take/`, joined with ffmpeg.

Recording it caught two real bugs in voice setup, fixed in the same commit: "next" after saying your name was ignored,
and "બંને" (both) and "નમૂનો" (sample) weren't recognised.
