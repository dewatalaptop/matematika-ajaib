// Pemutar "video" animasi bernarasi: adegan digambar di kanvas, narasi dibacakan (Bahasa Indonesia) + teks di bawah.
// Adegan: { say: "kalimat narasi", d?: detik minimal, draw(D, p, t) }  p = 0..1 kemajuan adegan, t = detik berjalan.
import { h, makeCanvas, owlSVG, sound, speak, stopSpeak, clamp } from "./core.js";

export const W = 960, H = 540;
export const ease = {
  out: (p) => 1 - (1 - p) ** 3,
  inOut: (p) => (p < 0.5 ? 4 * p * p * p : 1 - (-2 * p + 2) ** 3 / 2),
  back: (p) => { const c = 1.7; return 1 + (c + 1) * (p - 1) ** 3 + c * (p - 1) ** 2; },
};
export const seg = (p, a, b) => clamp((p - a) / (b - a), 0, 1);   // bagian p di antara a..b → 0..1

const owlImg = new Image();
owlImg.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(owlSVG("happy"));
const owlWow = new Image();
owlWow.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(owlSVG("wow"));

export const COL = { ink: "#26293d", soft: "#5b5f78", teal: "#2ec4b6", tealD: "#1a9488", tealL: "#dff7f4", purple: "#8e5cf7", purpleL: "#efe7ff", orange: "#ff9f1c", yellow: "#ffd23f", coral: "#ff6b6b", blue: "#3a86ff", green: "#3bb273", paper: "#fdf6e8", line: "#e6dcc8", sky: "#cfeeff", grass: "#8ad16b" };

// Kit gambar sederhana di atas konteks 2D (dipakai video & alat interaktif)
export function kit(g) {
  const D = {
    g,
    bg(c = COL.paper) { g.fillStyle = c; g.fillRect(0, 0, 4000, 4000); },
    text(s, x, y, o = {}) {
      g.save(); g.globalAlpha *= o.alpha ?? 1;
      g.font = `${o.weight || 800} ${o.size || 34}px ${o.font || '"Baloo 2", "Nunito", sans-serif'}`;
      g.textAlign = o.align || "center"; g.textBaseline = o.base || "middle"; g.fillStyle = o.color || COL.ink;
      if (o.stroke) { g.lineWidth = o.stroke; g.strokeStyle = o.strokeColor || "#fff"; g.lineJoin = "round"; g.strokeText(s, x, y, o.maxW); }
      g.fillText(s, x, y, o.maxW); g.restore();
    },
    rr(x, y, w, hh, r = 12, fill, stroke, lw = 3) {
      g.beginPath(); g.roundRect ? g.roundRect(x, y, w, hh, r) : g.rect(x, y, w, hh);
      if (fill) { g.fillStyle = fill; g.fill(); } if (stroke) { g.lineWidth = lw; g.strokeStyle = stroke; g.stroke(); }
    },
    circ(x, y, r, fill, stroke, lw = 3) { g.beginPath(); g.arc(x, y, Math.max(0, r), 0, Math.PI * 2); if (fill) { g.fillStyle = fill; g.fill(); } if (stroke) { g.lineWidth = lw; g.strokeStyle = stroke; g.stroke(); } },
    line(pts, color = COL.ink, lw = 4, dash) {
      g.save(); g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
      g.lineWidth = lw; g.strokeStyle = color; g.lineCap = "round"; g.lineJoin = "round"; if (dash) g.setLineDash(dash); g.stroke(); g.restore();
    },
    poly(pts, fill, stroke, lw = 3) { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); if (fill) { g.fillStyle = fill; g.fill(); } if (stroke) { g.lineWidth = lw; g.strokeStyle = stroke; g.lineJoin = "round"; g.stroke(); } },
    arrow(x1, y1, x2, y2, color = COL.ink, lw = 5) {
      const a = Math.atan2(y2 - y1, x2 - x1), s = 14 + lw;
      D.line([[x1, y1], [x2 - Math.cos(a) * s * .6, y2 - Math.sin(a) * s * .6]], color, lw);
      D.poly([[x2, y2], [x2 - Math.cos(a - .45) * s, y2 - Math.sin(a - .45) * s], [x2 - Math.cos(a + .45) * s, y2 - Math.sin(a + .45) * s]], color);
    },
    alpha(a, fn) { g.save(); g.globalAlpha *= clamp(a, 0, 1); fn(); g.restore(); },
    owl(x, y, s = 1, wow = false, t = 0) {   // x,y = tengah bawah
      const im = wow ? owlWow : owlImg; if (!im.complete) return;
      const w = 170 * s, hh = 187 * s, bob = Math.sin(t * 3) * 4 * s;
      g.drawImage(im, x - w / 2, y - hh + bob, w, hh);
    },
    bubble(x, y, w, hh, txt, o = {}) {   // balon ucapan dengan ekor ke kiri-bawah
      D.rr(x, y, w, hh, 22, "#fff", COL.ink, 4);
      D.poly([[x + 30, y + hh - 2], [x + 6, y + hh + 26], [x + 62, y + hh - 2]], "#fff");
      D.line([[x + 30, y + hh], [x + 6, y + hh + 26], [x + 62, y + hh]], COL.ink, 4);
      const lines = Array.isArray(txt) ? txt : [txt];
      lines.forEach((l, i) => D.text(l, x + w / 2, y + hh / 2 + (i - (lines.length - 1) / 2) * (o.lh || 40), { size: o.size || 32, color: o.color || COL.ink }));
    },
    grid(x, y, cols, rows, s, color = "rgba(38,41,61,.18)", lw = 2) {
      g.save(); g.strokeStyle = color; g.lineWidth = lw; g.beginPath();
      for (let i = 0; i <= cols; i++) { g.moveTo(x + i * s, y); g.lineTo(x + i * s, y + rows * s); }
      for (let j = 0; j <= rows; j++) { g.moveTo(x, y + j * s); g.lineTo(x + cols * s, y + j * s); }
      g.stroke(); g.restore();
    },
    // matriks dengan kurung; hl(i,j) → warna latar sel (opsional)
    matrix(x, y, vals, o = {}) {
      const R = vals.length, C = vals[0].length, s = o.cell || 64, gap = o.gap ?? 8, w = C * s + (C - 1) * gap, hh = R * s + (R - 1) * gap;
      const x0 = x - w / 2, y0 = y - hh / 2;
      for (let i = 0; i < R; i++) for (let j = 0; j < C; j++) {
        const cx = x0 + j * (s + gap), cy = y0 + i * (s + gap), bg = o.hl ? o.hl(i, j) : null;
        D.rr(cx, cy, s, s, 12, bg || "#fff", o.cellStroke || null, 2);
        const v = vals[i][j]; if (v !== "" && v != null) D.text(String(v), cx + s / 2, cy + s / 2 + 2, { size: o.size || s * .5, color: o.color ? o.color(i, j) : COL.ink });
      }
      const b = 14, lw = o.lw || 5, c = o.bracket || COL.ink;
      D.line([[x0 - 10 + b, y0 - 8], [x0 - 10, y0 - 8], [x0 - 10, y0 + hh + 8], [x0 - 10 + b, y0 + hh + 8]], c, lw);
      D.line([[x0 + w + 10 - b, y0 - 8], [x0 + w + 10, y0 - 8], [x0 + w + 10, y0 + hh + 8], [x0 + w + 10 - b, y0 + hh + 8]], c, lw);
      return { x0, y0, w, h: hh, s, gap, cell: (i, j) => ({ x: x0 + j * (s + gap) + s / 2, y: y0 + i * (s + gap) + s / 2 }) };
    },
    bike(x, y, s = 1, t = 0, color = COL.coral) {   // sepeda + anak; x,y = titik tanah tengah
      g.save(); g.translate(x, y); g.scale(s, s);
      const wheel = (cx) => { D.circ(cx, -26, 24, null, COL.ink, 5); for (let k = 0; k < 4; k++) { const a = t * 6 + k * Math.PI / 4; D.line([[cx - Math.cos(a) * 22, -26 - Math.sin(a) * 22], [cx + Math.cos(a) * 22, -26 + Math.sin(a) * 22]], "#999", 2); } };
      wheel(-34); wheel(34);
      D.line([[-34, -26], [-6, -26], [18, -62], [-14, -62], [-34, -26]], color, 6); D.line([[-6, -26], [-14, -70]], color, 6); D.line([[34, -26], [22, -76]], color, 6);
      D.line([[14, -80], [30, -78]], COL.ink, 5); D.rr(-26, -76, 22, 7, 3, COL.ink);
      // anak
      D.line([[-12, -78], [4, -118]], "#3a86ff", 14); D.circ(8, -134, 16, "#f6c99a"); D.rr(-8, -156, 34, 12, 6, COL.yellow);
      D.line([[2, -110], [26, -80]], "#f6c99a", 7);
      const lp = Math.sin(t * 6) * 12; D.line([[-8, -82], [-2 + lp * .3, -50], [-6 + lp, -30]], "#26293d", 7);
      g.restore();
    },
  };
  return D;
}

// ---------- suara Kak Owi (rekaman Gemini) ----------
// audio/manifest.json: { "<idPelajaran>/<adegan>": { d: detik, h: hash teks } }. Rekaman dipakai hanya bila teks adegan
// masih sama (hash cocok); kalau tidak ada / berubah, pemutar memakai suara bawaan perangkat.
const hashSay = (s) => { let x = 5381; for (const c of s) x = ((x * 33) ^ c.codePointAt(0)) >>> 0; return x.toString(36); };
let manifest = null;
const manifestReady = fetch("audio/manifest.json").then((r) => (r.ok ? r.json() : {})).catch(() => ({})).then((m) => (manifest = m));

const estDur = (s) => s.say ? Math.max(s.d || 0, s.say.length / 13 + 0.9) : (s.d || 3);

export function makePlayer(title, scenes, vid) {
  const clip = (i) => { const m = vid && manifest && manifest[`${vid}/${i + 1}`]; return m && scenes[i].say && m.h === hashSay(scenes[i].say) ? { url: `audio/${vid}/${i + 1}.mp3`, d: m.d } : null; };
  let durs = scenes.map(estDur), total = 0, starts = [];
  const timing = () => { durs = scenes.map((s, i) => { const c = clip(i); return c ? Math.max(s.d || 0, c.d + 0.6) : estDur(s); }); total = durs.reduce((a, b) => a + b, 0); starts = durs.map((_, i) => durs.slice(0, i).reduce((a, b) => a + b, 0)); };
  timing();
  const aud = new Audio(); aud.preload = "auto"; let usingClip = false;
  let idx = 0, t = 0, playing = false, last = 0, raf = 0, speaking = false, holdT = 0, started = false, finished = false;
  const C = makeCanvas(W, H, (g) => drawFrame(g));
  const D = kit(C.g);
  const cap = h("div", { class: "cap" }, "▶ Tekan tombol putar untuk menonton video.");
  const playBtn = h("button", { class: "play", "aria-label": "Putar / jeda", onclick: () => toggle() }, "▶");
  const fill = h("i"); const bar = h("div", { class: "bar", role: "slider", "aria-label": "Posisi video", tabindex: "0" });
  const marks = () => bar.replaceChildren(fill, ...starts.slice(1).map((s) => h("s", { style: { left: (s / total * 100) + "%" } })));
  marks(); manifestReady.then(() => { if (!started) { timing(); marks(); } });
  const time = h("span", { class: "time" }, "0:00");
  const restart = h("button", { "aria-label": "Ulang dari awal", onclick: () => { go(0); if (!playing) toggle(); } }, "⟲");
  const overlay = h("div", { class: "overlay", onclick: () => toggle() }, h("span", {}, "▶"), h("em", {}, "🎬 " + title));
  const root = h("div", { class: "player" }, C.cv, overlay, cap, h("div", { class: "ctl" }, playBtn, restart, bar, time));
  const mm = (s) => Math.floor(s / 60) + ":" + String(Math.floor(s % 60)).padStart(2, "0");

  function drawFrame() {
    const sc = scenes[idx]; const p = clamp(t / durs[idx], 0, 1);
    D.bg(); try { sc.draw(D, p, t); } catch (e) { console.error(e); }
    const now = started ? starts[idx] + Math.min(t, durs[idx]) : 0;
    fill.style.width = (now / total * 100) + "%"; time.textContent = mm(now) + " / " + mm(total);
  }
  function enter(i) {
    idx = i; t = 0; holdT = 0; cap.textContent = scenes[i].say || "";
    aud.pause(); usingClip = false;
    const c = clip(i);
    if (playing && c && sound.on) {   // rekaman Gemini
      stopSpeak(); usingClip = true; speaking = true; const me = i;
      aud.src = c.url; aud.muted = false; aud.currentTime = 0;
      aud.onended = aud.onerror = () => { if (idx === me) speaking = false; };
      const pr = aud.play(); if (pr) pr.catch(() => { if (idx === me) speaking = false; });
      const n = clip(i + 1); if (n) { const pre = new Audio(); pre.preload = "auto"; pre.src = n.url; }
    } else if (playing && scenes[i].say) { speaking = true; const me = i; speak(scenes[i].say, () => { if (idx === me) speaking = false; }); } else speaking = false;
  }
  function go(i) { stopSpeak(); aud.pause(); finished = false; enter(clamp(i, 0, scenes.length - 1)); C.redraw(); }
  function loop(ts) {
    if (!root.isConnected) { stop(); return; }
    const dt = Math.min(0.1, (ts - last) / 1000); last = ts;
    if (usingClip && !sound.on && !aud.paused) aud.pause();   // tombol 🔊 dimatikan saat video berjalan
    if (playing) {
      t += dt;
      if (t >= durs[idx]) {
        t = durs[idx]; holdT += dt;
        // tunggu narasi selesai (maks. sedikit lebih lama dari durasi adegan), lalu jeda singkat sebelum adegan berikutnya
        const talking = usingClip ? !aud.paused && !aud.ended : sound.available() && (speechSynthesis.speaking || speechSynthesis.pending);   // perangkat tanpa suara: jangan menunggu
        const waitVoice = speaking && talking && sound.on && holdT < durs[idx] * 0.9 + 3;
        if (!waitVoice && holdT > 0.35) {
          if (idx < scenes.length - 1) enter(idx + 1);
          else { playing = false; finished = true; playBtn.textContent = "⟲"; cap.textContent = "🎉 Videonya selesai! Tekan ⟲ untuk menonton lagi."; }
        }
      }
    }
    C.redraw();
    raf = requestAnimationFrame(loop);
  }
  function toggle() {
    overlay.remove(); started = true;
    if (finished) { finished = false; playing = true; playBtn.textContent = "❚❚"; enter(0); return; }
    playing = !playing; playBtn.textContent = playing ? "❚❚" : "▶";
    if (playing) enter(idx); else { stopSpeak(); aud.pause(); speaking = false; }   // lanjut = adegan ini diulang dari awal bersama narasinya
  }
  function stop() { cancelAnimationFrame(raf); stopSpeak(); aud.pause(); }
  bar.addEventListener("pointerdown", (e) => {
    const r = bar.getBoundingClientRect(), at = (e.clientX - r.left) / r.width * total; started = true; overlay.remove();
    let i = 0; while (i < scenes.length - 1 && starts[i + 1] <= at) i++; go(i);
  });
  bar.addEventListener("keydown", (e) => { if (e.key === "ArrowRight") go(idx + 1); if (e.key === "ArrowLeft") go(idx - 1); });
  last = performance.now(); raf = requestAnimationFrame(loop);
  root._stop = stop;
  root._api = { go, toggle, state: () => ({ idx, t, playing, finished, n: scenes.length, clip: usingClip, audio: !aud.paused }) };
  return root;
}
