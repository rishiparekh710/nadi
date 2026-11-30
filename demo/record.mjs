// node record.mjs <base> : records the stage (screencast frames + the rebuilt soundtrack) into demo/take
import { spawn } from 'node:child_process';
import { writeFileSync, readFileSync, mkdirSync, rmSync } from 'node:fs';
const base = process.argv[2] ?? 'http://localhost:8106';
const OUT = 'demo/take';
rmSync(OUT, { recursive: true, force: true });
mkdirSync(`${OUT}/frames`, { recursive: true });
const port = 9420;
const b = spawn('C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', ['--headless=new', `--remote-debugging-port=${port}`, '--user-data-dir=demo/prof', '--no-first-run',
  '--autoplay-policy=no-user-gesture-required', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--window-size=1920,1080', '--hide-scrollbars', 'about:blank'], { stdio: 'ignore' });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let t; for (let i = 0; i < 80 && !t; i++) { try { t = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((x) => x.type === 'page'); } catch { await sleep(250); } }
const ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise((r) => ws.addEventListener('open', r, { once: true }));
let n = 0; const w = new Map();
const frames = [];
ws.addEventListener('message', (m) => {
  const x = JSON.parse(m.data);
  if (x.id && w.has(x.id)) { w.get(x.id)(x); w.delete(x.id); return; }
  if (x.method === 'Page.screencastFrame') {
    const i = frames.length + 1, name = `f${String(i).padStart(5, '0')}.jpg`;
    writeFileSync(`${OUT}/frames/${name}`, Buffer.from(x.params.data, 'base64'));
    frames.push({ name, ts: x.params.metadata.timestamp });
    ws.send(JSON.stringify({ id: 900000 + i, method: 'Page.screencastFrameAck', params: { sessionId: x.params.sessionId } }));
  } else if (x.method === 'Runtime.consoleAPICalled' && x.params.type === 'warning') {
    console.log('  ', x.params.args.map((a) => a.value).join(' '));
  } else if (x.method === 'Runtime.exceptionThrown') {
    console.log('  page error:', x.params.exceptionDetails.exception?.description?.slice(0, 200));
  }
});
const send = (method, params = {}) => new Promise((ok) => { const i = ++n; w.set(i, ok); ws.send(JSON.stringify({ id: i, method, params })); });
const js = async (e) => { const r = await send('Runtime.evaluate', { expression: e, awaitPromise: true, returnByValue: true }); if (r.result?.exceptionDetails) console.log('eval error', JSON.stringify(r.result.exceptionDetails).slice(0, 300)); return r.result?.result?.value; };
await send('Page.enable'); await send('Runtime.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false });
await send('Page.addScriptToEvaluateOnNewDocument', { source: readFileSync('demo/hook.js', 'utf8') });
await send('Page.navigate', { url: `${base}/stage.html` }); await sleep(3000);
console.log('prepare:', await js('prepare()'));
await sleep(1500);
await send('Page.startScreencast', { format: 'jpeg', quality: 88, maxWidth: 1920, maxHeight: 1080, everyNthFrame: 1 });
await sleep(600);
const res = await js('run()');
await sleep(400);
await send('Page.stopScreencast');
console.log('marks (s from start):', Object.fromEntries(Object.entries(res.marks).map(([k, v]) => [k, ((v - res.marks.start) / 1000).toFixed(1)])));
console.log('notes:', res.notes.length ? res.notes : 'none');
console.log('frames:', frames.length);
// soundtrack from the first frame to the last
const t0 = frames[0].ts * 1000, t1 = frames.at(-1).ts * 1000 + 1500;
console.log('mix:', await js(`JSON.stringify(mix(${t0}, ${t1}))`));
const bytes = (await js('__pcm.byteLength'));
const parts = [];
for (let i = 0; i < bytes; i += 3_000_000) parts.push(Buffer.from(await js(`pcmChunk(${i}, 3000000)`), 'base64'));
const pcm = Buffer.concat(parts);
const hdr = Buffer.alloc(44);
hdr.write('RIFF', 0); hdr.writeUInt32LE(36 + pcm.length, 4); hdr.write('WAVE', 8); hdr.write('fmt ', 12); hdr.writeUInt32LE(16, 16);
hdr.writeUInt16LE(1, 20); hdr.writeUInt16LE(1, 22); hdr.writeUInt32LE(48000, 24); hdr.writeUInt32LE(96000, 28); hdr.writeUInt16LE(2, 32); hdr.writeUInt16LE(16, 34);
hdr.write('data', 36); hdr.writeUInt32LE(pcm.length, 40);
writeFileSync(`${OUT}/audio.wav`, Buffer.concat([hdr, pcm]));
// frame list for ffmpeg (each frame held until the next)
let list = '';
frames.forEach((f, i) => { const d = i < frames.length - 1 ? frames[i + 1].ts - f.ts : 1.5; list += `file 'frames/${f.name}'\nduration ${d.toFixed(4)}\n`; });
list += `file 'frames/${frames.at(-1).name}'\n`;
writeFileSync(`${OUT}/frames.txt`, list);
console.log('length:', ((t1 - t0) / 1000).toFixed(1), 's');
ws.close(); b.kill();
