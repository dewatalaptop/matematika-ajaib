// Pulau Peluang (Tahap 3): seberapa besar kemungkinan sesuatu terjadi. 7 pelajaran berurutan + kuis.
// Alurnya: pasti/mungkin/mustahil → peluang sebagai pecahan → mencoba berkali-kali → kantong kelereng →
// dua kejadian sekaligus → adil atau curang → peluang di kehidupan.
import { h, makeCanvas, clamp, lerp, fmt, rnd, toast, confetti, progress } from "./core.js";
import { kit, ease, seg, COL } from "./player.js";
import { toPx, axes, slider, readout } from "./integral.js";

const PK = "#e0457b", PKD = "#a8265a", PKL = "#ffe6ef";
const MC = { merah: "#ff5a5f", biru: "#3a86ff", hijau: "#3bb273", kuning: "#ffc53d" };

// ---------- acak yang bisa diulang (video harus sama setiap diputar) ----------
function seeded(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
// 1000 lemparan koin untuk video: 10 pertama berisi 7 gambar (G), sisanya acak tetapi tetap.
const FLIPS = (() => { const r = seeded(20261204), a = "GGAGGGAGAG".split(""); while (a.length < 1000) a.push(r() < .5 ? "G" : "A"); return a; })();
const RUN_G = FLIPS.reduce((acc, f, i) => (acc.push((acc[i - 1] || 0) + (f === "G" ? 1 : 0)), acc), []);   // banyak G sampai lemparan ke-i
const rand = Math.random;

// ---------- bentuk yang dipakai berulang ----------
const PIPS = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]], 5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]] };
function die(D, x, y, s, n, o = {}) {   // dadu berpusat di x,y dengan sisi s
  D.g.save(); D.g.translate(x, y); if (o.rot) D.g.rotate(o.rot);
  if (o.ring) D.rr(-s / 2 - 9, -s / 2 - 9, s + 18, s + 18, s * .26, null, o.ring, 6);
  D.rr(-s / 2, -s / 2, s, s, s * .2, o.fill || "#fff", COL.ink, Math.max(2, s * .045));
  (PIPS[n] || []).forEach(([a, b]) => D.circ(a * s * .27, b * s * .27, s * .085, n === 1 ? MC.merah : COL.ink));
  D.g.restore();
}
function coin(D, x, y, r, side, sq = 1) {   // koin: "A" = sisi angka, "G" = sisi gambar; sq = pipih saat berputar
  D.g.save(); D.g.translate(x, y); D.g.scale(1, Math.max(.06, Math.abs(sq)));
  D.circ(0, 0, r, "#f5c542", "#b8860b", Math.max(3, r * .08)); D.circ(0, 0, r * .76, null, "#d9a520", Math.max(2, r * .04));
  if (side === "A") D.text("1000", 0, r * .04, { size: r * .5, color: "#8a6400" }); else D.text("★", 0, r * .06, { size: r * 1.05, color: "#8a6400" });
  D.g.restore();
}
function marble(D, x, y, r, c) { D.circ(x, y, r, c, COL.ink, Math.max(2, r * .1)); D.circ(x - r * .35, y - r * .35, r * .28, "rgba(255,255,255,.75)"); }
function bag(D, x, y, w, hh) {   // kantong kain; x,y = tengah bawah
  D.rr(x - w / 2, y - hh * .82, w, hh * .82, w * .32, "#d39a5c", COL.ink, 4);
  D.poly([[x - w * .22, y - hh * .8], [x + w * .22, y - hh * .8], [x + w * .14, y - hh * .95], [x - w * .14, y - hh * .95]], "#c08447", COL.ink, 4);
  D.rr(x - w * .2, y - hh * .9, w * .4, 12, 6, "#8b5a2b", COL.ink, 3);
}
function marbleRow(D, cx, y, colors, r = 26, gap = 10) { const w = colors.length * (2 * r + gap) - gap; colors.forEach((c, i) => marble(D, cx - w / 2 + r + i * (2 * r + gap), y, r, c)); }
function frac(D, x, y, a, b, size = 60, color = COL.ink) {   // pecahan bersusun a/b
  const w = Math.max(String(a).length, String(b).length) * size * .55 + size * .3;
  D.text(String(a), x, y - size * .55, { size, color }); D.line([[x - w / 2, y], [x + w / 2, y]], color, Math.max(3, size * .07)); D.text(String(b), x, y + size * .6, { size, color });
}
function scaleLine(D, x1, x2, y, labels = true) {   // garis peluang 0 … 1
  D.line([[x1, y], [x2, y]], COL.ink, 6);
  [[0, "0", "mustahil", COL.coral], [.5, "½", "mungkin", "#d08a00"], [1, "1", "pasti", COL.green]].forEach(([v, n, l, c]) => {
    const x = lerp(x1, x2, v); D.line([[x, y - 14], [x, y + 14]], COL.ink, 5); D.text(n, x, y - 38, { size: 34 }); if (labels) D.text(l, x, y + 44, { size: 28, color: c });
  });
}
const sx = (x1, x2, v) => lerp(x1, x2, v);
function spinner(D, cx, cy, r, parts, ang) {   // parts: [[bobot, warna, label]]; jarum menunjuk sudut ang
  const tot = parts.reduce((a, q) => a + q[0], 0) || 1; let a0 = -Math.PI / 2;
  parts.forEach(([w, c, l]) => { if (!w) return; const a1 = a0 + w / tot * 2 * Math.PI; D.g.beginPath(); D.g.moveTo(cx, cy); D.g.arc(cx, cy, r, a0, a1); D.g.closePath(); D.g.fillStyle = c; D.g.fill(); D.g.lineWidth = 4; D.g.strokeStyle = "#fff"; D.g.stroke();
    if (l) { const m = (a0 + a1) / 2; D.text(l, cx + Math.cos(m) * r * .62, cy + Math.sin(m) * r * .62, { size: r * .17, color: "#fff", stroke: 5, strokeColor: "rgba(0,0,0,.28)" }); } a0 = a1; });
  D.circ(cx, cy, r, null, COL.ink, 5);
  D.arrow(cx, cy, cx + Math.cos(ang) * r * .84, cy + Math.sin(ang) * r * .84, COL.ink, 8); D.circ(cx, cy, r * .09, COL.ink);
}
function sectorAt(parts, ang) {
  const tot = parts.reduce((a, q) => a + q[0], 0); let u = (((ang + Math.PI / 2) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI) / (2 * Math.PI) * tot;
  for (let i = 0; i < parts.length; i++) { if (!parts[i][0]) continue; if (u < parts[i][0]) return i; u -= parts[i][0]; }
  return parts.findIndex((q) => q[0] > 0);
}
const badge = (D, x, y, w, txt, fill, c) => { D.rr(x - w / 2, y - 40, w, 80, 24, fill, c, 5); D.text(txt, x, y + 2, { size: 40, color: c }); };

// ---------- VIDEO ----------
const V_PL_INTRO = [
  { say: "Halo, aku Kak Owi! Selamat datang di Pulau Peluang. Di sini kita belajar menebak apa yang mungkin terjadi.", draw(D, p, t) {
    D.bg("#fdf6e8"); D.owl(230, 470, 1.5 * ease.back(seg(p, 0, .3)), false, t);
    D.alpha(seg(p, .2, .45), () => { D.text("PELUANG", 640, 190, { size: 104, color: PK, stroke: 10 }); die(D, 560, 350, 110, 5, { rot: Math.sin(t * 2) * .15 }); coin(D, 730, 350, 58, "G", Math.cos(t * 3)); });
  } },
  { say: "Besok pagi, matahari terbit dari timur. Itu pasti terjadi.", draw(D, p) {
    D.bg("#ffeccf"); const y = lerp(480, 230, ease.out(seg(p, 0, .6)));
    D.circ(260, y, 80, "#ffd23f", "#f4a300", 6); D.rr(0, 400, 960, 140, 0, "#9bd88a"); D.text("timur", 260, 460, { size: 32, color: "#3b7a2a" });
    D.alpha(seg(p, .45, .65), () => badge(D, 680, 230, 330, "PASTI ✅", "#e3f6ea", COL.green));
  } },
  { say: "Kucing peliharaanmu tiba-tiba bisa berbicara bahasa Inggris. Itu mustahil, tidak mungkin terjadi.", draw(D, p, t) {
    D.bg("#eaf7ff"); D.text("🐱", 250, 340 + Math.sin(t * 3) * 5, { size: 170 }); D.alpha(seg(p, .1, .3), () => D.bubble(360, 110, 240, 100, "Hello!"));
    D.alpha(seg(p, .45, .6), () => { D.line([[370, 115], [590, 205]], COL.coral, 12); D.line([[590, 115], [370, 205]], COL.coral, 12); });
    D.alpha(seg(p, .55, .75), () => badge(D, 740, 360, 330, "MUSTAHIL ❌", "#ffe3e3", COL.coral));
  } },
  { say: "Kalau kita melempar koin, hasilnya bisa angka, bisa juga gambar. Itu mungkin terjadi, tapi tidak pasti.", draw(D, p, t) {
    D.bg("#fdf6e8"); const ph = (t * 1.2) % 1, y = 360 - 230 * 4 * ph * (1 - ph), c = Math.cos(t * 9);
    coin(D, 300, y, 80, c > 0 ? "A" : "G", c); D.text("✋", 300, 470, { size: 80 });
    D.alpha(seg(p, .2, .4), () => { D.text("angka?", 640, 150, { size: 44 }); D.text("gambar?", 640, 220, { size: 44 }); });
    D.alpha(seg(p, .55, .75), () => badge(D, 660, 360, 330, "MUNGKIN 🤔", "#fff4d6", "#c07a00"));
  } },
  { say: "Kita bisa menaruh semua kejadian di garis peluang. Ujung kiri, nol, artinya mustahil. Ujung kanan, satu, artinya pasti.", draw(D, p) {
    D.bg("#fffdf8"); const x1 = 130, x2 = 830, y = 320; scaleLine(D, x1, x2, y);
    D.alpha(seg(p, .15, .3), () => D.text("🐱🗣️", sx(x1, x2, 0), 200, { size: 60 }));
    D.alpha(seg(p, .35, .5), () => coin(D, sx(x1, x2, .5), 200, 34, "G"));
    D.alpha(seg(p, .6, .75), () => D.text("☀️", sx(x1, x2, 1), 200, { size: 64 }));
    D.alpha(seg(p, .8, .95), () => D.text("garis peluang", 480, 470, { size: 40, color: PKD }));
  } },
  { say: "Peluang adalah angka yang mengukur seberapa besar kemungkinan sesuatu terjadi. Ayo kita mulai!", draw(D, p, t) {
    D.bg("#fdf6e8"); D.owl(190, 480, 1.3, true, t);
    D.alpha(seg(p, 0, .3), () => D.text("Peluang", 590, 190, { size: 96, color: PK, stroke: 8 }));
    D.alpha(seg(p, .3, .6), () => { D.text("= seberapa besar", 590, 320, { size: 52 }); D.text("kemungkinan terjadi", 590, 390, { size: 52, color: PKD }); });
  } },
];

const DX = (i) => 130 + i * 140;
const V_PECAHAN = [
  { say: "Koin punya dua sisi, angka dan gambar. Kalau dilempar, ada dua kemungkinan hasil.", draw(D, p) {
    D.bg("#fdf6e8"); D.alpha(ease.out(seg(p, 0, .3)), () => { coin(D, 320, 240, 100, "A"); D.text("angka", 320, 380, { size: 40 }); });
    D.alpha(ease.out(seg(p, .2, .5)), () => { coin(D, 640, 240, 100, "G"); D.text("gambar", 640, 380, { size: 40 }); });
    D.alpha(seg(p, .6, .8), () => D.text("2 kemungkinan", 480, 470, { size: 46, color: PKD }));
  } },
  { say: "Kita ingin mendapat gambar. Hanya satu dari dua kemungkinan. Jadi peluangnya satu per dua, atau setengah.", draw(D, p) {
    D.bg("#fdf6e8"); coin(D, 200, 170, 64, "A"); coin(D, 380, 170, 64, "G"); D.alpha(seg(p, .05, .25), () => D.circ(380, 170, 82, null, PK, 7));
    D.alpha(seg(p, .25, .45), () => D.text("1 dari 2", 290, 300, { size: 46 }));
    D.alpha(seg(p, .45, .7), () => { D.text("peluang gambar =", 680, 150, { size: 38, color: COL.soft }); frac(D, 620, 290, 1, 2, 80, PKD); D.text("= ½", 760, 290, { size: 70, color: PKD }); });
  } },
  { say: "Dadu punya enam sisi, dari satu sampai enam. Peluang mendapat angka enam adalah satu per enam.", draw(D, p) {
    D.bg("#fdf6e8"); for (let i = 0; i < 6; i++) D.alpha(ease.out(seg(p, i * .06, i * .06 + .2)), () => die(D, DX(i), 200, 100, i + 1, { ring: i === 5 && p > .5 ? PK : null }));
    D.alpha(seg(p, .55, .75), () => { D.text("peluang angka 6 =", 400, 400, { size: 40, color: COL.soft }); frac(D, 640, 400, 1, 6, 64, PKD); });
  } },
  { say: "Bagaimana dengan angka genap? Ada tiga, yaitu dua, empat, dan enam. Jadi peluangnya tiga per enam, sama dengan setengah.", draw(D, p) {
    D.bg("#fdf6e8"); for (let i = 0; i < 6; i++) die(D, DX(i), 200, 100, i + 1, { ring: (i + 1) % 2 === 0 && p > .2 + i * .06 ? PK : null });
    D.alpha(seg(p, .5, .7), () => { D.text("genap:", 270, 400, { size: 40, color: COL.soft }); frac(D, 420, 400, 3, 6, 64, PKD); D.text("=", 530, 400, { size: 64 }); frac(D, 620, 400, 1, 2, 64, PKD); });
  } },
  { say: "Rumusnya: peluang sama dengan banyak hasil yang kita inginkan, dibagi banyak semua hasil yang mungkin.", draw(D, p) {
    D.bg("#fdf6e8"); D.text("peluang", 200, 270, { size: 64, color: PKD }); D.text("=", 330, 270, { size: 64 });
    D.alpha(seg(p, .15, .4), () => D.text("hasil yang diinginkan", 630, 205, { size: 44, color: COL.green }));
    D.alpha(seg(p, .15, .4), () => D.line([[400, 270], [860, 270]], COL.ink, 6));
    D.alpha(seg(p, .45, .7), () => D.text("semua hasil yang mungkin", 630, 335, { size: 44, color: COL.blue }));
  } },
  { say: "Peluang mendapat angka tujuh pada dadu? Nol per enam, yaitu nol. Mustahil! Peluang mendapat angka satu sampai enam? Enam per enam, yaitu satu. Pasti!", draw(D, p) {
    D.bg("#fffdf8"); D.alpha(seg(p, .05, .2), () => { D.text("angka 7", 180, 130, { size: 44 }); frac(D, 360, 130, 0, 6, 52, COL.coral); D.text("= 0  mustahil", 600, 130, { size: 44, color: COL.coral }); });
    D.alpha(seg(p, .5, .65), () => { D.text("angka 1–6", 180, 290, { size: 44 }); frac(D, 360, 290, 6, 6, 52, COL.green); D.text("= 1  pasti", 580, 290, { size: 44, color: COL.green }); });
    scaleLine(D, 160, 800, 450, false);
  } },
];

const V_PERCOBAAN = (() => {
  const B = { x: 120, y: 70, w: 720, h: 330, xm: 1000, ym: 100 };
  return [
    { say: "Peluang mendapat gambar pada koin adalah setengah. Apakah artinya, kalau dilempar dua kali, pasti keluar satu gambar?", draw(D, p, t) {
      D.bg("#fdf6e8"); D.text("peluang gambar = ½", 480, 90, { size: 46, color: PKD });
      coin(D, 360, 270, 80, Math.cos(t * 7) > 0 ? "A" : "G", Math.cos(t * 7)); coin(D, 600, 270, 80, Math.cos(t * 7 + 1) > 0 ? "A" : "G", Math.cos(t * 7 + 1));
      D.alpha(seg(p, .5, .7), () => D.text("2 kali lempar → pasti 1 gambar?", 480, 440, { size: 42 }));
    } },
    { say: "Belum tentu! Coba lempar sepuluh kali. Bisa saja gambar muncul tujuh kali.", draw(D, p) {
      D.bg("#fdf6e8"); const n = Math.floor(seg(p, .05, .8) * 10 + 1e-6);
      for (let i = 0; i < n; i++) coin(D, 190 + (i % 5) * 145, 150 + Math.floor(i / 5) * 150, 54, FLIPS[i]);
      D.text(`gambar: ${RUN_G[n - 1] || 0} dari ${n}`, 480, 470, { size: 46, color: PKD });
    } },
    { say: "Sekarang lempar seratus kali. Hasilnya makin dekat ke setengah, sekitar lima puluh kali gambar.", draw(D, p) {
      D.bg("#fdf6e8"); const n = Math.max(1, Math.floor(seg(p, .05, .85) * 100)), g = RUN_G[n - 1], a = n - g;
      D.text(`${n} kali lempar`, 480, 70, { size: 44 });
      const bar = (y, lab, k, c) => { D.text(lab, 200, y, { size: 36, align: "right" }); D.rr(220, y - 30, 600, 60, 14, "#efe7d6"); D.rr(220, y - 30, Math.max(2, 600 * k / 100), 60, 14, c); D.text(String(k), 236 + 600 * k / 100, y, { size: 34, align: "left" }); };
      bar(200, "gambar ★", g, PK); bar(320, "angka", a, COL.blue);
      D.alpha(seg(p, .85, 1), () => D.text("hampir sama banyak!", 480, 450, { size: 40, color: PKD }));
    } },
    { say: "Kalau dilempar seribu kali, hasilnya hampir tepat setengah! Makin banyak percobaan, makin dekat ke peluangnya.", draw(D, p) {
      D.bg("#fffdf8"); axes(D, B, "banyak lemparan", "% gambar", 5, 4);
      D.line([toPx(0, 50, B), toPx(1000, 50, B)], PK, 3, [10, 8]); D.text("50% = ½", B.x + B.w - 4, toPx(0, 50, B)[1] - 20, { size: 22, color: PKD, align: "right" });
      const n = Math.max(2, Math.floor(seg(p, .05, .85) * 1000)), pts = []; for (let i = 1; i <= n; i += (i < 60 ? 1 : 4)) pts.push(toPx(i, RUN_G[i - 1] / i * 100, B)); D.line(pts, COL.blue, 4);
      D.rr(560, 420, 330, 70, 18, "#fff", PK, 4); D.text(`${n}× → ${fmt(RUN_G[n - 1] / n * 100, 1)}% gambar`, 725, 456, { size: 28, color: PKD });
    } },
    { say: "Peluang tidak bisa memberi tahu hasil satu lemparan. Peluang memberi tahu apa yang terjadi kalau kita mencoba berkali-kali.", draw(D, p, t) {
      D.bg("#fdf6e8"); D.owl(180, 480, 1.2, false, t);
      D.alpha(seg(p, .05, .3), () => { D.text("1 lemparan:", 600, 170, { size: 44 }); D.text("tidak bisa ditebak 🤷", 600, 230, { size: 44, color: COL.coral }); });
      D.alpha(seg(p, .45, .7), () => { D.text("banyak lemparan:", 600, 340, { size: 44 }); D.text("mendekati peluangnya 🎯", 600, 400, { size: 44, color: COL.green }); });
    } },
  ];
})();

const R3B1 = [MC.merah, MC.merah, MC.merah, MC.biru];
const V_KELERENG = [
  { say: "Di dalam kantong ada tiga kelereng merah dan satu kelereng biru. Kita ambil satu tanpa melihat.", draw(D, p, t) {
    D.bg("#fdf6e8"); bag(D, 330, 470, 300, 330);
    R3B1.forEach((c, i) => { const k = ease.inOut(seg(p, .05 + i * .1, .25 + i * .1)); marble(D, lerp(620 + i * 70, 290 + (i % 2) * 70, k), lerp(150, 330 + Math.floor(i / 2) * 50, k), 26, c); });
    D.alpha(seg(p, .6, .8), () => { D.text("🙈", 700, 300 + Math.sin(t * 3) * 5, { size: 110 }); D.text("tanpa melihat", 700, 420, { size: 36 }); });
  } },
  { say: "Kelereng mana yang lebih mungkin terambil? Merah! Karena jumlahnya lebih banyak.", draw(D, p, t) {
    D.bg("#fdf6e8"); [0, 1, 2].forEach((i) => marble(D, 230 + i * 90, 230 - (p > .35 ? Math.abs(Math.sin(t * 5 + i)) * 24 : 0), 36, MC.merah)); marble(D, 690, 230, 36, MC.biru);
    D.text("3 merah", 320, 320, { size: 40, color: MC.merah }); D.text("1 biru", 690, 320, { size: 40, color: MC.biru });
    D.alpha(seg(p, .35, .55), () => D.text("merah lebih mungkin!", 480, 440, { size: 48, color: PKD, stroke: 8 }));
  } },
  { say: "Peluang mendapat merah adalah tiga per empat. Peluang mendapat biru adalah satu per empat.", draw(D, p) {
    D.bg("#fdf6e8"); marbleRow(D, 480, 110, R3B1, 30);
    D.alpha(seg(p, .1, .35), () => { marble(D, 200, 300, 30, MC.merah); D.text("merah", 200, 360, { size: 32 }); frac(D, 330, 310, 3, 4, 66, MC.merah); });
    D.alpha(seg(p, .5, .75), () => { marble(D, 590, 300, 30, MC.biru); D.text("biru", 590, 360, { size: 32 }); frac(D, 720, 310, 1, 4, 66, MC.biru); });
  } },
  { say: "Tiga per empat sama dengan tujuh puluh lima persen. Satu per empat sama dengan dua puluh lima persen. Kalau dijumlahkan, hasilnya seratus persen.", draw(D, p) {
    D.bg("#fdf6e8"); const k = ease.out(seg(p, .05, .5)), W = 720, x = 120, y = 210;
    D.rr(x, y, W, 100, 20, "#efe7d6"); D.rr(x, y, W * .75 * k, 100, 20, MC.merah); D.alpha(seg(p, .3, .5), () => D.rr(x + W * .75, y, W * .25, 100, 20, MC.biru));
    D.alpha(seg(p, .15, .3), () => D.text("75%", x + W * .375, y + 52, { size: 50, color: "#fff" })); D.alpha(seg(p, .35, .5), () => D.text("25%", x + W * .875, y + 52, { size: 40, color: "#fff" }));
    D.alpha(seg(p, .7, .9), () => D.text("75% + 25% = 100%", 480, 420, { size: 52, color: PKD }));
  } },
  { say: "Kalau kita tambah dua kelereng biru, jumlahnya jadi tiga merah dan tiga biru. Peluangnya sama, masing-masing setengah. Adil!", draw(D, p) {
    D.bg("#fdf6e8"); const nb = 1 + Math.floor(seg(p, .1, .5) * 2 + 1e-6);
    marbleRow(D, 480, 150, [MC.merah, MC.merah, MC.merah, ...Array(nb).fill(MC.biru)], 32);
    D.alpha(seg(p, .5, .7), () => { frac(D, 330, 320, 3, 6, 56, MC.merah); D.text("=", 480, 320, { size: 56 }); frac(D, 630, 320, 3, 6, 56, MC.biru); });
    D.alpha(seg(p, .75, .9), () => D.text("sama-sama ½ → adil ⚖️", 480, 470, { size: 44, color: COL.green }));
  } },
  { say: "Ingat ya, makin banyak kelereng suatu warna, makin besar peluangnya terambil.", draw(D, p, t) {
    D.bg("#fdf6e8"); D.owl(180, 480, 1.2, true, t);
    D.alpha(seg(p, .05, .35), () => { D.text("makin banyak", 600, 200, { size: 60, color: PKD }); D.text("↓", 600, 270, { size: 60 }); D.text("makin besar peluangnya", 600, 340, { size: 52 }); });
  } },
];

const V_DUA = (() => {
  const T0 = { x: 130, y: 80 }, CS = 56;   // tabel jumlah dua dadu
  const table = (D, x0, y0, upto, hl) => {
    for (let j = 0; j < 6; j++) die(D, x0 + (j + 1.5) * CS, y0 + CS / 2, CS * .7, j + 1);
    for (let i = 0; i < 6; i++) die(D, x0 + CS / 2, y0 + (i + 1.5) * CS, CS * .7, i + 1, { fill: "#fff3f7" });
    for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) { if (i * 6 + j >= upto) continue; const s = i + j + 2, c = hl ? hl(s) : null;
      D.rr(x0 + (j + 1) * CS + 3, y0 + (i + 1) * CS + 3, CS - 6, CS - 6, 10, c || "#fff", "rgba(38,41,61,.25)", 2); D.text(String(s), x0 + (j + 1.5) * CS, y0 + (i + 1.5) * CS + 2, { size: 26, color: c ? "#fff" : COL.ink }); }
  };
  const treeRows = [["A", "A"], ["A", "G"], ["G", "A"], ["G", "G"]];
  const tree = (D, p0, hl) => {
    const root = [120, 270], L1 = [[320, 160], [320, 380]], L2 = [[540, 105], [540, 215], [540, 325], [540, 435]];
    D.circ(root[0], root[1], 14, COL.ink);
    L1.forEach((q, i) => D.alpha(seg(p0, .05 + i * .1, .2 + i * .1), () => { D.line([root, q], COL.soft, 5); coin(D, q[0], q[1], 34, i ? "G" : "A"); }));
    L2.forEach((q, i) => D.alpha(seg(p0, .3 + i * .1, .45 + i * .1), () => { D.line([L1[i >> 1], q], COL.soft, 5); coin(D, q[0], q[1], 30, treeRows[i][1]);
      const c = hl ? hl(i) : null; if (c) D.rr(630, q[1] - 34, 280, 68, 18, c); D.text(treeRows[i].map((s) => (s === "A" ? "angka" : "gambar")).join(" – "), 770, q[1], { size: 28, color: c ? "#fff" : COL.ink }); }));
  };
  return [
    { say: "Sekarang kita lempar dua koin sekaligus. Apa saja hasil yang mungkin?", draw(D, p, t) {
      D.bg("#fdf6e8"); coin(D, 360, 260, 90, Math.cos(t * 8) > 0 ? "A" : "G", Math.cos(t * 8)); coin(D, 600, 260, 90, Math.cos(t * 6 + 2) > 0 ? "A" : "G", Math.cos(t * 6 + 2));
      D.alpha(seg(p, .4, .6), () => D.text("hasilnya apa saja?", 480, 440, { size: 48, color: PKD }));
    } },
    { say: "Ada empat: angka angka, angka gambar, gambar angka, dan gambar gambar. Kita bisa menggambarnya seperti cabang pohon.", draw(D, p) { D.bg("#fffdf8"); tree(D, p); } },
    { say: "Peluang mendapat dua gambar adalah satu per empat. Peluang mendapat satu angka dan satu gambar adalah dua per empat, yaitu setengah!", draw(D, p) {
      D.bg("#fffdf8"); tree(D, 1, (i) => (i === 3 && p > .05 ? PK : (i === 1 || i === 2) && p > .5 ? "#f4840b" : null));
      D.alpha(seg(p, .15, .3), () => { D.rr(150, 455, 150, 70, 16, "#fff", PK, 4); D.text("GG = ¼", 225, 490, { size: 32, color: PKD }); });
      D.alpha(seg(p, .6, .75), () => { D.rr(320, 455, 240, 70, 16, "#fff", "#f4840b", 4); D.text("AG, GA = 2/4 = ½", 440, 490, { size: 30, color: "#b45f06" }); });
    } },
    { say: "Sekarang dua dadu dilempar bersama, lalu angkanya dijumlahkan. Ada tiga puluh enam pasangan. Kita susun dalam tabel.", draw(D, p) {
      D.bg("#fffdf8"); table(D, T0.x, T0.y, Math.floor(seg(p, .05, .85) * 36 + 1e-6));
      D.alpha(seg(p, .3, .5), () => { D.text("6 × 6", 740, 220, { size: 60, color: PKD }); D.text("= 36 pasangan", 740, 290, { size: 40 }); });
    } },
    { say: "Jumlah tujuh muncul paling sering, enam kali! Jumlah dua dan dua belas hanya sekali. Itulah sebabnya angka tujuh paling sering keluar.", draw(D, p) {
      D.bg("#fffdf8"); const x0 = 20; table(D, x0, T0.y, 36, (s) => (s === 7 && p > .05 ? PK : (s === 2 || s === 12) && p > .45 ? COL.blue : null));
      const G = { x: 450, y: 110, w: 460, h: 300 };
      for (let s = 2; s <= 12; s++) { const n = 6 - Math.abs(s - 7), bw = G.w / 11, x = G.x + (s - 2) * bw, hh = n / 6 * G.h * ease.out(seg(p, .1, .5));
        D.rr(x + 3, G.y + G.h - hh, bw - 6, hh, 6, s === 7 ? PK : s === 2 || s === 12 ? COL.blue : "#c9bfd8"); D.text(String(s), x + bw / 2, G.y + G.h + 20, { size: 20, color: COL.soft }); }
      D.alpha(seg(p, .2, .4), () => D.text("7 → 6 kali!", G.x + G.w / 2, G.y - 30, { size: 36, color: PKD }));
      D.alpha(seg(p, .7, .9), () => D.text("peluang jumlah 7 = 6/36 = 1/6", G.x + G.w / 2, 480, { size: 30 }));
    } },
  ];
})();

const SP_HALF = [[1, MC.merah, ""], [1, MC.biru, ""]], SP_31 = [[3, MC.merah, ""], [1, MC.biru, ""]];
const spinAng = (p, a, b, turns, end) => -Math.PI / 2 + turns * 2 * Math.PI * ease.out(seg(p, a, b)) + end * ease.out(seg(p, a, b));
const V_ADIL = [
  { say: "Rina dan Dodi bermain putaran. Kalau jarum berhenti di merah, Rina menang. Kalau di biru, Dodi menang.", draw(D, p, t) {
    D.bg("#fdf6e8"); spinner(D, 300, 280, 180, SP_HALF, -Math.PI / 2 + t * 5);
    D.alpha(seg(p, .2, .4), () => { marble(D, 600, 200, 22, MC.merah); D.text("Rina menang", 640, 200, { size: 40, align: "left" }); });
    D.alpha(seg(p, .55, .75), () => { marble(D, 600, 320, 22, MC.biru); D.text("Dodi menang", 640, 320, { size: 40, align: "left" }); });
  } },
  { say: "Kalau merah dan biru sama besar, peluang keduanya setengah. Permainan ini adil.", draw(D, p) {
    D.bg("#fdf6e8"); spinner(D, 300, 280, 180, SP_HALF, spinAng(p, 0, .5, 3, 2.2));
    D.alpha(seg(p, .2, .4), () => { frac(D, 620, 200, 1, 2, 54, MC.merah); D.text("=", 720, 200, { size: 54 }); frac(D, 810, 200, 1, 2, 54, MC.biru); });
    D.alpha(seg(p, .55, .75), () => badge(D, 715, 400, 300, "ADIL ⚖️", "#e3f6ea", COL.green));
  } },
  { say: "Tapi lihat putaran ini. Bagian merahnya tiga kali lebih besar. Peluang merah tiga per empat, biru hanya satu per empat. Tidak adil!", draw(D, p) {
    D.bg("#fdf6e8"); spinner(D, 300, 280, 180, SP_31, spinAng(p, 0, .45, 3, 1.1));
    D.alpha(seg(p, .3, .5), () => { frac(D, 620, 200, 3, 4, 54, MC.merah); D.text("≠", 720, 200, { size: 54 }); frac(D, 810, 200, 1, 4, 54, MC.biru); });
    D.alpha(seg(p, .7, .85), () => badge(D, 715, 400, 340, "TIDAK ADIL ⚠️", "#ffe3e3", COL.coral));
  } },
  { say: "Permainan yang adil adalah permainan yang peluang menang setiap pemainnya sama besar.", draw(D, p, t) {
    D.bg("#fdf6e8"); const tilt = Math.sin(t * 2) * .03; D.g.save(); D.g.translate(480, 250); D.g.rotate(tilt);
    D.line([[-260, 0], [260, 0]], COL.ink, 10); D.rr(-330, 0, 140, 22, 8, MC.merah); D.rr(190, 0, 140, 22, 8, MC.biru); D.g.restore(); D.poly([[480, 250], [440, 340], [520, 340]], COL.soft);
    D.alpha(seg(p, .2, .5), () => { D.text("adil = peluang menang", 480, 420, { size: 46 }); D.text("setiap pemain sama", 480, 480, { size: 46, color: COL.green }); });
  } },
  { say: "Jadi, sebelum bermain, hitung dulu peluangnya. Jangan sampai tertipu permainan yang terlihat adil padahal tidak!", draw(D, p, t) {
    D.bg("#fdf6e8"); D.owl(190, 480, 1.3, true, t);
    D.alpha(seg(p, .05, .3), () => D.text("Hitung dulu", 600, 200, { size: 76, color: PK, stroke: 8 }));
    D.alpha(seg(p, .3, .55), () => D.text("peluangnya! ✏️", 600, 300, { size: 64, color: PKD }));
  } },
];

const V_KEHIDUPAN_P = [
  ["☔", "Prakiraan cuaca", "Peluang hujan tujuh puluh persen artinya, dari sepuluh hari seperti ini, kira-kira tujuh hari turun hujan."],
  ["⚽", "Sepak bola", "Wasit melempar koin untuk menentukan tim yang memulai, karena peluang kedua tim sama."],
  ["🎲", "Permainan papan", "Ular tangga dan ludo memakai dadu, supaya setiap pemain punya peluang yang sama."],
  ["📱", "Keyboard ponsel", "Ponsel menebak kata berikutnya yang paling mungkin kamu ketik."],
  ["🏥", "Dokter", "Dokter memakai peluang untuk menilai seberapa besar sebuah obat bisa menyembuhkan."],
  ["🚗", "Keselamatan", "Insinyur menghitung peluang kecelakaan, supaya jalan dan mobil dibuat lebih aman."],
].map(([e, judul, kal], i) => ({ say: judul + ". " + kal, draw(D, p, t) {
  D.bg(i % 2 ? "#eaf7ff" : "#fdf6e8"); D.text(e, 480, 210 + Math.sin(t * 2) * 8, { size: 170 * ease.back(seg(p, 0, .25)) });
  D.alpha(seg(p, .15, .35), () => { D.text(judul, 480, 400, { size: 52, color: PKD }); D.text("🎲", 860, 90, { size: 80, alpha: .35 }); });
} }));

// ---------- ALAT INTERAKTIF ----------
const segBtns = (items, cur, on, label) => { const el = h("div", { class: "seg", role: "group", "aria-label": label }); items.forEach(([l, v]) => el.append(h("button", { class: v === cur ? "on" : "", onclick: (e) => { [...el.children].forEach((b) => b.classList.remove("on")); e.currentTarget.classList.add("on"); on(v); } }, l))); return el; };
const pct = (a, b) => (b ? fmt(a / b * 100, 1) + "%" : "–");
const fracTxt = (a, b) => `${a}/${b}`;

function wTebak() {   // sortir kejadian: mustahil / mungkin / pasti
  const ITEMS = [
    ["☀️", "Matahari terbit dari timur besok pagi", 2], ["🐔", "Ayam bertelur emas", 0], ["🌧️", "Besok turun hujan", 1], ["🎲", "Dadu biasa keluar angka 7", 0],
    ["💰", "Koin dilempar keluar gambar", 1], ["📅", "Hari setelah Senin adalah Selasa", 2], ["🐘", "Gajah bisa terbang sendiri", 0], ["🎂", "Temanmu berulang tahun bulan ini", 1],
  ];
  const NAMES = ["Mustahil", "Mungkin", "Pasti"], POS = [0, .5, 1];
  let idx = 0, placed = [], wrong = 0;
  const C = makeCanvas(900, 300, (g) => {
    const D = kit(g); D.bg("#fffdf8"); scaleLine(D, 90, 810, 180);
    const stacks = [0, 0, 0]; placed.forEach(([e, k]) => { const n = stacks[k]++; D.text(e, sx(90, 810, POS[k]) + (n % 3 - 1) * 46, 110 - Math.floor(n / 3) * 46, { size: 40 }); });
    if (idx >= ITEMS.length) D.text("Selesai! 🎉", 450, 270, { size: 30, color: PKD });
  });
  const card = h("div", { class: "formula", style: { fontSize: "1.3rem" } }), fb = h("div", { class: "feedback", role: "status" }), sc = h("b", {}, "0");
  const show = () => { if (idx < ITEMS.length) card.textContent = `${ITEMS[idx][0]} ${ITEMS[idx][1]}`; else { card.textContent = "🎉 Semua kejadian sudah ditaruh di garis peluang!"; if (wrong === 0) confetti(60); } sc.textContent = placed.length + " / " + ITEMS.length; C.redraw(); };
  const pick = (k) => { if (idx >= ITEMS.length) return; const it = ITEMS[idx], ok = k === it[2]; fb.className = "feedback show " + (ok ? "good" : "bad");
    fb.textContent = ok ? `🎉 Benar, ${NAMES[k].toLowerCase()}!` : `Hmm, coba pikir lagi. Apakah "${it[1].toLowerCase()}" bisa terjadi? Selalu terjadi?`;
    if (ok) { placed.push([it[0], k]); idx++; } else wrong++; show(); };
  const reset = () => { idx = 0; placed = []; wrong = 0; fb.className = "feedback"; show(); };
  show();
  return h("div", { class: "widget" }, C.cv, h("div", { class: "ctrls" }, card,
    h("div", { class: "row", style: { justifyContent: "center" } }, NAMES.map((n, k) => h("button", { class: "btn" + (k === 1 ? " soft" : " white"), onclick: () => pick(k) }, ["❌ ", "🤔 ", "✅ "][k] + n))), fb,
    h("div", { class: "row" }, h("span", { class: "muted" }, "Sudah ditaruh: ", sc), h("button", { class: "btn white small", onclick: reset }, "↺ Ulangi"))));
}

function wDadu() {   // pilih kejadian pada satu dadu, lihat pecahannya, lalu lempar
  const EV = { enam: ["Angka 6", (n) => n === 6], genap: ["Angka genap", (n) => n % 2 === 0], lebih4: ["Lebih dari 4", (n) => n > 4], kurang3: ["Kurang dari 3", (n) => n < 3], tujuh: ["Angka 7", () => false], semua: ["Angka 1 sampai 6", () => true] };
  let ev = "genap", roll = 0, anim = 0, raf = 0, hits = 0, tries = 0;
  const C = makeCanvas(900, 360, (g) => {
    const D = kit(g), f = EV[ev][1]; D.bg("#fffdf8");
    for (let i = 1; i <= 6; i++) die(D, 95 + (i - 1) * 142, 90, 92, i, { ring: f(i) ? PK : null, fill: f(i) ? PKL : "#fff" });
    const k = [1, 2, 3, 4, 5, 6].filter(f).length; D.text("peluang =", 230, 250, { size: 34, color: COL.soft }); frac(D, 370, 250, k, 6, 48, PKD);
    D.text(`≈ ${fmt(k / 6 * 100, 1)}%`, 470, 250, { size: 34, align: "left", color: PKD });
    if (roll) { die(D, 780, 260, 110, roll, { rot: anim ? Math.sin(anim * 20) * .4 : 0, ring: anim ? null : f(roll) ? COL.green : COL.coral }); if (!anim) D.text(f(roll) ? "terjadi ✓" : "tidak ✗", 780, 345, { size: 22, color: f(roll) ? COL.green : COL.coral }); }
    else D.text("🎲 tekan Lempar", 780, 260, { size: 24, color: COL.soft });
  });
  const oHit = h("b"), oFrac = h("b");
  const upd = () => { const k = [1, 2, 3, 4, 5, 6].filter(EV[ev][1]).length; oFrac.textContent = `${k}/6 = ${fmt(k / 6, 3)}`; oHit.textContent = tries ? `${hits} dari ${tries} (${pct(hits, tries)})` : "–"; C.redraw(); };
  const throwOne = () => { cancelAnimationFrame(raf); const t0 = performance.now();
    const step = (ts) => { if (!C.cv.isConnected) return; anim = (ts - t0) / 1000; roll = rnd(1, 6); if (anim < .6) { C.redraw(); raf = requestAnimationFrame(step); } else { anim = 0; tries++; if (EV[ev][1](roll)) hits++; upd(); } };
    raf = requestAnimationFrame(step); };
  const many = (n) => () => { for (let i = 0; i < n; i++) { roll = rnd(1, 6); tries++; if (EV[ev][1](roll)) hits++; } upd(); };
  upd();
  return h("div", { class: "widget" }, C.cv, h("div", { class: "ctrls" },
    segBtns(Object.entries(EV).map(([k, v]) => [v[0], k]), ev, (v) => { ev = v; hits = 0; tries = 0; roll = 0; upd(); }, "Pilih kejadian"),
    h("div", { class: "row" }, h("button", { class: "btn", onclick: throwOne }, "🎲 Lempar"), h("button", { class: "btn white small", onclick: many(60) }, "Lempar 60×")),
    readout([["Peluang (dihitung)", oFrac], ["Hasil lemparanmu", oHit]]),
    h("p", { class: "muted", style: { margin: 0 } }, "Hitung sisi yang berwarna merah muda, lalu bagi dengan 6. Coba pilih \"Angka 7\" dan \"Angka 1 sampai 6\"!")));
}

function wLempar() {   // lempar koin/dadu berkali-kali, lihat persentasenya mendekati peluang
  let mode = "koin", rec = [], raf = 0;
  const M = { koin: { k: 2, lab: ["angka", "gambar"], target: 1, name: "gambar", p: .5 }, dadu: { k: 6, lab: ["1", "2", "3", "4", "5", "6"], target: 5, name: "angka 6", p: 1 / 6 } };
  const G = { x: 470, y: 40, w: 390, h: 250, xm: 1, ym: 100 };
  const C = makeCanvas(900, 360, (g) => {
    const D = kit(g), m = M[mode], n = rec.length; D.bg("#fffdf8");
    const cnt = Array(m.k).fill(0); rec.forEach((r) => cnt[r]++);
    const bx = 40, bw = 360 / m.k, H = 230, by = 40;
    D.line([[bx, by + H], [bx + 370, by + H]], COL.ink, 3); const ty = by + H - m.p * H * 1.6; D.line([[bx, ty], [bx + 370, ty]], PK, 3, [8, 6]); D.text(`peluang ${m.p === .5 ? "½" : "⅙"}`, bx + 370, ty - 14, { size: 18, color: PKD, align: "right" });
    cnt.forEach((c, i) => { const f = n ? c / n : 0, hh = Math.min(H, f * H * 1.6); D.rr(bx + i * bw + 6, by + H - hh, bw - 12, hh, 6, i === m.target ? PK : "#c9bfd8"); D.text(m.lab[i], bx + i * bw + bw / 2, by + H + 20, { size: 18, color: COL.soft }); if (n) D.text(fmt(f * 100, 0) + "%", bx + i * bw + bw / 2, by + H - hh - 14, { size: 16 }); });
    // garis persentase berjalan
    const xm = Math.max(10, n); G.xm = xm; axes(D, G, "lemparan", "%", 2, 4); D.line([toPx(0, m.p * 100, G), toPx(xm, m.p * 100, G)], PK, 3, [8, 6]);
    if (n) { const pts = [], st = Math.max(1, Math.floor(n / 300)); let hit = 0; for (let i = 0; i < n; i++) { if (rec[i] === m.target) hit++; if (i % st === 0 || i === n - 1) pts.push(toPx(i + 1, hit / (i + 1) * 100, G)); } D.line(pts, COL.blue, 3); }
  });
  const oN = h("b"), oHit = h("b"), oP = h("b");
  const upd = () => { const m = M[mode], n = rec.length, hit = rec.filter((r) => r === m.target).length; oN.textContent = String(n); oHit.textContent = `${hit} kali`; oP.textContent = pct(hit, n); C.redraw(); };
  const add = (n) => () => { cancelAnimationFrame(raf); const m = M[mode]; if (n <= 100) { let left = n; const step = () => { if (!C.cv.isConnected) return; const k = Math.min(left, Math.max(1, Math.ceil(n / 25))); for (let i = 0; i < k; i++) rec.push(Math.floor(rand() * m.k)); left -= k; upd(); if (left > 0) raf = requestAnimationFrame(step); }; step(); } else { for (let i = 0; i < n; i++) rec.push(Math.floor(rand() * m.k)); upd(); } };
  const lblHit = h("span");
  const setMode = (v) => { mode = v; rec = []; lblHit.textContent = `Keluar ${M[v].name}`; upd(); };
  setMode("koin");
  return h("div", { class: "widget" }, C.cv, h("div", { class: "ctrls" },
    segBtns([["💰 Koin", "koin"], ["🎲 Dadu", "dadu"]], mode, setMode, "Pilih benda"),
    h("div", { class: "row" }, h("button", { class: "btn", onclick: add(1) }, "Lempar 1×"), h("button", { class: "btn soft small", onclick: add(10) }, "10×"), h("button", { class: "btn soft small", onclick: add(100) }, "100×"), h("button", { class: "btn soft small", onclick: add(1000) }, "1000×"), h("button", { class: "btn white small", onclick: () => setMode(mode) }, "↺ Mulai lagi")),
    readout([["Banyak lemparan", oN], [lblHit, oHit], ["Persentasenya", oP]]),
    h("p", { class: "muted", style: { margin: 0 } }, "👀 Garis biru di kanan awalnya naik-turun liar. Setelah ribuan lemparan, garis itu menempel di garis merah muda (peluangnya).")));
}

function wKelereng() {   // atur isi kantong, hitung peluang, lalu ambil acak
  const cnt = { merah: 3, biru: 1, hijau: 0 }; let got = null, tally = { merah: 0, biru: 0, hijau: 0 }, raf = 0, lift = 0;
  const C = makeCanvas(900, 380, (g) => {
    const D = kit(g); D.bg("#fffdf8"); bag(D, 200, 360, 300, 330);
    const list = Object.entries(cnt).flatMap(([c, n]) => Array(n).fill(MC[c])); const per = 6;
    list.forEach((c, i) => marble(D, 200 - (Math.min(per, list.length) - 1) * 21 + (i % per) * 42, 330 - Math.floor(i / per) * 40, 18, c));
    if (!list.length) D.text("kosong", 200, 270, { size: 26, color: COL.soft });
    if (got) { marble(D, 200, 60 - lift * 10, 30, MC[got]); D.text("🤚", 250, 70, { size: 46 }); }
    const tot = list.length; let y = 70;
    Object.entries(cnt).forEach(([c, n]) => { marble(D, 450, y, 20, MC[c]); D.text(tot ? `${n}/${tot}` : "–", 520, y, { size: 30, align: "left" }); D.text(pct(n, tot), 650, y, { size: 30, align: "left", color: COL.soft });
      D.rr(450, y + 26, 400, 14, 7, "#efe7d6"); if (tot) D.rr(450, y + 26, 400 * n / tot, 14, 7, MC[c]); y += 100; });
  });
  const oT = h("b"), oMost = h("b");
  const upd = () => { const tot = cnt.merah + cnt.biru + cnt.hijau, mx = Math.max(cnt.merah, cnt.biru, cnt.hijau), top = Object.keys(cnt).filter((k) => cnt[k] === mx && mx > 0);
    oMost.textContent = !tot ? "–" : top.length > 1 ? "Sama besar: " + top.join(" & ") : top[0]; const tt = tally.merah + tally.biru + tally.hijau;
    oT.textContent = tt ? `🔴 ${tally.merah} · 🔵 ${tally.biru} · 🟢 ${tally.hijau}` : "–"; C.redraw(); };
  const pickOne = () => { const tot = cnt.merah + cnt.biru + cnt.hijau; let u = Math.floor(rand() * tot); for (const k of Object.keys(cnt)) { if (u < cnt[k]) return k; u -= cnt[k]; } return null; };
  const take = () => { if (!(cnt.merah + cnt.biru + cnt.hijau)) { toast("Kantongnya kosong. Tambahkan kelereng dulu!"); return; } cancelAnimationFrame(raf); got = pickOne(); tally[got]++; const t0 = performance.now();
    const step = (ts) => { if (!C.cv.isConnected) return; lift = Math.min(1, (ts - t0) / 400); C.redraw(); if (lift < 1) raf = requestAnimationFrame(step); }; raf = requestAnimationFrame(step); upd(); };
  const take100 = () => { if (!(cnt.merah + cnt.biru + cnt.hijau)) return; for (let i = 0; i < 100; i++) tally[pickOne()]++; got = null; upd(); };
  const sl = (c, lab) => slider(lab, 0, 8, 1, cnt[c], (v) => { cnt[c] = v; tally = { merah: 0, biru: 0, hijau: 0 }; got = null; upd(); });
  upd();
  return h("div", { class: "widget" }, C.cv, h("div", { class: "ctrls" },
    sl("merah", "🔴 Merah"), sl("biru", "🔵 Biru"), sl("hijau", "🟢 Hijau"),
    h("div", { class: "row" }, h("button", { class: "btn", onclick: take }, "🤚 Ambil satu (lalu dikembalikan)"), h("button", { class: "btn white small", onclick: take100 }, "Ambil 100×")),
    readout([["Warna paling mungkin", oMost], ["Hasil ambilanmu", oT]]),
    h("p", { class: "muted", style: { margin: 0 } }, "🎯 Tantangan: buat isi kantong supaya peluang merah tepat ½. Bisakah juga membuat peluang biru ¼?")));
}

function wDuaDadu() {   // tabel jumlah dua dadu + lempar banyak kali
  let target = 7, sim = Array(13).fill(0), simN = 0;
  const C = makeCanvas(900, 420, (g) => {
    const D = kit(g); D.bg("#fffdf8"); const x0 = 20, y0 = 20, s = 54;
    for (let j = 0; j < 6; j++) die(D, x0 + (j + 1.5) * s, y0 + s / 2, s * .68, j + 1);
    for (let i = 0; i < 6; i++) die(D, x0 + s / 2, y0 + (i + 1.5) * s, s * .68, i + 1, { fill: "#fff3f7" });
    for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) { const v = i + j + 2, on = v === target; D.rr(x0 + (j + 1) * s + 3, y0 + (i + 1) * s + 3, s - 6, s - 6, 10, on ? PK : "#fff", "rgba(38,41,61,.25)", 2); D.text(String(v), x0 + (j + 1.5) * s, y0 + (i + 1.5) * s + 2, { size: 24, color: on ? "#fff" : COL.ink }); }
    const G = { x: 440, y: 40, w: 440, h: 300 }, bw = G.w / 11, mx = Math.max(6 / 36, ...sim.map((c) => (simN ? c / simN : 0)));
    for (let v = 2; v <= 12; v++) { const th = (6 - Math.abs(v - 7)) / 36, x = G.x + (v - 2) * bw, hh = th / mx * G.h;
      D.rr(x + 4, G.y + G.h - hh, bw - 8, hh, 6, v === target ? PK : "#e3dbef"); if (simN) { const sh = sim[v] / simN / mx * G.h; D.line([[x + 6, G.y + G.h - sh], [x + bw - 6, G.y + G.h - sh]], COL.blue, 5); }
      D.text(String(v), x + bw / 2, G.y + G.h + 20, { size: 18, color: v === target ? PKD : COL.soft }); }
    D.text("batang = dari tabel", G.x, G.y - 18, { size: 18, align: "left", color: COL.soft }); if (simN) D.text("garis biru = lemparanmu", G.x + G.w, G.y - 18, { size: 18, align: "right", color: COL.blue });
    D.text("jumlah kedua dadu", G.x + G.w / 2, G.y + G.h + 48, { size: 20, color: COL.soft });
  });
  const oF = h("b"), oS = h("b");
  const upd = () => { const k = 6 - Math.abs(target - 7); oF.textContent = `${k}/36 ≈ ${fmt(k / 36 * 100, 1)}%`; oS.textContent = simN ? `${sim[target]} dari ${simN} (${pct(sim[target], simN)})` : "–"; C.redraw(); };
  const roll = (n) => () => { for (let i = 0; i < n; i++) { sim[rnd(1, 6) + rnd(1, 6)]++; simN++; } upd(); };
  upd();
  return h("div", { class: "widget" }, C.cv, h("div", { class: "ctrls" },
    slider("Jumlah yang ditebak", 2, 12, 1, target, (v) => { target = v; upd(); }),
    h("div", { class: "row" }, h("button", { class: "btn", onclick: roll(100) }, "🎲🎲 Lempar 100×"), h("button", { class: "btn white small", onclick: () => { sim = Array(13).fill(0); simN = 0; upd(); } }, "↺ Hapus hasil")),
    readout([["Peluang dari tabel", oF], ["Hasil lemparanmu", oS]]),
    h("p", { class: "muted", style: { margin: 0 } }, "Hitung kotak merah muda di tabel, lalu bagi dengan 36. Jumlah berapa yang paling sering? Mana yang paling jarang?")));
}

function wPutar() {   // rancang putaran sendiri, adil atau tidak?
  const P = { merah: 2, biru: 2, kuning: 0 }; let ang = -Math.PI / 2, raf = 0, wins = { merah: 0, biru: 0, kuning: 0 }, spinning = false, last = null;
  const parts = () => [[P.merah, MC.merah, "Rina"], [P.biru, MC.biru, "Dodi"], [P.kuning, MC.kuning, "Sari"]];
  const C = makeCanvas(900, 380, (g) => {
    const D = kit(g); D.bg("#fffdf8"); spinner(D, 220, 190, 165, parts(), ang);
    const tot = P.merah + P.biru + P.kuning; let y = 80;
    [["merah", "Rina"], ["biru", "Dodi"], ["kuning", "Sari"]].forEach(([c, n]) => { if (!P[c]) return; marble(D, 470, y, 18, MC[c]); D.text(n, 500, y, { size: 30, align: "left" }); D.text(`${P[c]}/${tot}`, 640, y, { size: 30, align: "left", color: PKD }); D.text(`menang ${wins[c]}×`, 740, y, { size: 22, align: "left", color: COL.soft }); y += 70; });
    if (last && !spinning) D.text(`Jarum di ${last}!`, 640, 340, { size: 30, color: MC[last] });
  });
  const oFair = h("b"), oN = h("b");
  const upd = () => { const on = Object.keys(P).filter((k) => P[k] > 0), fair = on.length >= 2 && on.every((k) => P[k] === P[on[0]]); oFair.textContent = on.length < 2 ? "Butuh minimal 2 pemain" : fair ? "Adil ⚖️" : "Tidak adil ⚠️"; const n = wins.merah + wins.biru + wins.kuning; oN.textContent = String(n); C.redraw(); };
  const color = () => ["merah", "biru", "kuning"][sectorAt(parts(), ang)];
  const spin = () => { if (spinning || P.merah + P.biru + P.kuning === 0) return; cancelAnimationFrame(raf); spinning = true; const a0 = ang, total = 4 * 2 * Math.PI + rand() * 2 * Math.PI, t0 = performance.now(), dur = 1800;
    const step = (ts) => { if (!C.cv.isConnected) return; const k = Math.min(1, (ts - t0) / dur); ang = a0 + total * ease.out(k); C.redraw(); if (k < 1) raf = requestAnimationFrame(step); else { spinning = false; last = color(); wins[last]++; upd(); } };
    raf = requestAnimationFrame(step); };
  const spin100 = () => { if (spinning || P.merah + P.biru + P.kuning === 0) return; for (let i = 0; i < 100; i++) { ang = rand() * 2 * Math.PI; wins[color()]++; } last = null; upd(); };
  const sl = (c, lab) => slider(lab, 0, 6, 1, P[c], (v) => { P[c] = v; wins = { merah: 0, biru: 0, kuning: 0 }; last = null; upd(); });
  upd();
  return h("div", { class: "widget" }, C.cv, h("div", { class: "ctrls" },
    h("p", { class: "muted", style: { margin: 0 } }, "Atur besar bagian tiap warna (berapa potong kue untuk setiap pemain):"),
    sl("merah", "🔴 Rina"), sl("biru", "🔵 Dodi"), sl("kuning", "🟡 Sari"),
    h("div", { class: "row" }, h("button", { class: "btn", onclick: spin }, "🌀 Putar!"), h("button", { class: "btn white small", onclick: spin100 }, "Putar 100×")),
    readout([["Permainan ini…", oFair], ["Banyak putaran", oN]]),
    h("p", { class: "muted", style: { margin: 0 } }, "🎯 Tantangan: buat permainan adil untuk 3 pemain. Lalu buat yang terlihat seru tetapi tidak adil!")));
}

function wLatihanP(onWin) {
  let q, solved = 0;
  const qEl = h("div", { class: "formula" }), inp = h("input", { class: "numin", inputmode: "numeric", "aria-label": "Pembilang jawabanmu", style: { width: "4em" } }), den = h("b", { style: { fontSize: "1.4rem" } }), fb = h("div", { class: "feedback" }), sc = h("b", {}, "0");
  const make = () => {
    const t = rnd(0, 3);
    if (t === 0) { const n = rnd(1, 6); q = { html: `🎲 Peluang dadu keluar angka ${n}?`, b: 6, a: 1, why: `Hanya 1 sisi yang angkanya ${n}, dari 6 sisi. Peluangnya 1/6.` }; }
    else if (t === 1) { const k = rnd(2, 5); const a = 6 - k; q = { html: `🎲 Peluang dadu keluar angka lebih dari ${k}?`, b: 6, a, why: `Angka lebih dari ${k}: ${[1, 2, 3, 4, 5, 6].filter((x) => x > k).join(", ")}. Ada ${a} dari 6.` }; }
    else if (t === 2) { const r = rnd(1, 6), b = rnd(1, 6); q = { html: `🔴 ${r} merah dan 🔵 ${b} biru. Peluang mengambil merah?`, b: r + b, a: r, why: `Ada ${r} merah dari ${r + b} kelereng. Peluangnya ${r}/${r + b}.` }; }
    else { const parts = rnd(4, 8), r = rnd(1, parts - 1); q = { html: `🌀 Putaran dibagi ${parts} bagian sama besar, ${r} bagian merah. Peluang jarum di merah?`, b: parts, a: r, why: `${r} bagian merah dari ${parts} bagian. Peluangnya ${r}/${parts}.` }; }
    qEl.innerHTML = q.html; den.textContent = "/ " + q.b; inp.value = ""; inp.className = "numin"; fb.className = "feedback"; inp.focus({ preventScroll: true });
  };
  const check = () => {
    const v = parseInt(String(inp.value), 10); if (!isFinite(v)) { inp.focus(); return; }
    const ok = v === q.a; inp.className = "numin " + (ok ? "ok" : "bad"); fb.className = "feedback show " + (ok ? "good" : "bad");
    fb.textContent = ok ? "🎉 Benar! " + q.why : "Belum tepat. Hitung dulu ada berapa hasil yang kita inginkan. Petunjuk: " + q.why.split(".")[0] + ".";
    if (ok) { solved++; sc.textContent = solved; if (solved === 3) { confetti(); onWin && onWin(); } setTimeout(make, 1700); }
  };
  inp.addEventListener("keydown", (e) => { if (e.key === "Enter") check(); });
  make();
  return h("div", { class: "widget" }, qEl, h("div", { class: "row", style: { justifyContent: "center", marginTop: "12px" } }, h("span", { style: { fontWeight: 800 } }, "Peluang ="), inp, den, h("button", { class: "btn", onclick: check }, "Periksa"), h("button", { class: "btn white small", onclick: make }, "Soal lain")), fb,
    h("p", { class: "center muted", style: { marginTop: "10px" } }, "Benar: ", sc, " (jawab 3 soal untuk dapat bintang ⭐)"));
}

// ---------- PELAJARAN ----------
export const peluang = {
  key: "peluang", name: "Pulau Peluang", emoji: "🎲", icon: "🍀", hex: PK, tahap: 3,
  blurb: "Seberapa besar kemungkinan dadu keluar angka 6? Bermain koin, dadu, kelereng, dan putaran.",
  intro: "Peluang adalah angka yang mengukur seberapa besar kemungkinan sesuatu terjadi, dari 0 (mustahil) sampai 1 (pasti). Pulau ini bisa dimulai kapan saja. Siapkan koin dan dadu!",
  lessons: [
    { id: "p1", title: "Pasti, Mungkin, Mustahil", sub: "Berkenalan dengan garis peluang", blocks: [
      { t: "say", html: "Selamat datang di <b>Pulau Peluang</b> 🎲! Di pulau ini kita belajar menebak apa yang <b>mungkin</b> terjadi. Tonton dulu videonya ya." },
      { t: "video", title: "Apa itu Peluang?", scenes: V_PL_INTRO },
      { t: "text", html: "<p>Setiap kejadian bisa kita kelompokkan:</p><ul><li><b>Mustahil</b>: tidak mungkin terjadi. Peluangnya <b>0</b>.</li><li><b>Mungkin</b>: bisa terjadi, bisa juga tidak. Peluangnya di antara 0 dan 1.</li><li><b>Pasti</b>: selalu terjadi. Peluangnya <b>1</b>.</li></ul><p>Semua kejadian bisa ditaruh di <span class='hl'>garis peluang</span> dari 0 sampai 1.</p>" },
      { t: "widget", title: "Coba sendiri: Taruh di garis peluang", make: wTebak },
      { t: "tip", html: "💡 Peluang <b>tidak pernah</b> kurang dari 0 dan <b>tidak pernah</b> lebih dari 1. Kalau ada yang bilang \"peluangnya 200%\", itu cuma bercanda!" },
      { t: "check", q: "Besok adalah hari setelah hari ini. Kejadian ini…", opts: ["Mustahil", "Mungkin", "Pasti"], a: 2, why: "Besok pasti datang setelah hari ini. Peluangnya 1." },
    ] },
    { id: "p2", title: "Peluang Itu Pecahan", sub: "Hasil yang diinginkan ÷ semua hasil", blocks: [
      { t: "say", html: "Sekarang kita belajar menghitung peluang dengan <b>angka</b>. Kamu sudah pandai pecahan, kan? Itu modal utamanya!" },
      { t: "video", title: "Menghitung Peluang", scenes: V_PECAHAN },
      { t: "formula", html: "peluang = hasil yang diinginkan ÷ semua hasil yang mungkin" },
      { t: "text", html: "<ul><li>Koin keluar gambar: 1 dari 2 → <b>½</b></li><li>Dadu keluar angka 6: 1 dari 6 → <b>⅙</b></li><li>Dadu keluar angka genap (2, 4, 6): 3 dari 6 → <b>³⁄₆ = ½</b></li></ul><p>Pecahan ini bisa juga ditulis sebagai <b>persen</b>: ½ = 50%.</p>" },
      { t: "widget", title: "Coba sendiri: Dadu ajaib", make: wDadu },
      { t: "check", q: "Sebuah dadu dilempar. Berapa peluang keluar angka 1 atau 2?", opts: ["1/6", "2/6", "3/6", "2/2"], a: 1, why: "Ada 2 hasil yang kita inginkan (1 dan 2) dari 6 hasil. Peluangnya 2/6 (sama dengan ⅓)." },
    ] },
    { id: "p3", title: "Coba Berkali-kali", sub: "Makin banyak percobaan, makin dekat ke peluangnya", blocks: [
      { t: "say", html: "Peluang koin keluar gambar adalah ½. Tapi kalau kamu melempar 10 kali, apakah pasti 5 kali gambar? Ayo kita selidiki!" },
      { t: "video", title: "Satu Kali vs Seribu Kali", scenes: V_PERCOBAAN },
      { t: "text", html: "<p>Hasil <b>satu</b> lemparan tidak bisa ditebak. Dalam <b>sedikit</b> lemparan, hasilnya bisa jauh dari peluangnya.</p><p>Tetapi kalau kita melempar <b>sangat banyak</b> kali, persentase hasilnya akan <span class='hl'>makin dekat ke peluangnya</span>. Para ilmuwan menyebut ini <i>hukum bilangan besar</i>.</p>" },
      { t: "widget", title: "Coba sendiri: Mesin pelempar", make: wLempar },
      { t: "tip", html: "✋ <b>Coba di rumah:</b> lempar koin sungguhan 20 kali dan catat hasilnya. Lalu kumpulkan hasil teman-teman sekelas. Makin banyak lemparan, makin dekat ke 50%!" },
      { t: "check", q: "Koin dilempar 4 kali dan keluar gambar terus. Lemparan berikutnya, peluang keluar gambar adalah…", opts: ["Pasti gambar lagi", "Pasti angka", "Tetap ½", "Nol"], a: 2, why: "Koin tidak punya ingatan! Setiap lemparan peluang gambar tetap ½." },
    ] },
    { id: "p4", title: "Kantong Kelereng", sub: "Makin banyak, makin besar peluangnya", blocks: [
      { t: "say", html: "Bayangkan kantong berisi kelereng warna-warni. Kalau kamu mengambil satu tanpa melihat, warna apa yang paling mungkin terambil?" },
      { t: "video", title: "Kelereng dalam Kantong", scenes: V_KELERENG },
      { t: "text", html: "<p>Peluang mengambil satu warna = <b>banyak kelereng warna itu ÷ banyak semua kelereng</b>.</p><p>Contoh: 3 merah dan 1 biru → merah <b>¾ = 75%</b>, biru <b>¼ = 25%</b>. Jumlah semua peluang selalu <span class='hl'>1 atau 100%</span>.</p>" },
      { t: "widget", title: "Coba sendiri: Isi kantongmu", make: wKelereng },
      { t: "check", q: "Kantong berisi 2 kelereng merah dan 8 kelereng biru. Peluang mengambil merah adalah…", opts: ["2/8", "2/10", "8/10", "1/2"], a: 1, why: "Ada 2 merah dari 10 kelereng (2 + 8). Peluangnya 2/10 = 20%." },
    ] },
    { id: "p5", title: "Dua Sekaligus", sub: "Diagram pohon dan tabel dua dadu", blocks: [
      { t: "say", html: "Bagaimana kalau kita melempar <b>dua</b> koin atau <b>dua</b> dadu sekaligus? Kita perlu cara rapi untuk menghitung semua hasilnya!" },
      { t: "video", title: "Dua Koin, Dua Dadu", scenes: V_DUA },
      { t: "text", html: "<p><b>Dua koin</b> punya 4 hasil: AA, AG, GA, GG. Diagram pohon membantu kita supaya tidak ada yang terlewat.</p><p><b>Dua dadu</b> punya 6 × 6 = <b>36</b> pasangan. Jumlah <b>7</b> muncul di 6 pasangan, paling sering! Jumlah 2 dan 12 hanya di 1 pasangan.</p>" },
      { t: "widget", title: "Coba sendiri: Tabel dua dadu", make: wDuaDadu },
      { t: "tip", html: "🎲 Di permainan ular tangga dengan dua dadu, langkah 7 paling sering muncul. Pemain hebat memperhatikan petak yang berjarak 7 langkah!" },
      { t: "check", q: "Dua koin dilempar bersama. Berapa peluang keluar dua angka (AA)?", opts: ["1/2", "1/4", "2/4", "1/3"], a: 1, why: "Ada 4 hasil (AA, AG, GA, GG), dan hanya 1 yang AA. Peluangnya 1/4." },
    ] },
    { id: "p6", title: "Adil atau Curang?", sub: "Permainan adil = peluang menang sama", blocks: [
      { t: "say", html: "Pernah bermain putaran atau undian? Sekarang kamu bisa memeriksa sendiri apakah permainannya <b>adil</b>!" },
      { t: "video", title: "Permainan yang Adil", scenes: V_ADIL },
      { t: "text", html: "<p>Permainan disebut <b>adil</b> kalau <span class='hl'>setiap pemain punya peluang menang yang sama</span>.</p><ul><li>Putaran setengah merah, setengah biru → ½ dan ½ → adil ⚖️</li><li>Putaran ¾ merah, ¼ biru → tidak adil ⚠️</li></ul>" },
      { t: "widget", title: "Coba sendiri: Rancang putaranmu", make: wPutar },
      { t: "widget", title: "Latihan: Hitung peluangnya!", make: () => wLatihanP(() => { if (progress.mark("p6-latihan")) toast("⭐ Bintang latihan didapat!"); }) },
      { t: "check", q: "Rina menang kalau dadu keluar 1 atau 2. Dodi menang kalau keluar 3, 4, 5, atau 6. Apakah adil?", opts: ["Adil, keduanya bisa menang", "Tidak adil, Rina lebih mungkin menang", "Tidak adil, Dodi lebih mungkin menang"], a: 2, why: "Peluang Rina 2/6, peluang Dodi 4/6. Dodi lebih mungkin menang, jadi tidak adil." },
    ] },
    { id: "p7", title: "Peluang di Kehidupan", sub: "Siapa saja yang memakai peluang?", blocks: [
      { t: "say", html: "Hebat! Sekarang lihat, peluang dipakai di banyak tempat di sekitar kita." },
      { t: "video", title: "Peluang di Sekitar Kita", scenes: V_KEHIDUPAN_P },
      { t: "apps", items: [
        ["☔", "Prakiraan cuaca", "\"Peluang hujan 70%\" artinya dari 10 hari seperti ini, kira-kira 7 hari hujan."],
        ["⚽", "Olahraga", "Wasit melempar koin karena peluang kedua tim sama: adil."],
        ["🎲", "Permainan papan", "Dadu membuat setiap pemain punya peluang yang sama."],
        ["📱", "Ponsel pintar", "Keyboard menebak kata berikutnya yang paling mungkin kamu ketik."],
        ["🏥", "Kesehatan", "Dokter menilai seberapa besar peluang obat menyembuhkan."],
        ["🚗", "Keselamatan", "Insinyur memperkecil peluang kecelakaan di jalan dan mobil."],
        ["🧪", "Penelitian", "Ilmuwan mencoba berkali-kali supaya hasilnya bisa dipercaya."],
        ["🎰", "Hati-hati!", "Undian dan judi dibuat supaya peluang bandar lebih besar. Pemain hampir selalu rugi."],
      ] },
      { t: "tip", html: "🌟 <b>Ringkasan Pulau Peluang:</b> peluang = <b>hasil yang diinginkan ÷ semua hasil</b>, nilainya dari <b>0 (mustahil)</b> sampai <b>1 (pasti)</b>. Satu percobaan tidak bisa ditebak, tetapi banyak percobaan <b>mendekati peluangnya</b>. Permainan adil = peluang menang sama." },
      { t: "check", q: "Prakiraan cuaca: \"peluang hujan 90%\". Sebaiknya kamu…", opts: ["Membawa payung", "Pasti tidak hujan, tinggalkan payung", "Pasti hujan seharian penuh", "Peluang tidak ada artinya"], a: 0, why: "90% sangat mungkin hujan (tapi belum pasti). Bawa payung adalah pilihan yang cerdas!" },
    ] },
  ],
  quiz: [
    { q: "Dadu biasa dilempar. Kejadian \"keluar angka 8\" adalah…", opts: ["Pasti", "Mungkin", "Mustahil"], a: 2, why: "Dadu hanya punya angka 1 sampai 6, jadi angka 8 mustahil. Peluangnya 0." },
    { q: "Peluang koin keluar gambar adalah…", opts: ["1", "½", "2", "0"], a: 1, why: "Ada 1 sisi gambar dari 2 sisi, jadi ½." },
    { q: "Peluang dadu keluar angka genap adalah…", opts: ["1/6", "2/6", "3/6", "6/6"], a: 2, why: "Angka genap: 2, 4, 6. Ada 3 dari 6, jadi 3/6 = ½." },
    { q: "Kantong berisi 5 merah dan 5 biru. Peluang mengambil biru adalah…", opts: ["5%", "50%", "10%", "100%"], a: 1, why: "5 dari 10 = ½ = 50%." },
    { q: "Nilai peluang selalu berada di antara…", opts: ["0 dan 1", "1 dan 10", "0 dan 100 kali", "−1 dan 1"], a: 0, why: "0 artinya mustahil, 1 artinya pasti. Peluang tidak pernah kurang dari 0 atau lebih dari 1." },
    { q: "Koin dilempar 1000 kali. Kira-kira berapa kali keluar gambar?", opts: ["Tepat 1000", "Sekitar 500", "Sekitar 100", "Tidak pernah"], a: 1, why: "Peluangnya ½, jadi kira-kira separuhnya: sekitar 500 kali." },
    { q: "Dua dadu dilempar dan dijumlahkan. Jumlah yang paling sering muncul adalah…", opts: ["2", "6", "7", "12"], a: 2, why: "Jumlah 7 muncul di 6 dari 36 pasangan, paling banyak." },
    { q: "Putaran dibagi 4 bagian sama besar: 3 merah, 1 biru. Merah menang untuk Ani, biru untuk Beni. Permainannya…", opts: ["Adil", "Tidak adil, Ani lebih mungkin menang", "Tidak adil, Beni lebih mungkin menang"], a: 1, why: "Peluang Ani ¾, peluang Beni ¼. Ani lebih mungkin menang." },
  ],
};
