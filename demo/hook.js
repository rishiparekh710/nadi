// Injected into every frame before the app loads: logs every sound the page plays (so the video's audio can be
// rebuilt exactly), and, inside the app, stands in for the phone's speech recognition: the stage hands it Papa's words.
(() => {
  let top = window;
  try { if (window.top.document) top = window.top; } catch { /* other origin */ }
  const log = (top.__alog ??= []);
  const where = location.pathname.startsWith('/stage') ? 'stage' : location.pathname.startsWith('/f/') ? 'family' : 'app';
  const lead = (c, when) => (when ? Math.max(0, when - c.currentTime) : 0) * 1000;
  const S = AudioBufferSourceNode.prototype, sStart = S.start, sStop = S.stop;
  S.start = function (when, offset) {
    this.__e = { kind: 'buf', where, wall: Date.now() + lead(this.context, when), buf: this.buffer, offset: offset || 0 };
    this.__e.dur = this.buffer ? this.buffer.duration - this.__e.offset : 0;
    log.push(this.__e);
    return sStart.apply(this, arguments);
  };
  S.stop = function (when) {
    if (this.__e && this.__e.stopWall === undefined) this.__e.stopWall = Date.now() + lead(this.context, when);
    return sStop.apply(this, arguments);
  };
  const O = OscillatorNode.prototype, oStart = O.start, oStop = O.stop;
  O.start = function (when) {
    this.__e = { kind: 'osc', where, wall: Date.now() + lead(this.context, when), freq: this.frequency.value, dur: 0.12 };
    log.push(this.__e);
    return oStart.apply(this, arguments);
  };
  O.stop = function (when) {
    if (this.__e) this.__e.dur = Math.max(0.03, (Date.now() + lead(this.context, when) - this.__e.wall) / 1000);
    return oStop.apply(this, arguments);
  };
  if (where === 'stage') return;

  // the stand-in microphone
  const queue = [];
  let active = null;
  window.__ready = false;
  window.__say = (text) => { queue.push(text); pump(); };
  function pump() {
    if (!active || !active.ready || !queue.length) return;
    const r = active, text = queue.shift();
    active = null; window.__ready = false;
    const words = text.split(' ');
    let i = 0;
    const step = () => {
      if (r.ended) return;
      i++;
      const res = [{ transcript: words.slice(0, i).join(' '), confidence: 0.92 }];
      res.isFinal = i === words.length;
      r.onresult?.({ results: [res], resultIndex: 0 });
      if (!res.isFinal) setTimeout(step, 230);
      else setTimeout(() => r.end(), 150);
    };
    setTimeout(step, 150);
  }
  class StandInRecognition {
    constructor() { this.lang = 'en-IN'; this.interimResults = false; this.continuous = false; this.maxAlternatives = 1; this.ready = false; this.ended = false; }
    start() {
      active = this;
      setTimeout(() => { if (this.ended) return; this.onstart?.(); setTimeout(() => { if (this.ended) return; this.onaudiostart?.({}); this.ready = true; window.__ready = true; pump(); }, 250); }, 60);
    }
    end() { if (this.ended) return; this.ended = true; if (active === this) { active = null; window.__ready = false; } this.onend?.({}); }
    stop() { setTimeout(() => this.end(), 0); }
    abort() { this.stop(); }
  }
  window.SpeechRecognition = StandInRecognition;
  window.webkitSpeechRecognition = StandInRecognition;
})();
