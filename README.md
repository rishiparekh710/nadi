# Nadi (નાડી · नाड़ी)

**Your sugar and BP, in your own voice.** Nadi walks older Indians through every home check by voice in Gujarati,
Hindi or English, tracks what they eat, learns which meals raise *their* sugar, ends every check with what to do
next, and alerts the family the moment a reading is dangerous.

*Nadi* is the pulse: the first thing an Indian vaidya checks.

India has about 10 crore people with diabetes and 31 crore with high BP (ICMR-INDIAB, 2023). Only about 1 in
13 people with high BP has it under control. Doctors say "check at home and note it down". Most older people
don't: the steps are fiddly, the apps are typed, in English and made for the young, and their children live in
another city.

## The experience

1. **Welcome, one question at a time.** Language, name (spoken), what to keep an eye on, and who to tell. Each
   question is read aloud.
2. **Today.** A greeting, the last reading on a gauge with the 80–180 target band, and two guided checks.
   **For you** holds the day's recommendations.
3. **The guided check.** A 3D guide shows each step of a finger-prick sugar test, or a BP check with a 5-minute rest
   timer, and reads it aloud. The person moves through it by voice ("આગળ" next, "ફરી" again, "પાછળ" back) because
   their hands are busy. At the end they say the number on the meter.
4. **The result, then what to do next.** The reading on the gauge, what it means, and recommendations from their
   own diary:
   - "take a 15-minute walk";
   - "try tea without sugar: after thepla and tea your sugar averaged 216";
   - "dinner: bajra rotla, sabzi and chaas, your best so far";
   - "check sugar at 3:00 (two hours after lunch)";
   - "show this week to your doctor".
5. **Food.** Meals are spoken ("બે થેપલા અને ચા", "two theplas and tea"). Each one shows roughly how heavy it is on
   sugar, the approximate carbs, and once measured, the sugar that followed. Their own meals are ranked by what they
   did to their sugar.
6. **Trends.** Seven days of sugar or BP against the target band, the averages, and the full history.
7. **Family.** A read-only link sent on WhatsApp. The family page updates every 2 seconds. A dangerous reading turns
   it red, beeps and offers "Call Papa". There is also a one-message weekly summary for the doctor.
8. **Danger gets a plan.** For sugar under 70 or 250+, BP 180/120+, chest pain, stroke signs or dizziness, a
   full-screen guide is read aloud with one tap to 108 or the family.

9. **Care near you.** Every check ends with how soon to see a doctor, from the same published lines: emergency (call
   108, nearest hospitals), this week, within a month, or the routine check-up every 3 to 6 months. One tap lists nearby
   hospitals or clinics with directions (OpenStreetMap, no key); "find a doctor" works by voice. It does not diagnose.

10. **Daily reminders.** Fasting sugar, BP, medicine and after-lunch sugar, at your own times. A due check is spoken,
    notified and shown on Today while the app is open; one tap adds the same daily alarms to the phone's calendar, so
    they ring when it is closed (no push server or key needed).

11. **Food and medicine after every check.** Nadi asks "what did you eat before this check?" and "did you take your
    medicine?" and takes the answer by voice. A meal told this way is placed an hour or two before the reading (an
    estimate). The Food tab keeps a list of the person's medicines to tick each day. It never suggests a medicine or dose.

**When to speak** is never a guess: amber while Nadi is talking or the mic is starting, then a large green "Speak
now" with a chime, shown only once the microphone is really recording.

The centre mic takes anything: a reading, a meal, "took my medicine", "how was my week?", "what raises my sugar?"

## Run it

```bash
docker compose up        # then open http://localhost:8080
```

No keys and no sign-up are needed. To try it:

1. Go through the welcome, then choose **"Explore with a sample week"**. The made-up week is clearly labelled.
2. Tap **Check sugar**, follow the steps (say "next" or tap), and type or say a number at the end. Try **62** for the
   emergency guide.
3. On the **Family** tab, open "See what they see" in another tab. Dangerous readings appear there within 2 seconds.

Live: **https://nadi-voice.vercel.app**

Without Docker: `npm install && npm start` (Node 22.13+). For development, run `npm run server` and `npm run dev`.
Listening uses the browser's own speech recognition, so use Chrome or Edge on Android or a computer. The microphone
needs `https` or `localhost`. Every voice step also has buttons and a text box.

## How it works

- **Listening:** the browser's Web Speech API (`gu-IN`, `hi-IN`, `en-IN`), free and keyless. With `SARVAM_API_KEY`
  set on the server, browsers that can't listen record a few seconds for Sarvam to transcribe. Without the key, that
  feature shows "key not set".
- **Understanding:** no AI model and no internet. A rule-based parser handles readings, meals, medicine, symptoms and
  questions:
  - it reads Gujarati script, Devanagari and Latin letters alike ([src/lib/parse.ts](src/lib/parse.ts),
    [translit.ts](src/lib/translit.ts));
  - it knows every number from 1 to 100 in Gujarati and Hindi ([numbers.ts](src/lib/numbers.ts));
  - it knows about 90 dishes, with approximate carbs per usual helping ([foods.ts](src/lib/foods.ts));
  - it understands next / again / back ([checks.ts](src/lib/checks.ts)).
- **Judging:** published targets ([judge.ts](src/lib/judge.ts)). Sugar uses ADA targets: 80–130 fasting, under 180
  after meals, under 70 is low. BP uses ACC/AHA and the Indian guidelines: 180/120 is a crisis.
- **Recommendations** ([advice.ts](src/lib/advice.ts)):
  - Every number comes from the person's own readings. Meals are paired with the sugar reading 45 minutes to 4 hours
    later ([insight.ts](src/lib/insight.ts)).
  - The rest is standard home-care advice: when to check, a short walk after meals, cutting sugar in tea, and taking
    a week out of range to the doctor.
  - It never touches medicine doses.
- **Talking back: a real voice, baked in.** Every line is split into short pieces: fixed phrases, number words and
  food names ([speech.ts](src/lib/speech.ts)). "સુગર 140, થોડી વધારે છે" plays as "સુગર" + "એકસો" + "ચાલીસ" + "થોડી
  વધારે છે", with the silence between clips trimmed. So about 1,100 clips cover everything Nadi says in three
  languages ([voicelines.ts](src/lib/voicelines.ts); `tests/voice.test.ts` proves it).
  - `npm run voices` records them once with ElevenLabs into `public/voice/`: voice "Sarah", Gujarati on `eleven_v4`
    and Hindi on `eleven_flash_v2_5`, about 7,700 credits.
  - The app then plays the files, with no key at run time.
  - Any line without a recording is read by the phone's own voice.
- **It talks first.** The mic asks "શું કરવું છે?" ("what would you like to do?") and keeps listening after each answer.
  - "સુગર તપાસવી છે" ("I want to check my sugar") starts the guided check.
  - "હવે શું કરું?" ("what should I do now?") reads out the recommendations.
  - Every check ends by saying the result and then what to do next.
- **Storage:** saved on the phone first, sent when online.
  - `docker compose up` uses SQLite on Node's built-in `node:sqlite`.
  - The live link uses Neon Postgres when `DATABASE_URL` is set, and memory until then.
  - Both use one API ([server/api.mjs](server/api.mjs)).

## What it depends on, and what if that changes

| Piece | Today | If it gets costly or stops |
|---|---|---|
| Speech to text | Browser recognisers, free | Sarvam already wired in (optional key); buttons and typing always work |
| Understanding, judging, recommendations | Our own code, on the phone | Nothing to pay; an LLM could add free-form answers later |
| Text to speech | ElevenLabs clips recorded once and shipped with the app (no key at run time); browser voice for anything not recorded | Already paid for: the clips are files. A new language costs a few thousand characters once |
| 3D guide | three.js (MIT) on the phone | Falls back to flat drawings without WebGL |
| Icons, fonts | Lucide (ISC); Instrument Serif, Inter, Anek, Noto (OFL) | Bundled or swappable |
| Server | One small Node process + SQLite, or Vercel + Neon free tier | Any VPS; the diary also lives on the phone |
| Alerts | Family page + WhatsApp link | WhatsApp Business API or SMS for push when someone pays |
| Nearby doctors | Photon (photon.komoot.io), free OpenStreetMap search; only a location rounded to about 100 m is sent, and only on tap | A Google Maps search link is always there; a paid places API or a verified doctor list later |

## Built during the hackathon, and what was reused

Round 2 asks for our own code written during the hackathon. To be transparent about it:

- **Written during the hackathon (27–30 Nov 2026), about 5,700 lines plus 650 lines of tests:**
  - everything in `src/`: parser, numbers, scripts, foods and carbs, judging, insight, recommendations, guided checks
    and every screen;
  - `server/` and `api/`;
  - `tests/` and `eval/`.

  See the git history.
- **Adapted from my own earlier prototype (built 8–10 Nov 2026, before the hackathon):** `public/vendor/guide3d.js`
  and `public/vendor/art.js`, the 3D clay-hand scenes for a finger-prick test (about 540 lines). For Nadi they were
  recoloured, given Indian skin tones, had the kit code removed, and had their labels translated. The rest of that
  prototype was not used.
- **Third-party:** three.js (MIT), React (MIT), lucide-react (ISC), and Google Fonts (OFL). The welcome photo
  (`public/hero.jpg`) is cropped from the author's design mock-up; it is an illustration, not a Nadi user.

## Checks

```bash
npm test            # 146 parser, logic, recommendation, voice, care, reminder and follow-up tests (vitest) + 6 server tests (node:test)
npm run typecheck
npm run eval        # the parser's exam on eval/sentences.tsv: add real spoken sentences there
npm run voices -- --dry-run   # how many voice clips and ElevenLabs characters; without --dry-run it records them
```

CI runs all of these and boots `docker compose up` with no keys ([.github/workflows/ci.yml](.github/workflows/ci.yml)).

## Not done yet

- **Gujarati and Hindi wording:** we wrote it; a native speaker (ideally a clinician) should check it before launch.
- **Accuracy on real elderly speech** isn't measured yet. The exam is ready ([eval/sentences.tsv](eval/sentences.tsv)).
- **Carb values are approximate** per usual helping: shown for awareness, not as a prescription.
- **Next:** Nadi on WhatsApp (send a voice note, get one back; alerts and reminders as messages; a photo of the meter
  read automatically), a 20-family pilot in Anand, and Marathi, Tamil and Bengali. See the last slide of the deck.

Nadi is a diary, not a doctor. In an emergency, call 108.

Voice by [ElevenLabs](https://elevenlabs.io) (built-in voice "Sarah", recorded once with `npm run voices`; the free plan's
credit line is shown in the app). Lines not yet recorded use the phone's own voice.

MIT licence.
