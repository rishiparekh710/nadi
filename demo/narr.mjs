// Narration for the demo video: one mp3 per line, George (built-in voice). Needs ELEVENLABS_API_KEY.
// A line already on disk is not generated again.
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
const key = process.env.ELEVENLABS_API_KEY;
if (!key) throw new Error('ELEVENLABS_API_KEY not set');
const GEORGE = 'JBFqnCBsd6RMkjVDRZzb';
export const LINES = {
  n0: 'Ten crore Indians have diabetes. Thirty-one crore have high blood pressure. Doctors say: check at home. But for older people, the steps are fiddly, and every app is typed, in English.',
  n1: 'This is Nadi. It talks you through every check, in Gujarati, Hindi or English. You just speak.',
  n2: 'Setting it up is a short conversation. Papa answers in Gujarati.',
  n3: 'His home screen. One tap, and Nadi reads out his day.',
  n4: "Now a sugar check. Each step is shown, and read aloud. His hands are busy with the lancet, so he just says 'aagal': next.",
  n5: 'At the end, he says the number on his meter.',
  n6: 'Then Nadi asks what he ate, so it learns which meals raise his sugar.',
  n7: "When a reading is dangerous, Nadi doesn't just show a number. On the right is his daughter Riya's phone, in another city.",
  n8: 'No typing, and no English needed. Nadi runs in the browser and starts with no keys. Its voice was recorded once with ElevenLabs, so speaking costs nothing. Next: Nadi on WhatsApp. Try it at nadi-voice dot vercel dot app.',
};
mkdirSync('demo/narr', { recursive: true });
let chars = 0;
for (const [id, text] of Object.entries(LINES)) {
  const out = `demo/narr/${id}.mp3`;
  if (existsSync(out)) { console.log(id, 'kept'); continue; }
  const r = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${GEORGE}?output_format=mp3_44100_128`, {
    method: 'POST', headers: { 'xi-api-key': key, 'content-type': 'application/json' },
    body: JSON.stringify({ text, model_id: 'eleven_multilingual_v2', voice_settings: { stability: 0.5, similarity_boost: 0.8, style: 0.15, use_speaker_boost: true } }),
  });
  if (!r.ok) { console.log(id, 'failed', r.status, (await r.text()).slice(0, 160)); break; }
  writeFileSync(out, Buffer.from(await r.arrayBuffer()));
  chars += text.length;
  console.log(id, 'ok', text.length, 'chars');
}
console.log('characters sent:', chars);
