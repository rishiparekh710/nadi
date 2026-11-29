# Tabiyat (તબિયત · तबीयत)

**Check your sugar and BP at home, guided step by step by voice in Gujarati, Hindi or English. Then just say the
number. Tabiyat tells you what it means, learns which of your meals send your sugar up, and alerts your family the
moment a reading is dangerous.**

India has about 10 crore people with diabetes and 31 crore with high BP (ICMR-INDIAB, 2023). Only about 1 in
13 people with high BP has it under control. Doctors say "check at home and note it down". Most older people
don't: the steps are fiddly, the apps are typed, in English and made for the young, and their children live in
another city.

Tabiyat is voice-first from start to finish:

1. **The guided check.** Papa taps "સુગર તપાસો" (check sugar). A 3D guide shows each step and reads it aloud:
   - wash your hands;
   - put a strip in the meter;
   - a quick click of the lancet;
   - let a drop form;
   - touch it to the strip.

   He moves on by saying "આગળ" ("next"), or "ફરી" ("again") to hear it once more. BP has its own guide: rest 5
   minutes, cuff on the bare arm, arm at heart level.
2. **Say the number.** At the end he says what the meter shows, for example "એકસો ચાલીસ" ("one forty"). Tabiyat
   judges it, says it back and saves it.
3. **Danger gets a plan, and the family.** For sugar under 70 or 250+, BP 180/120+, chest pain or stroke signs:
   - a full-screen guide is read aloud ("ત્રણ ચમચી ખાંડ ખાઓ…", "eat three teaspoons of sugar");
   - one tap calls 108 or the family;
   - the family's page turns red and beeps.
4. **Say anything else.** Meals ("બે થેપલા અને ચા", "two theplas and tea"), medicine ("દવા લીધી", "took my
   medicine") and questions ("શું ખાવાથી સુગર વધે છે?", "what food raises my sugar?").
5. **Learns from his own meals.** After a few days: "after thepla and tea your sugar went to 216 on average; after
   bajra rotla, sabzi and chaas only 144."

## Run it

```bash
docker compose up        # then open http://localhost:8080
```

No keys and no sign-up are needed. To try it:

1. Pick a language and type a name (or speak it). Tap **"Try with a sample week"** to load a made-up week (labelled
   as sample) so the meal insight has something to show.
2. Tap **Check sugar** and follow the steps. Speak "next", or tap. At the end, say a number, or type it. Try
   **62** to see the emergency guide.
3. Open the family link (at the bottom of home) in another tab or phone and tap "Turn on alert sound". New
   dangerous readings appear there within 2 seconds.

Without Docker: `npm install && npm start` (Node 22.13+). For development, run `npm run server` and `npm run dev`.

Listening uses the browser's own speech recognition, so use Chrome or Edge on Android or a computer. The microphone
needs `https` or `localhost`. Every voice step also has a button and a text box.

## How it works

- **Listening:** the browser's Web Speech API (`gu-IN`, `hi-IN`, `en-IN`), free and keyless. The recogniser's 4
  guesses are tried in turn. With `SARVAM_API_KEY` set on the server, browsers that can't listen record a few
  seconds for Sarvam to transcribe. Without the key, that feature shows "key not set".
- **Understanding:** no AI model and no internet. Readings, meals and pills follow a few spoken shapes:
  - [src/lib/parse.ts](src/lib/parse.ts) reads Gujarati script, Devanagari and Latin letters alike
    ([translit.ts](src/lib/translit.ts));
  - it knows every number from 1 to 100 in Gujarati and Hindi, plus "ekso vis", "do sau", "one forty"
    ([numbers.ts](src/lib/numbers.ts));
  - it knows about 90 dishes ([foods.ts](src/lib/foods.ts));
  - it understands "next / again / back" in three languages ([checks.ts](src/lib/checks.ts)).
- **Judging:** the usual published targets ([judge.ts](src/lib/judge.ts)). Sugar uses ADA targets: 80–130 before
  meals, under 180 after, under 70 is low. BP uses ACC/AHA and the Indian guidelines: 180/120 is a crisis. It's a
  diary, not a doctor, and never changes medicine.
- **Insight:** each meal is paired with the first sugar reading 45 minutes to 4 hours later
  ([insight.ts](src/lib/insight.ts)).
- **Talking back:** browser speech synthesis. Every line and emergency step is written in three languages
  ([i18n.ts](src/lib/i18n.ts)).
- **Family:** a read-only link (`/f/<code>`). The phone's write key never leaves the phone. The page checks for new
  entries every 2 seconds.
- **Storage:** saved on the phone first, sent when online.
  - `docker compose up` uses SQLite on Node's built-in `node:sqlite`, with no packages.
  - The live link on Vercel uses Neon Postgres when `DATABASE_URL` is set. Until then it keeps diaries in memory
    (they may reset).
  - Both use one API ([server/api.mjs](server/api.mjs)).

## What it depends on, and what if that changes

| Piece | Today | If it gets costly or stops |
|---|---|---|
| Speech to text | Browser recognisers, free | Sarvam already wired in (optional key); buttons and typing always work |
| Understanding | Our own code, on the phone | Nothing to pay; an LLM could be added later for free-form questions |
| Text to speech | Browser voices, free | Text is always on screen; Sarvam/ElevenLabs could add warmer voices |
| 3D guide | three.js (MIT), runs on the phone | Falls back to flat drawings without WebGL |
| Server | One small Node process + SQLite, or Vercel + Neon free tier | Any VPS; the diary also lives on the phone |
| Alerts | Family page + WhatsApp link | WhatsApp Business API or SMS for push when someone pays |

## Built during the hackathon, and what was reused

Round 2 asks for our own code written during the hackathon. To be transparent about it:

- **Written during the hackathon (27–29 Nov 2026):** about 3,100 lines of app code plus 400 lines of tests:
  - everything in `src/` (parser, numbers, scripts, foods, judging, insight, replies, guided checks, all screens);
  - `server/` and `api/`;
  - `tests/` and `eval/`.

  See the git history.
- **Adapted from my own earlier prototype (built 8–10 Nov 2026, before the hackathon):** `public/vendor/guide3d.js`
  and `public/vendor/art.js`, the 3D clay-hand scenes for a finger-prick test (about 540 lines). For Tabiyat they
  were recoloured, given Indian skin tones, had the kit code removed, and had their labels translated. The rest of
  that prototype was not used.
- **Third-party:** three.js (MIT), React (MIT), Noto fonts (OFL, from Google Fonts).

## Checks

```bash
npm test            # 89 parser/logic tests (vitest) + 6 server tests (node:test)
npm run typecheck
npm run eval        # the parser's exam on eval/sentences.tsv: add real spoken sentences there
```

CI runs all of these and boots `docker compose up` with no keys ([.github/workflows/ci.yml](.github/workflows/ci.yml)).

## Not done yet

- **Gujarati and Hindi wording:** we wrote it; a native speaker should check it before launch.
- **Accuracy on real speech** isn't measured yet. The exam is ready ([eval/sentences.tsv](eval/sentences.tsv)).
- **Next:** medicine reminders, a one-page report for the doctor, more languages, and reading the meter's screen with
  the camera.

Tabiyat is a diary, not a doctor. In an emergency, call 108.

MIT licence.
