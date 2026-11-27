# Tabiyat (તબિયત · तबीयत)

**A sugar and BP diary you speak to in Gujarati, Hindi or English. It learns which of your meals send your sugar
up, and it alerts your family the moment a reading is dangerous.**

India has about 10 crore people with diabetes and 31 crore with high BP (ICMR-INDIAB, 2023). Only about 1 in
13 people with high BP has it under control. Most are told to "check and note down your readings". Most don't,
because the apps are typed, in English and built for the young. Their children live in another city and find
out late.

Tabiyat is one big button. Papa taps it and says what he'd tell the family:

| He says | Tabiyat hears | It says back |
|---|---|---|
| "સવારે નરણા કોઠે સુગર 120" | Sugar 120, fasting | "સરસ! ખાલી પેટે સુગર 120. બરાબર છે." |
| "બે થેપલા અને ચા" | Breakfast: 2 thepla, tea | "નોંધી લીધું… ગયા વખતે આ ખાધા પછી સુગર 216 હતી." |
| "बीपी 150 बाय 95" | BP 150/95 | "बीपी 150 बाय 95. ज़्यादा है. आराम कीजिए…" |
| "શું ખાવાથી સુગર વધે છે?" | A question | "ચા અને થેપલા ખાધા પછી સુગર સરેરાશ 216 સુધી ગઈ. છાશ, રોટલો અને શાક પછી ફક્ત 144." |
| "સુગર 62 છે, ચક્કર આવે છે" | Low sugar and dizzy | A full-screen guide read aloud ("ત્રણ ચમચી ખાંડ ખાઓ…"), a 108 button, and a live alert on his son's phone |

## Run it

```bash
docker compose up        # then open http://localhost:8080
```

No keys and no sign-up are needed. To try it:

1. Pick a language, type a name, and tap **"Try with a sample week"**. This loads a made-up week (labelled as such) so
   the "what raises your sugar" card has something to show.
2. Tap the microphone and speak. Or tap one of the example sentences if your browser can't listen, or type with
   "Type instead".
3. Open the family link (bottom of the screen) in another tab or on another phone, and tap "Turn on alert
   sound". Then say or type "sugar 62" on the first screen. The family page flashes red, beeps and speaks.

Without Docker: `npm install && npm start` (Node 22.13+). For development, run `npm run server` and `npm run dev`.

Listening uses the browser's own speech recognition, so use Chrome or Edge on Android or a computer. The
microphone needs `https` or `localhost`. To try it on a phone over the network, use the live link or an
https tunnel.

## How it works

- **Listening:** the browser's Web Speech API in `gu-IN`, `hi-IN` or `en-IN`. It costs nothing and needs no key.
  The recogniser gives up to 4 guesses, and the app uses the first one that makes sense. If a browser can't
  listen and the server has `SARVAM_API_KEY`, the phone records a few seconds and the server transcribes them with
  Sarvam. Without the key, that feature shows "key not set" and the rest works.
- **Understanding:** this needs no AI model and no internet. People say readings, meals and pills in a few fixed
  shapes, so a rule-based parser handles them ([src/lib/parse.ts](src/lib/parse.ts)):
  - Gujarati script, Devanagari and Latin letters are all turned into one Latin spelling
    ([translit.ts](src/lib/translit.ts)).
  - Every number from 1 to 100 is known in Gujarati and Hindi, plus "ekso vis", "do sau", "one forty"
    ([numbers.ts](src/lib/numbers.ts)).
  - About 90 everyday dishes are known by their Gujarati, Hindi and English names ([foods.ts](src/lib/foods.ts)).
  - It understands "no sugar" ("ખાંડ વગરની ચા"), endings stuck onto Gujarati words ("છાતીમાં"), and symptoms
    (chest pain, breathlessness, stroke signs, dizziness).
- **Judging a reading:** the usual published targets ([judge.ts](src/lib/judge.ts)):
  - Sugar: ADA targets of 80–130 fasting and under 180 after meals. Under 70 is low and 250+ is an alert.
  - BP: 180/120 and above is a crisis.

  The app is a diary, not a doctor. It never changes medicine.
- **The insight:** each meal is linked to the first sugar reading 45 minutes to 4 hours after it, so the app learns
  what each meal does to *this* person ([insight.ts](src/lib/insight.ts)).
- **Talking back:** the browser's speech synthesis. All replies and emergency guides are written in three languages
  ([i18n.ts](src/lib/i18n.ts)).
- **Family:** the server keeps the diary in SQLite (Node's built-in `node:sqlite`, no packages) and pushes new
  entries to the family page over server-sent events. The family link is read-only, and the phone's write key
  never leaves the phone.
- **Offline:** everything is saved on the phone first and sent when there's signal (PWA, service worker).

## What it depends on, and what if that changes

| Piece | Today | If it gets costly or stops |
|---|---|---|
| Speech to text | Browser (Google/Apple/Microsoft recognisers), free | Sarvam already wired in (key optional); typing and tap-examples always work |
| Understanding | Our own code, on the phone | Nothing to pay. An LLM could be added later for free-form questions |
| Text to speech | Browser voices, free | Text is always on screen too; Sarvam/ElevenLabs could be added for warmer voices |
| Server | One small Node process + SQLite file | Any VPS or free tier. The diary also lives on the phone |
| Alerts | Family page (live) + WhatsApp link | WhatsApp Business API or SMS for push when someone pays |

## Checks

```bash
npm test            # 87 parser/logic tests (vitest) + 4 server tests (node:test)
npm run typecheck
npm run eval        # the parser's exam on eval/sentences.tsv: add real spoken sentences there
```

CI runs all of these and boots `docker compose up` with no keys
([.github/workflows/ci.yml](.github/workflows/ci.yml)).

## Layout

| Path | What |
|---|---|
| `src/lib/` | Everything that thinks: parser, numbers, scripts, foods, judging, insight, replies, the conversation turn. Pure and tested |
| `src/app/` | The phone's storage and sync, listening and speaking |
| `src/screens/` | Setup, the diary, the family page |
| `server/` | API, SQLite and the family's live feed |
| `tests/`, `eval/` | Tests and the parser exam |

## Not done yet

- Gujarati and Hindi wording: we wrote it; a native speaker should check it before launch.
- The accuracy of real speech is not yet measured. The exam is ready for spoken sentences
  ([eval/sentences.tsv](eval/sentences.tsv)).
- Next: medicine reminders, a one-page report for the doctor, more languages (Marathi, Tamil, Bengali), and photos
  of the glucometer screen.

Tabiyat is a diary, not a doctor. In an emergency, call 108.

MIT licence.
