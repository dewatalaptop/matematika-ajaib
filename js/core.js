// Alat bantu bersama: membuat elemen, penyimpanan progres, suara narasi, toast, konfeti, kanvas tajam, maskot Kak Owi.

export function h(tag, attrs = {}, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k === "class") e.className = v;
    else if (k === "html") e.innerHTML = v;
    else if (k === "style" && typeof v === "object") Object.assign(e.style, v);
    else if (k.startsWith("on") && typeof v === "function") e.addEventListener(k.slice(2), v);
    else e.setAttribute(k, v === true ? "" : v);
  }
  for (const c of kids.flat(Infinity)) if (c != null && c !== false) e.append(c.nodeType ? c : document.createTextNode(String(c)));
  return e;
}
export const $ = (s, r = document) => r.querySelector(s);
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
export const fmt = (n, d = 2) => {
  const r = Math.round(n * 10 ** d) / 10 ** d;
  return r.toLocaleString("id-ID", { maximumFractionDigits: d });
};

// ---------- penyimpanan (aman bila localStorage diblokir) ----------
const KEY = "matematikaAjaib.v1";
let mem = {};
try { mem = JSON.parse(localStorage.getItem(KEY) || "{}") || {}; } catch { mem = {}; }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(mem)); } catch { /* abaikan */ } };
export const store = {
  get: (k, d) => (k in mem ? mem[k] : d),
  set: (k, v) => { mem[k] = v; save(); },
};
export const progress = {
  done: (id) => !!(store.get("done", {})[id]),
  mark(id, stars = 1) {
    const d = store.get("done", {});
    const was = d[id] || 0;
    if (stars > was) { d[id] = stars; store.set("done", d); updateStars(); return stars - was; }
    return 0;
  },
  stars: () => Object.values(store.get("done", {})).reduce((s, v) => s + v, 0),
};
export function updateStars() { const el = $("#starCount"); if (el) el.textContent = progress.stars(); }

// ---------- suara narasi (Web Speech, Bahasa Indonesia) ----------
let voice = null;
function pickVoice() {
  if (!("speechSynthesis" in window)) return;
  const vs = speechSynthesis.getVoices();
  voice = vs.find((v) => /id[-_]ID/i.test(v.lang) && /google/i.test(v.name)) || vs.find((v) => /id[-_]ID/i.test(v.lang)) || vs.find((v) => /^id/i.test(v.lang)) || null;
}
if ("speechSynthesis" in window) { pickVoice(); speechSynthesis.onvoiceschanged = pickVoice; }
export const sound = {
  on: store.get("sound", true),
  set(v) { this.on = v; store.set("sound", v); if (!v) stopSpeak(); const b = $("#soundBtn"); if (b) { b.textContent = v ? "🔊" : "🔇"; b.setAttribute("aria-pressed", v ? "true" : "false"); } },
  available: () => "speechSynthesis" in window,
};
export function speak(text, onend) {
  if (!sound.on || !sound.available()) { onend && onend(); return null; }
  try {
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text.replace(/[*_]/g, ""));
    u.lang = "id-ID"; if (voice) u.voice = voice; u.rate = 0.95; u.pitch = 1.08;
    let fired = false; const fin = () => { if (!fired) { fired = true; onend && onend(); } };
    u.onend = fin; u.onerror = fin;
    speechSynthesis.speak(u);
    return u;
  } catch { onend && onend(); return null; }
}
export function stopSpeak() { try { if (sound.available()) speechSynthesis.cancel(); } catch { /* abaikan */ } }

// ---------- toast & konfeti ----------
let toastT = 0;
export function toast(msg) {
  const t = $("#toast"); if (!t) return;
  t.textContent = msg; t.classList.add("on"); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove("on"), 2600);
}
export function confetti(n = 140) {
  const cv = $("#confetti"); if (!cv) return;
  const dpr = Math.min(2, window.devicePixelRatio || 1); cv.width = innerWidth * dpr; cv.height = innerHeight * dpr;
  const g = cv.getContext("2d"); g.setTransform(dpr, 0, 0, dpr, 0, 0);
  const cols = ["#2ec4b6", "#8e5cf7", "#ffd23f", "#ff6b6b", "#3a86ff", "#ff9f1c"];
  const P = Array.from({ length: n }, () => ({ x: innerWidth / 2 + (Math.random() - .5) * 200, y: innerHeight * .35, vx: (Math.random() - .5) * 12, vy: -Math.random() * 12 - 4, r: Math.random() * 6 + 4, c: cols[rnd(0, 5)], a: Math.random() * 6, va: (Math.random() - .5) * .3 }));
  let t0 = performance.now();
  const step = (t) => {
    const k = Math.min(2, (t - t0) / 16.7); t0 = t; g.clearRect(0, 0, innerWidth, innerHeight); let alive = 0;
    for (const p of P) { p.vy += .35 * k; p.x += p.vx * k; p.y += p.vy * k; p.a += p.va * k; if (p.y < innerHeight + 20) alive++;
      g.save(); g.translate(p.x, p.y); g.rotate(p.a); g.fillStyle = p.c; g.fillRect(-p.r, -p.r / 2, p.r * 2, p.r); g.restore(); }
    if (alive) requestAnimationFrame(step); else g.clearRect(0, 0, innerWidth, innerHeight);
  };
  requestAnimationFrame(step);
}

// ---------- kanvas tajam dengan ukuran logis tetap ----------
// Menggambar selalu dalam koordinat W x H; kanvas otomatis tajam di layar retina dan ikut lebar wadah.
export function makeCanvas(W, H, draw) {
  const cv = h("canvas", { width: W, height: H });
  const g = cv.getContext("2d");
  let lastW = 0;
  const fit = () => {
    const cssW = cv.clientWidth || W; const dpr = Math.min(2.5, window.devicePixelRatio || 1);
    const pw = Math.round(cssW * dpr), ph = Math.round(cssW * dpr * H / W);
    if (pw !== lastW) { lastW = pw; cv.width = pw; cv.height = ph; }
    g.setTransform(cv.width / W, 0, 0, cv.height / H, 0, 0);
  };
  const api = {
    cv, g, W, H,
    redraw() { if (!cv.isConnected) return; fit(); g.clearRect(0, 0, W, H); draw && draw(g); },
    // posisi pointer dalam koordinat logis
    pos(e) { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) * W / r.width, y: (e.clientY - r.top) * H / r.height }; },
  };
  new ResizeObserver(() => api.redraw()).observe(cv);
  return api;
}

// ---------- maskot: Kak Owi si burung hantu ----------
export function owlSVG(mood = "happy") {
  const mouth = mood === "wow" ? '<ellipse cx="100" cy="128" rx="9" ry="11" fill="#c2410c"/>' : '<path d="M86 124 Q100 140 114 124" fill="#f97316" stroke="#c2410c" stroke-width="3" stroke-linejoin="round"/>';
  return `<svg viewBox="0 0 200 220" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Kak Owi, burung hantu pemandu">
  <ellipse cx="100" cy="210" rx="62" ry="8" fill="rgba(0,0,0,.1)"/>
  <path d="M40 80 L52 30 L78 60 Z" fill="#7c5a3a"/><path d="M160 80 L148 30 L122 60 Z" fill="#7c5a3a"/>
  <ellipse cx="100" cy="125" rx="72" ry="82" fill="#9b7350"/>
  <ellipse cx="100" cy="150" rx="46" ry="52" fill="#f3dfc1"/>
  <path d="M70 150 q8 6 16 0 M92 162 q8 6 16 0 M114 150 q8 6 16 0 M80 176 q8 6 16 0 M104 176 q8 6 16 0" stroke="#d9bf98" stroke-width="3" fill="none" stroke-linecap="round"/>
  <circle cx="70" cy="92" r="30" fill="#fff"/><circle cx="130" cy="92" r="30" fill="#fff"/>
  <circle cx="74" cy="95" r="15" fill="#26293d"/><circle cx="126" cy="95" r="15" fill="#26293d"/>
  <circle cx="79" cy="89" r="5" fill="#fff"/><circle cx="131" cy="89" r="5" fill="#fff"/>
  <path d="M92 108 L100 122 L108 108 Z" fill="#f59e0b"/>
  ${mouth}
  <path d="M30 120 q-18 30 4 60 q14 -20 12 -50 Z" fill="#7c5a3a"/><path d="M170 120 q18 30 -4 60 q-14 -20 -12 -50 Z" fill="#7c5a3a"/>
  <rect x="58" y="52" width="84" height="14" rx="4" fill="#26293d"/><path d="M60 52 L100 30 L140 52 Z" fill="#26293d"/>
  <path d="M140 54 q14 6 12 24" stroke="#ffd23f" stroke-width="4" fill="none"/><circle cx="152" cy="80" r="6" fill="#ffd23f"/>
  <path d="M80 206 l-6 8 M86 206 l0 9 M92 206 l6 8 M108 206 l-6 8 M114 206 l0 9 M120 206 l6 8" stroke="#f59e0b" stroke-width="4" stroke-linecap="round"/>
  </svg>`;
}
export const owlEl = (cls = "", mood) => h("div", { class: cls, html: owlSVG(mood) });
