// Tabiyat: adapted from my own earlier health prototype (built 8-10 Nov 2026, before this hackathon). Changes for
// Tabiyat: our colours, Indian skin tones and a kurta sleeve, the card is a test strip with no kit code, and every
// on-screen label is translated (window.HX3D_TR) into Gujarati, Hindi or English.
// The guide's 3D scenes: soft clay-toy hands, a glossy drop with a face, studio light, gentle camera drift that follows
// the phone's tilt. One small WebGL renderer, reused for every step. Falls back to the flat scenes in art.js when
// WebGL isn't available.
window.HX3D = (() => {
  const T = window.THREE;
  const gl = (() => { try { const c = document.createElement('canvas'); return !!(T && (c.getContext('webgl2') || c.getContext('webgl'))); } catch { return false; } })();
  if (!gl) return { ok: false };
  T.ColorManagement.legacyMode = false; // brand colours are sRGB; convert them properly

  // ---------- small helpers ----------
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const seg = (t, a, b) => clamp((t - a) / (b - a));
  const smooth = (x) => x * x * (3 - 2 * x);
  const inout = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
  const back = (x) => { const c = 2.2; return x <= 0 ? 0 : 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
  const lerp = (a, b, k) => a + (b - a) * k;
  const fadeIO = (t, a, b, f = 0.15) => Math.min(seg(t, a, a + f), 1 - seg(t, b - f, b));
  const V = (x, y, z) => new T.Vector3(x, y, z);
  const canvasTex = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; return t; };

  // ---------- materials ----------
  const knit = (() => { const t = canvasTex(64, 8, (g) => { for (let x = 0; x < 64; x++) { const v = Math.round(128 + 120 * Math.sin((x / 64) * Math.PI * 16)); g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(x, 0, 1, 8); } }); t.encoding = T.LinearEncoding; t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(3, 1); return t; })();
  const SKIN_COOL = new T.Color(0xD9AE92);
  const SKIN = new T.Color(0xCF9A74);
  const SKIN_WARM = new T.Color(0xD9916C);
  const M = {
    skin: new T.MeshPhysicalMaterial({ color: SKIN.clone(), roughness: 0.55, sheen: 0.35, sheenColor: new T.Color(0xFFD2BE), sheenRoughness: 0.5, clearcoat: 0.12, clearcoatRoughness: 0.5 }),
    nail: new T.MeshPhysicalMaterial({ color: 0xFCE6DC, roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.15 }),
    blood: new T.MeshPhysicalMaterial({ color: 0xB0241C, roughness: 0.1, clearcoat: 1, clearcoatRoughness: 0.04, sheen: 0.6, sheenColor: new T.Color(0xFF6B5A), sheenRoughness: 0.3 }),
    stain: new T.MeshStandardMaterial({ color: 0x9C2620, roughness: 0.55 }),
    sleeve: new T.MeshStandardMaterial({ color: 0x9A3B2E, roughness: 0.92, bumpMap: knit, bumpScale: 0.02 }),
    cuff: new T.MeshStandardMaterial({ color: 0xF1E3C2, roughness: 0.9, bumpMap: knit, bumpScale: 0.02 }),
    paper: new T.MeshStandardMaterial({ color: 0xFFFDF6, roughness: 0.82 }),
    pouch: new T.MeshPhysicalMaterial({ color: 0xF0E0BA, roughness: 0.6, clearcoat: 0.2 }),
    flap: new T.MeshPhysicalMaterial({ color: 0xE6D2A4, roughness: 0.6, clearcoat: 0.2 }),
    plastic: new T.MeshPhysicalMaterial({ color: 0xF8F4EA, roughness: 0.3, clearcoat: 0.8, clearcoatRoughness: 0.15 }),
    gold: new T.MeshPhysicalMaterial({ color: 0xF2A93B, roughness: 0.28, metalness: 0.35, clearcoat: 0.8 }),
    cypress: new T.MeshPhysicalMaterial({ color: 0x123A5A, roughness: 0.32, clearcoat: 0.9, clearcoatRoughness: 0.12 }),
    cream: new T.MeshPhysicalMaterial({ color: 0xF6EBD0, roughness: 0.5, clearcoat: 0.3 }),
    eye: new T.MeshPhysicalMaterial({ color: 0x1B1210, roughness: 0.08, clearcoat: 1 }),
    white: new T.MeshBasicMaterial({ color: 0xffffff }),
    wipe: new T.MeshPhysicalMaterial({ color: 0xFBFCFF, roughness: 0.7, sheen: 1, sheenColor: new T.Color(0xE6F0FF) }),
  };

  // soft round shadow, a four-point sparkle, a warm wisp
  const blobTex = canvasTex(128, 128, (g) => { const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(70,45,20,.5)'); r.addColorStop(0.55, 'rgba(70,45,20,.18)'); r.addColorStop(1, 'rgba(70,45,20,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); });
  const starTex = canvasTex(128, 128, (g) => {
    const r = g.createRadialGradient(64, 64, 0, 64, 64, 40); r.addColorStop(0, 'rgba(255,226,140,.9)'); r.addColorStop(1, 'rgba(255,226,140,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128);
    g.fillStyle = '#F2A93B'; g.beginPath(); g.moveTo(64, 6); g.quadraticCurveTo(70, 58, 122, 64); g.quadraticCurveTo(70, 70, 64, 122); g.quadraticCurveTo(58, 70, 6, 64); g.quadraticCurveTo(58, 58, 64, 6); g.fill();
  });
  const wispTex = canvasTex(64, 64, (g) => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,190,90,.75)'); r.addColorStop(1, 'rgba(255,190,90,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); });
  const blob = (w, h, o = 1) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false, opacity: o })); m.rotation.x = -Math.PI / 2; m.renderOrder = -1; return m; };
  const sprite = (tex, s) => { const m = new T.Sprite(new T.SpriteMaterial({ map: tex, transparent: true, depthWrite: false })); m.scale.setScalar(s); return m; };

  // ---------- parts ----------
  const cap = (r, len, mat, seg = 18) => { const m = new T.Mesh(new T.CapsuleGeometry(r, len, 8, seg), mat); m.position.y = len / 2; m.castShadow = true; return m; };
  const rod = (a, b, r, mat) => { const d = new T.Vector3().subVectors(b, a); const m = new T.Mesh(new T.CapsuleGeometry(r, d.length(), 8, 16), mat); m.position.copy(a).addScaledVector(d, 0.5); m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d.clone().normalize()); m.castShadow = true; return m; };
  const rounded = (w, h, r, depth, mats, bevel = 0.02) => {
    const s = new T.Shape(); const x = -w / 2; const y = -h / 2;
    s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
    const g = new T.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 4, curveSegments: 10 });
    g.translate(0, 0, -depth / 2);
    const m = new T.Mesh(g, mats); m.castShadow = true; m.receiveShadow = true; return m;
  };

  // a hand: palm towards you (+z), fingers up (+y), wrist at the origin. Each finger has two joints, so it can curl.
  const makeHand = ({ mirror = false, index = 1 } = {}) => {
    const root = new T.Group();
    const palm = new T.Mesh(new T.SphereGeometry(1, 40, 30), M.skin);
    palm.scale.set(0.6, 0.68, 0.32); palm.position.set(0, 0.62, 0); palm.castShadow = true; root.add(palm);
    const F = [ // index, middle, ring, little: x, base y, joint 1, joint 2, radius, splay
      [0.37, 1.07, 0.36, 0.3, 0.145, -0.1], [0.125, 1.14, 0.4, 0.33, 0.152, -0.03], [-0.125, 1.11, 0.38, 0.31, 0.147, 0.04], [-0.37, 1.0, 0.3, 0.25, 0.13, 0.13],
    ];
    F[0][2] *= index; F[0][3] *= index; if (index > 1) F[0][4] *= 1.14;
    const fingers = F.map(([x, y, a, b, r, sp]) => {
      const p1 = new T.Group(); p1.position.set(x, y, 0); p1.rotation.z = sp; root.add(p1);
      p1.add(cap(r, a, M.skin));
      const p2 = new T.Group(); p2.position.y = a; p1.add(p2);
      p2.add(cap(r * 0.96, b, M.skin));
      const nail = new T.Mesh(new T.SphereGeometry(1, 20, 14), M.nail); nail.scale.set(r * 0.66, r * 0.95, r * 0.3); nail.position.set(0, b - r * 0.05, -r * 0.8); p2.add(nail);
      return { p1, p2, sp, r, a, b };
    });
    const t1 = new T.Group(); t1.position.set(0.44, 0.4, 0.08); t1.rotation.set(0.35, -0.3, -0.9); root.add(t1);
    t1.add(cap(0.17, 0.32, M.skin));
    const t2 = new T.Group(); t2.position.y = 0.32; t1.add(t2); t2.add(cap(0.16, 0.24, M.skin));
    const tn = new T.Mesh(new T.SphereGeometry(1, 20, 14), M.nail); tn.scale.set(0.11, 0.15, 0.05); tn.position.set(0, 0.24, -0.13); t2.add(tn);
    const wrist = new T.Mesh(new T.CapsuleGeometry(0.4, 0.7, 8, 24), M.skin); wrist.scale.z = 0.66; wrist.position.y = -0.25; wrist.castShadow = true; root.add(wrist);
    const sleeve = new T.Mesh(new T.CylinderGeometry(0.6, 0.66, 3, 44), M.sleeve); sleeve.scale.z = 0.8; sleeve.position.y = -2.0; sleeve.castShadow = true; root.add(sleeve);
    const cuff = new T.Mesh(new T.TorusGeometry(0.6, 0.12, 16, 48), M.cuff); cuff.rotation.x = Math.PI / 2; cuff.scale.set(1, 0.8, 1); cuff.position.y = -0.52; root.add(cuff);
    if (mirror) root.scale.x = -1;
    const pose = (curl = [0, 0, 0, 0], thumb = 0) => {
      fingers.forEach((f, i) => { f.p1.rotation.x = curl[i] * 0.55; f.p2.rotation.x = curl[i] * 0.8; });
      t1.rotation.set(0.35 + thumb * 0.7, -0.3 - thumb * 0.5, -0.9 + thumb * 0.75);
      t2.rotation.x = thumb * 0.6;
    };
    return { root, fingers, pose, t1 };
  };
  // pointing up with the index finger, seen from the back (so you see the nail); index tip at about (0, 1.9, 0)
  const makePoint = () => {
    const h = makeHand({ index: 1.45 });
    h.pose([0, 1.75, 1.8, 1.85], 1);
    h.fingers[0].p1.rotation.z = 0;
    const g = new T.Group(); h.root.position.x = -0.37; g.add(h.root); g.rotation.y = Math.PI - 0.5;
    return { g, h };
  };

  // the drop, a little character: glossy, with eyes and a smile
  const dropGeo = (() => { const pts = []; for (let i = 0; i <= 48; i++) { const t = Math.PI - (i / 48) * Math.PI; pts.push(new T.Vector2(Math.max(0.0001, Math.sin(t) * Math.pow(Math.sin(t / 2), 1.15)), Math.cos(t))); } return new T.LatheGeometry(pts, 56); })();
  const makeDrop = ({ face = true, mat = M.blood } = {}) => {
    const g = new T.Group();
    const body = new T.Mesh(dropGeo, mat); body.castShadow = true; body.scale.set(0.95, 1, 0.95); g.add(body);
    const eyes = new T.Group(); g.add(eyes);
    if (face) {
      [-1, 1].forEach((s) => {
        const e = new T.Group(); e.position.set(s * 0.22, -0.3, 0.66); e.rotation.y = s * 0.32; eyes.add(e);
        const ball = new T.Mesh(new T.SphereGeometry(0.095, 20, 16), M.eye); ball.scale.set(1, 1.22, 0.6); e.add(ball);
        const hi = new T.Mesh(new T.SphereGeometry(0.03, 10, 8), M.white); hi.position.set(0.03, 0.05, 0.05); e.add(hi);
      });
      const smile = new T.Mesh(new T.TorusGeometry(0.075, 0.016, 8, 24, Math.PI), M.eye); smile.rotation.set(-0.35, 0, Math.PI); smile.position.set(0, -0.46, 0.7); g.add(smile);
    }
    return { g, body, eyes };
  };
  const blink = (eyes, t, at = [1.2, 3.4]) => { let k = 1; at.forEach((a) => { const d = Math.abs(t - a); if (d < 0.09) k = Math.min(k, d / 0.09); }); eyes.children.forEach((e) => (e.scale.y = Math.max(0.08, k))); };

  // a pen-style lancet: body, cypress band, nose at -x, gold button at +x; nose tip at x = -0.81
  const makeLancet = () => {
    const g = new T.Group();
    const body = new T.Mesh(new T.CapsuleGeometry(0.2, 0.9, 10, 28), M.plastic); body.rotation.z = Math.PI / 2; body.castShadow = true; g.add(body);
    const band = new T.Mesh(new T.CylinderGeometry(0.212, 0.212, 0.2, 32), M.cypress); band.rotation.z = Math.PI / 2; band.position.x = 0.18; g.add(band);
    const nose = new T.Mesh(new T.CylinderGeometry(0.085, 0.15, 0.2, 28), M.plastic); nose.rotation.z = Math.PI / 2; nose.position.x = -0.71; g.add(nose);
    const btn = new T.Mesh(new T.CylinderGeometry(0.12, 0.12, 0.14, 28), M.gold); btn.rotation.z = Math.PI / 2; btn.position.x = 0.7; g.add(btn);
    return { g, btn };
  };

  const makeCard = (w, h, withCircle = true, code = '') => {
    const tex = canvasTex(512, Math.round((512 * h) / w), (g, W, H) => {
      g.fillStyle = '#FFFDF6'; g.fillRect(0, 0, W, H);
      g.fillStyle = '#123A5A'; if (code) { g.font = '600 22px monospace'; g.fillText(code, 26, H - 24); }
      
      if (withCircle) { g.setLineDash([10, 9]); g.lineWidth = 4; g.strokeStyle = '#123A5A'; g.beginPath(); g.arc(W / 2, H / 2, (0.43 / w) * W, 0, 7); g.stroke(); }
    });
    tex.repeat.set(1 / w, 1 / h); tex.offset.set(0.5, 0.5);
    const face = new T.MeshStandardMaterial({ map: tex, roughness: 0.8 });
    return rounded(w, h, 0.12, 0.03, [face, M.paper], 0.015);
  };

  const sparkles = (n, spread, center, size = 0.28) => {
    const g = new T.Group();
    const list = Array.from({ length: n }, (_, i) => { const s = sprite(starTex, size); const a = (i / n) * Math.PI * 2 + 0.4; s.userData = { a, d: spread * (0.75 + 0.5 * ((i * 37) % 10) / 10), ph: i * 0.37 }; g.add(s); return s; });
    g.position.copy(center);
    const tick = (k, t = 0) => list.forEach((s) => { const { a, d, ph } = s.userData; const e = smooth(k); s.position.set(Math.cos(a) * d * e, Math.sin(a) * d * e * 0.8, 0.2); s.material.opacity = Math.sin(Math.PI * clamp(k)) * (0.7 + 0.3 * Math.sin(t * 9 + ph * 10)); s.scale.setScalar(size * (0.5 + 0.7 * Math.sin(Math.PI * clamp(k)))); });
    tick(0);
    return { g, tick };
  };
  const twinkle = (pts, size = 0.26) => {
    const g = new T.Group();
    const list = pts.map(([x, y, z], i) => { const s = sprite(starTex, size); s.position.set(x, y, z); s.userData.ph = i * 0.33; g.add(s); return s; });
    const tick = (t, on = 1) => list.forEach((s) => { const k = 0.5 + 0.5 * Math.sin(t * 5 + s.userData.ph * 6); s.material.opacity = on * k; s.scale.setScalar(size * (0.4 + 0.8 * k) * on); s.material.rotation = t + s.userData.ph; });
    return { g, tick };
  };
  const stage = (r = 1.2, y = -1.1) => { const g = new T.Group(); const sh = blob(r * 2.6, r * 1.4, 0.9); sh.position.y = y; g.add(sh); return g; };

  // ---------- the scenes ----------
  // each: { g, L (loop seconds), cam: [x,y,z, tx,ty,tz], fade, labels: [{ text, at: Vector3 | t => Vector3, show: t => 0..1, cls }], tick(t) }
  const SCENES = {
    hello() {
      const g = new T.Group();
      const d = makeDrop(); d.g.scale.setScalar(0.78); g.add(d.g);
      const sh = blob(2.2, 0.9); sh.position.y = -1.3; g.add(sh);
      const rings = [1.55, 1.2, 0.92].map((r, i) => { const m = new T.Mesh(new T.TorusGeometry(r, 0.018, 8, 120), M.gold); m.position.set(0, 0.05, -0.6 - i * 0.2); g.add(m); return m; });
      const tw = twinkle([[-1.7, 1.2, 0], [1.8, 0.8, 0], [1.4, -0.9, 0.2], [-1.5, -0.6, 0.3]]); g.add(tw.g);
      return {
        g, L: 4, cam: [0, 0.3, 9, 0, 0.1, 0], fade: '', labels: [],
        tick(t) {
          const ph = (t % 1) ;
          const hop = Math.abs(Math.sin(Math.PI * ph));
          const squash = 1 - 0.12 * Math.pow(1 - hop, 6);
          d.g.position.y = -0.48 + hop * 0.32;
          d.g.scale.set(0.78 / Math.sqrt(squash), 0.78 * squash, 0.78 / Math.sqrt(squash));
          d.g.rotation.y = Math.sin(t * 1.6) * 0.25;
          sh.scale.setScalar(1 - hop * 0.25); sh.material.opacity = 0.9 - hop * 0.35;
          rings.forEach((r, i) => { r.rotation.x = 0.3 + Math.sin(t * 0.8 + i) * 0.25; r.rotation.y = Math.cos(t * 0.7 + i * 1.3) * 0.35; });
          blink(d.eyes, t, [1.6, 3.5]);
          tw.tick(t);
        },
      };
    },

    warm() {
      const g = new T.Group();
      const L = makeHand({ mirror: true }); const R = makeHand();
      const pair = new T.Group(); pair.rotation.x = 0.12; g.add(pair);
      [L, R].forEach((h, i) => { h.pose([0.06, 0.04, 0.05, 0.08], -0.2); h.root.scale.set(i ? 0.95 : -0.95, 0.95, 0.95); h.root.rotation.set(0, i ? -(Math.PI / 2 - 0.42) : Math.PI / 2 - 0.42, i ? 0.1 : -0.1); h.root.position.set(i ? 0.27 : -0.27, -0.8, 0); pair.add(h.root); });
      const glow = sprite(wispTex, 3.2); glow.position.set(0, 0.6, -0.8); g.add(glow);
      const wisps = Array.from({ length: 10 }, (_, i) => { const s = sprite(wispTex, 0.5); s.userData.ph = i / 10; g.add(s); return s; });
      return {
        g, L: 6, cam: [0, 0.4, 9.2, 0, 0.35, 0], fade: 'fade-b',
        labels: [{ text: 'rub them together', at: V(-1.65, 1.6, 0), show: (t) => fadeIO(t, 0.2, 5.8) }, { text: 'warm hands, easier drop', at: V(1.55, -0.2, 0.5), show: (t) => fadeIO(t, 3.2, 5.8) }],
        tick(t) {
          const s = Math.sin(t * Math.PI * 2 * 1.6);
          L.root.position.y = -0.8 + s * 0.14; R.root.position.y = -0.8 - s * 0.14;
          const warmth = smooth(seg(t, 0.3, 4)) * (1 - seg(t, 5.4, 6));
          M.skin.color.copy(SKIN_COOL).lerp(SKIN_WARM, warmth);
          glow.material.opacity = 0.25 + warmth * 0.55; glow.scale.setScalar(2.6 + warmth * 1.2 + 0.1 * s);
          wisps.forEach((w, i) => { const k = (t * 0.45 + w.userData.ph) % 1; w.position.set(Math.sin(k * 9 + i) * 0.35 * (1 - k) + (i % 2 ? 0.15 : -0.15), 0.9 + k * 1.9, 0.4); w.material.opacity = Math.sin(Math.PI * k) * (0.25 + 0.6 * warmth); w.scale.setScalar(0.35 + k * 0.5); });
        },
        leave() { M.skin.color.copy(SKIN); },
      };
    },

    wipe() {
      const g = new T.Group();
      const p = makePoint(); p.g.scale.setScalar(1.25); p.g.position.set(0, -1.05, 0); g.add(p.g);
      const pad = new T.Group(); g.add(pad);
      const sheet = rounded(0.95, 0.62, 0.1, 0.05, M.wipe, 0.025); pad.add(sheet);
      const stripe = new T.Mesh(new T.BoxGeometry(0.62, 0.05, 0.02), M.gold); stripe.position.set(0, -0.14, 0.05); pad.add(stripe);
      const tw = twinkle([[-0.45, 1.5, 0.4], [0.5, 1.75, 0.3], [0.42, 0.85, 0.5], [-0.38, 1.0, 0.5]], 0.3); g.add(tw.g);
      return {
        g, L: 3.2, cam: [0.1, 1.0, 7.4, 0.1, 0.75, 0], fade: 'fade-b',
        labels: [{ text: 'wipe the side of the fingertip', at: V(-1.75, 1.95, 0), show: (t) => fadeIO(t, 0.1, 3.1) }, { text: 'then let it dry', at: V(1.45, 0.25, 0.4), show: (t) => fadeIO(t, 2.0, 3.15, 0.2) }],
        tick(t) {
          const k = seg(t, 0, 2.0);
          const sw = Math.sin(k * Math.PI * 4);
          const on = 1 - smooth(seg(t, 1.9, 2.3));
          pad.position.set(sw * 0.42 + 0.1, 1.15 + Math.cos(k * Math.PI * 4) * 0.05, 0.3);
          pad.rotation.set(-0.2, 0.15, -0.25 + sw * 0.12);
          pad.scale.setScalar(Math.max(0.001, on * (0.9 + 0.1 * smooth(seg(t, 0, 0.2)))));
          tw.tick(t, smooth(seg(t, 1.9, 2.3)) * (1 - seg(t, 3.0, 3.2)));
        },
      };
    },

    lancet() {
      const g = new T.Group();
      const p = makePoint(); p.g.scale.setScalar(1.25); p.g.position.set(-0.35, -1.05, 0); p.g.rotation.y = Math.PI - 0.25; g.add(p.g);
      const ln = makeLancet(); ln.g.rotation.set(0, 0.15, 0.06); ln.g.scale.setScalar(1.3); g.add(ln.g);
      const ring = new T.Mesh(new T.TorusGeometry(0.3, 0.02, 8, 60), new T.MeshBasicMaterial({ color: 0xF2A93B, transparent: true })); g.add(ring);
      const dot = makeDrop({ face: false }); dot.g.scale.setScalar(0.001); g.add(dot.g);
      const contact = V(-0.17, 1.32, 0.05);
      dot.g.position.set(-0.17, 1.32, 0.07);
      ring.position.copy(contact); ring.position.z += 0.2;
      return {
        g, L: 3.2, cam: [0.2, 1.0, 7.4, 0.25, 0.8, 0], fade: 'fade-b',
        labels: [{ text: 'press it on the side', at: V(-1.9, 1.95, 0), show: (t) => fadeIO(t, 0.1, 3.1) }, { text: 'click!', cls: 'pop', at: V(0.55, 1.85, 0.3), show: (t) => fadeIO(t, 1.0, 1.75, 0.08) }],
        tick(t) {
          const inK = inout(seg(t, 0.15, 0.8)); const press = smooth(seg(t, 0.8, 1.0)); const outK = inout(seg(t, 1.45, 2.1));
          const x = lerp(lerp(2.7, 0.95, inK), 0.85, press);
          ln.g.position.set(lerp(x, 2.8, outK), 1.32, -0.1);
          ln.btn.position.x = 0.7 - 0.07 * (t > 1.0 && t < 1.5 ? 1 : 0);
          const rk = seg(t, 1.0, 1.45);
          ring.scale.setScalar(0.3 + rk * 1.4); ring.material.opacity = rk > 0 && rk < 1 ? 1 - rk : 0;
          const dk = back(seg(t, 1.25, 1.65)) * (1 - smooth(seg(t, 2.85, 3.15)));
          dot.g.scale.set(0.11 * dk, 0.13 * dk, 0.11 * dk);
          this.shake = t > 1.0 && t < 1.25 ? (1.25 - t) * 0.12 : 0;
        },
      };
    },

    squeeze() {
      const g = new T.Group();
      const h = makeHand(); h.pose([0.15, 0.04, 0.12, 0.2], 0.15); h.root.scale.setScalar(1.12); h.root.rotation.set(0.12, 0.25, Math.PI); h.root.position.set(0.1, 2.55, 0); g.add(h.root);
      const tip = V(0.02, 0.22, 0.1);
      const d = makeDrop(); g.add(d.g);
      const chev = Array.from({ length: 3 }, (_, i) => { const c = new T.Group(); [-1, 1].forEach((s) => { const pv = new T.Group(); pv.rotation.z = s * 0.8; pv.add(cap(0.035, 0.18, M.gold, 10)); c.add(pv); }); c.userData.ph = i / 3; g.add(c); return c; });
      return {
        g, L: 3.4, cam: [0, 0.2, 9, 0, 0.45, 0], fade: 'fade-t',
        labels: [{ text: 'hand down', at: V(-1.9, 1.3, 0), show: (t) => fadeIO(t, 0.1, 3.3) }, { text: 'squeeze, palm to tip', at: V(1.75, 1.0, 0.3), show: (t) => fadeIO(t, 0.25, 3.3) }],
        tick(t) {
          chev.forEach((c) => { const k = (t * 0.9 + c.userData.ph) % 1; c.position.set(0.0, 1.75 - k * 1.35, 0.42); c.visible = k > 0.05 && k < 0.95; c.scale.setScalar(Math.max(0.001, Math.sin(Math.PI * k) * 1.1)); });
          const grow = back(seg(t, 0.4, 1.9)) * (1 - smooth(seg(t, 3.0, 3.35)));
          const wob = 1 + 0.06 * Math.sin(t * 14) * Math.exp(-3 * Math.max(0, t - 1.9)) * (t > 1.9 ? 1 : 0);
          const s = 0.34 * grow;
          d.g.scale.set(s / Math.sqrt(wob), s * wob, s / Math.sqrt(wob));
          d.g.position.set(tip.x, tip.y - s * 0.98, tip.z + 0.08);
          d.g.rotation.y = Math.sin(t * 2) * 0.2;
          blink(d.eyes, t, [2.4]);
          h.root.scale.set(1.12 * (1 - 0.02 * Math.sin(t * Math.PI * 2 * 0.9) ** 2), 1.12, 1.12);
        },
      };
    },

    fill() {
      const g = new T.Group();
      const card = makeCard(3.2, 2.0); card.rotation.x = -Math.PI / 2; card.position.y = 0; g.add(card);
      const sh = blob(4.2, 3.0, 0.7); sh.position.y = -0.04; g.add(sh);
      const fillDisc = new T.Mesh(new T.CylinderGeometry(0.4, 0.4, 0.02, 56), M.stain); fillDisc.position.set(0, 0.035, 0); fillDisc.receiveShadow = true; g.add(fillDisc);
      const p = makePoint(); p.g.rotation.set(-0.5, Math.PI, Math.PI); g.add(p.g);
      const d = makeDrop({ face: false }); g.add(d.g);
      const chk = new T.Group(); chk.add(rod(V(-0.3, 0.04, 0), V(-0.08, -0.18, 0), 0.075, M.gold), rod(V(-0.08, -0.18, 0), V(0.36, 0.32, 0), 0.075, M.gold)); chk.position.set(0, 0.95, 0.1); g.add(chk);
      const burst = sparkles(7, 0.9, V(0, 0.9, 0.2)); g.add(burst.g);
      const DROPS = [0.2, 1.5, 2.8]; // each: drop forms, finger lowers, touches, lifts
      return {
        g, L: 5.2, cam: [0, 3.2, 5.0, 0, 0.45, 0.1], fade: 'fade-t',
        labels: [
          { text: 'touch the drop to the circle', at: V(-1.25, 1.95, 0), show: (t) => fadeIO(t, 0.1, 3.9) },
          { text: '1 drop', at: V(1.25, 0.3, 0.6), show: (t) => fadeIO(t, 1.05, 2.3, 0.1) },
          { text: '2 drops', at: V(1.25, 0.3, 0.6), show: (t) => fadeIO(t, 2.35, 3.6, 0.1) },
          { text: 'full ✓', cls: 'good', at: V(1.25, 0.3, 0.6), show: (t) => fadeIO(t, 3.65, 5.1, 0.1) },
        ],
        tick(t) {
          let tipY = 1.45; let dropS = 0; let landed = 0;
          DROPS.forEach((s0, i) => {
            const k = t - s0;
            if (k >= 0 && k < 1.3) {
              const form = back(seg(k, 0, 0.45));
              const down = inout(seg(k, 0.45, 0.8)); const up = inout(seg(k, 0.9, 1.25));
              tipY = lerp(1.45, 0.48, down * (1 - up));
              dropS = form * (1 - smooth(seg(k, 0.78, 0.92)));
            }
            if (t >= s0 + 0.82) landed = i + 1;
          });
          if (t > 3.9) tipY = lerp(1.45, 2.6, inout(seg(t, 3.9, 4.4))) * (1 - seg(t, 4.95, 5.2)) + 1.45 * seg(t, 4.95, 5.2);
          p.g.position.set(0, tipY + 1.645, -0.78);
          d.g.position.set(0.0, tipY - 0.22, 0.12); d.g.scale.set(0.2 * dropS, 0.22 * dropS, 0.2 * dropS);
          const stages = [0.04, 0.5, 0.78, 1];
          const prev = stages[Math.max(0, landed - 1)] ?? 0.04; const cur = stages[landed];
          const since = landed ? t - (DROPS[landed - 1] + 0.82) : 0;
          const r = landed ? lerp(prev, cur, back(clamp(since / 0.35))) : 0.001;
          const out = 1 - smooth(seg(t, 4.95, 5.2));
          fillDisc.scale.set(Math.max(0.001, r * out), 1, Math.max(0.001, r * out));
          const ck = back(seg(t, 3.75, 4.15)) * out;
          chk.scale.setScalar(Math.max(0.001, ck)); chk.rotation.y = Math.sin(t * 2) * 0.3;
          burst.tick(seg(t, 3.75, 4.6), t);
          card.position.y = Math.max(0, Math.sin(Math.PI * seg(t, 3.8, 4.15))) * 0.12;
        },
      };
    },

    post() {
      const g = new T.Group();
      const ground = -1.25;
      const sh1 = blob(2.6, 1.0); sh1.position.set(-1.25, ground, 0.1); g.add(sh1);
      const sh2 = blob(1.8, 0.9); sh2.position.set(1.75, ground, 0); g.add(sh2);
      // the post box
      const box = new T.Group(); box.position.set(1.75, ground, 0); g.add(box);
      const pill = new T.Mesh(new T.CylinderGeometry(0.62, 0.66, 2.0, 48), M.cypress); pill.position.y = 1.0; pill.castShadow = true; box.add(pill);
      const dome = new T.Mesh(new T.SphereGeometry(0.62, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2), M.cypress); dome.position.y = 2.0; box.add(dome);
      const slot = rounded(0.6, 0.1, 0.04, 0.04, M.gold, 0.012); slot.position.set(0, 1.55, 0.62); box.add(slot);
      const base = new T.Mesh(new T.CylinderGeometry(0.72, 0.74, 0.12, 48), M.cypress); base.position.y = 0.06; box.add(base);
      // the pouch, the card, the flap
      const pouch = new T.Group(); g.add(pouch);
      const body = rounded(1.5, 1.05, 0.12, 0.14, M.pouch, 0.03); body.position.y = 0.52; pouch.add(body);
      const card = makeCard(0.95, 0.66, false); const stainDot = new T.Mesh(new T.CylinderGeometry(0.17, 0.17, 0.01, 40), M.stain); stainDot.rotation.x = Math.PI / 2; stainDot.position.z = 0.03; card.add(stainDot); pouch.add(card);
      const hinge = new T.Group(); hinge.position.set(0, 1.07, 0.11); pouch.add(hinge);
      const fs = new T.Shape(); fs.moveTo(-0.76, 0); fs.lineTo(0.76, 0); fs.quadraticCurveTo(0.1, -0.62, 0, -0.64); fs.quadraticCurveTo(-0.1, -0.62, -0.76, 0);
      const flap = new T.Mesh(new T.ExtrudeGeometry(fs, { depth: 0.03, bevelEnabled: true, bevelThickness: 0.01, bevelSize: 0.01, bevelSegments: 2 }), M.flap); flap.castShadow = true; hinge.add(flap);
      const wisps = Array.from({ length: 5 }, (_, i) => { const s = sprite(wispTex, 0.4); s.userData.ph = i / 5; pouch.add(s); return s; });
      const heart = sparkles(6, 0.75, V(1.75, 1.45, 0.4), 0.26); g.add(heart.g);
      const P0 = V(-1.25, ground, 0.1); const P1 = V(1.75, ground + 1.4, 0.6);
      return {
        g, L: 6, cam: [0, 0.9, 9.6, 0.15, 0.35, 0], fade: '',
        labels: [
          { text: 'dry 10 min', at: V(-1.25, 2.2, 0), show: (t) => fadeIO(t, 0.15, 1.75) },
          { text: 'seal it', at: V(-1.25, 2.2, 0), show: (t) => fadeIO(t, 1.85, 3.0) },
          { text: 'post it', at: V(0.3, 2.3, 0), show: (t) => fadeIO(t, 3.05, 5.3) },
        ],
        tick(t) {
          const appear = back(seg(t, 0, 0.35));
          const into = inout(seg(t, 1.6, 2.2));
          card.position.set(0, lerp(1.62, 0.6, into), 0.0);
          card.rotation.z = (1 - into) * 0.06 * Math.sin(t * 3);
          card.visible = t < 2.45;
          hinge.rotation.x = lerp(1.9, -0.07, inout(seg(t, 2.2, 2.6)));
          wisps.forEach((w, i) => { const k = (t * 0.6 + w.userData.ph) % 1; w.position.set(Math.sin(k * 8 + i) * 0.18 + (i - 2) * 0.12, 2.0 + k * 0.9, 0.2); w.material.opacity = Math.sin(Math.PI * k) * 0.7 * (1 - seg(t, 1.2, 1.6)); });
          const fly = inout(seg(t, 3.0, 3.9));
          const pos = P0.clone().lerp(P1, fly); pos.y += Math.sin(Math.PI * fly) * 1.4;
          pouch.position.copy(pos);
          const sc = lerp(1, 0.32, fly) * appear * (1 - seg(t, 3.85, 3.95));
          pouch.scale.setScalar(Math.max(0.001, sc));
          pouch.rotation.set(0, lerp(0, -0.5, fly), lerp(0, -0.35, Math.sin(Math.PI * fly)));
          if (t < 0.4) pouch.position.y = ground + (1 - appear) * 0.3;
          const hop = seg(t, 2.65, 2.95); if (hop > 0 && hop < 1) pouch.position.y += Math.sin(Math.PI * hop) * 0.25;
          sh1.material.opacity = 0.9 * (1 - fly) * appear;
          const gulp = seg(t, 3.9, 4.5); const sq = gulp > 0 && gulp < 1 ? Math.sin(gulp * Math.PI * 3) * Math.exp(-4 * gulp) * 0.12 : 0;
          box.scale.set(1 + sq, 1 - sq, 1 + sq);
          heart.tick(seg(t, 3.95, 4.8), t);
        },
      };
    },
  };

  // ---------- the stage ----------
  let renderer, scene, camera, canvas, lblEl, spans = [], st = null, name = '', raf = null, t0 = 0, host = null;
  const cache = {};
  let tiltX = 0, tiltY = 0, px = 0, py = 0, lastW = 0, lastH = 0;
  const env = () => {
    const s = new T.Scene();
    s.add(new T.Mesh(new T.BoxGeometry(10, 10, 10), new T.MeshBasicMaterial({ color: new T.Color(0.3, 0.27, 0.23), side: T.BackSide })));
    const panel = (w, h, p, k, c = [1, 1, 1]) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(c[0] * k, c[1] * k, c[2] * k), side: T.DoubleSide })); m.position.set(...p); m.lookAt(0, 0, 0); s.add(m); };
    panel(6, 3, [0, 4.9, 1.5], 2.2); panel(3, 4, [-4.9, 1, 2], 1.2, [1, 0.96, 0.9]); panel(3, 4, [4.9, 0.5, 1.5], 0.9, [1, 0.88, 0.72]); panel(5, 2, [0, 0.5, 4.9], 0.6);
    const pm = new T.PMREMGenerator(renderer); const tex = pm.fromScene(s, 0.04).texture; pm.dispose(); return tex;
  };
  const init = () => {
    if (renderer) return;
    canvas = document.createElement('canvas');
    renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true });
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    renderer.outputEncoding = T.sRGBEncoding;
    renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.95;
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
    scene = new T.Scene();
    scene.environment = env();
    camera = new T.PerspectiveCamera(28, 1.4, 0.1, 60);
    scene.add(new T.HemisphereLight(0xFFF3DF, 0xB89A70, 0.3));
    const key = new T.DirectionalLight(0xFFF0DA, 1.15); key.position.set(3, 7, 6); key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024); Object.assign(key.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 1, far: 20 }); key.shadow.bias = -0.0006; key.shadow.normalBias = 0.02;
    scene.add(key);
    const rim = new T.DirectionalLight(0xCFE2FF, 0.55); rim.position.set(-5, 3, -4); scene.add(rim);
    lblEl = document.createElement('div'); lblEl.className = 'lbls';
    const onTilt = (e) => { if (e.gamma == null) return; tiltX = clamp(e.gamma / 30, -1, 1); tiltY = clamp((e.beta - 45) / 30, -1, 1); };
    window.addEventListener('deviceorientation', onTilt);
    window.addEventListener('pointermove', (e) => { tiltX = clamp((e.clientX / window.innerWidth) * 2 - 1, -1, 1); tiltY = clamp((e.clientY / window.innerHeight) * 2 - 1, -1, 1); });
  };
  const size = () => {
    const w = host.clientWidth || 320; const h = host.clientHeight || 230;
    renderer.setSize(w, h, false); canvas.style.width = '100%'; canvas.style.height = '100%';
    camera.aspect = w / h; camera.updateProjectionMatrix();
    return [w, h];
  };
  const v = new T.Vector3();
  const frame = (t, wall) => {
    st.tick(t);
    const [cx, cy, cz, tx, ty, tz] = st.cam;
    px += (tiltX - px) * 0.05; py += (tiltY - py) * 0.05;
    const sh = st.shake || 0;
    camera.position.set(cx + Math.sin(wall * 0.37) * 0.22 + px * 0.7 + (sh ? Math.sin(wall * 90) * sh : 0), cy + Math.cos(wall * 0.29) * 0.1 - py * 0.35 + (sh ? Math.cos(wall * 77) * sh : 0), cz);
    camera.lookAt(tx, ty, tz);
    renderer.render(scene, camera);
    const w = host.clientWidth; const h = host.clientHeight;
    st.labels.forEach((l, i) => {
      const s = spans[i]; if (!s) return;
      v.copy(typeof l.at === 'function' ? l.at(t) : l.at).project(camera);
      const half = (s.offsetWidth || 120) / 2 + 8; const x = clamp((v.x * 0.5 + 0.5) * w, half, w - half); const y = clamp((-v.y * 0.5 + 0.5) * h, 16, h - 16);
      s.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -50%)`;
      const o = l.show ? l.show(t) : 1; s.style.opacity = o.toFixed(3); s.style.scale = (0.85 + 0.15 * o).toFixed(3);
    });
  };
  const loop = (now) => {
    raf = requestAnimationFrame(loop);
    if (!st || document.hidden || !canvas.getClientRects().length) return;
    if (host.clientWidth !== lastW || host.clientHeight !== lastH) { [lastW, lastH] = size(); }
    frame(((now - t0) / 1000) % st.L, now / 1000);
  };
  const show = (el, sceneName, freezeAt = null) => {
    init();
    host = el;
    if (canvas.parentNode !== el) { el.innerHTML = ''; el.append(canvas, lblEl); }
    if (st) { scene.remove(st.g); if (st.leave) st.leave(); }
    name = sceneName;
    st = cache[name] || (cache[name] = SCENES[name]());
    scene.add(st.g);
    el.classList.add('art3d'); el.classList.remove('fade-b', 'fade-t'); if (st.fade) el.classList.add(st.fade);
    const tr = (x) => (window.HX3D_TR ? window.HX3D_TR(x) : x);
    lblEl.innerHTML = st.labels.map((l) => `<span class="l3 ${l.cls || ''}">${tr(l.text)}</span>`).join('');
    spans = [...lblEl.children];
    size();
    t0 = performance.now();
    if (freezeAt != null) { cancelAnimationFrame(raf); raf = null; frame(freezeAt % st.L, freezeAt); } else if (!raf) raf = requestAnimationFrame(loop);
  };
  const stop = () => {
    cancelAnimationFrame(raf); raf = null;
    if (st) { scene.remove(st.g); if (st.leave) st.leave(); st = null; }
    if (host) host.classList.remove('art3d', 'fade-b', 'fade-t');
  };
  window.addEventListener('resize', () => { if (st && host) size(); });
  return { ok: true, show, stop, has: (n) => !!SCENES[n] };
})();
