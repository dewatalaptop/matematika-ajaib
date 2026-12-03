// Pulau Turunan (Tahap 2): seberapa cepat sesuatu berubah. 7 pelajaran berurutan + kuis.
// Alurnya: perubahan → kemiringan → jarak jadi kecepatan → kaca pembesar & garis singgung → puncak → jurus cepat → kehidupan.
import { h, makeCanvas, clamp, lerp, fmt, rnd, toast, confetti, progress } from "./core.js";
import { kit, ease, seg, COL } from "./player.js";
import { toPx, axes, slider, readout } from "./integral.js";

const OR = "#f4840b", ORD = "#b45f06", ORL = "#fff1dc";

// ---------- bentuk yang dipakai berulang ----------
function plant(D, x, baseY, hPx, pot = "#d9763a") {   // pot + batang setinggi hPx (piksel) di atas bibir pot
  const top = baseY - 50;
  if (hPx > 2) {
    D.line([[x, top], [x + Math.sin(hPx / 60) * 4, top - hPx]], "#3b8c3a", 8);
    for (let y = 30, k = 0; y < hPx - 10; y += 34, k++) { const s = k % 2 ? 1 : -1; D.g.save(); D.g.translate(x, top - y); D.g.rotate(s * .6); D.g.beginPath(); D.g.ellipse(s * 16, 0, 17, 8, 0, 0, Math.PI * 2); D.g.fillStyle = "#5fbf4a"; D.g.fill(); D.g.restore(); }
    D.circ(x - 9, top - hPx, 9, "#7ad35f"); D.circ(x + 9, top - hPx - 3, 9, "#7ad35f");
  }
  D.poly([[x - 42, top], [x + 42, top], [x + 32, baseY], [x - 32, baseY]], pot, COL.ink, 3);
  D.rr(x - 48, top - 12, 96, 14, 5, pot, COL.ink, 3);
}
function ruler(D, x, baseY, cmMax, pxPerCm, step = 5) {
  const top = baseY - 50; D.line([[x, top], [x, top - cmMax * pxPerCm]], COL.soft, 3);
  for (let c = 0; c <= cmMax; c += step) { const y = top - c * pxPerCm; D.line([[x - 8, y], [x, y]], COL.soft, 3); D.text(c + " cm", x + 8, y, { size: 16, align: "left", color: COL.soft }); }
}
function clipBox(D, B, fn) { D.g.save(); D.g.beginPath(); D.g.rect(B.x - 2, B.y - 8, B.w + 14, B.h + 10); D.g.clip(); fn(); D.g.restore(); }
function curve(D, B, f, x1, x2, color = COL.blue, lw = 6) { if (!(x2 > x1)) return; const pts = []; for (let k = 0; k <= 160; k++) { const x = x1 + (x2 - x1) * k / 160; pts.push(toPx(x, f(x), B)); } clipBox(D, B, () => D.line(pts, color, lw)); }
function tangent(D, B, f, x0, m, color = OR, lw = 5, half = 99) {
  const y0 = f(x0); clipBox(D, B, () => D.line([toPx(x0 - half, y0 - m * half, B), toPx(x0 + half, y0 + m * half, B)], color, lw));
  const [px, py] = toPx(x0, y0, B); D.circ(px, py, 9, "#fff", color, 4);
}
function stepTri(D, B, x1, y1, x2, y2, labels = true, sz = 22) {   // segitiga maju (biru) lalu naik (merah)
  const a = toPx(x1, y1, B), b = toPx(x2, y1, B), c = toPx(x2, y2, B);
  D.line([a, b], COL.blue, 5); D.line([b, c], COL.coral, 5);
  if (labels) { D.text(`maju ${fmt(x2 - x1, 1)}`, (a[0] + b[0]) / 2, a[1] + 22, { size: sz, color: COL.blue, stroke: 5 }); if (y2 !== y1) D.text(`naik ${fmt(y2 - y1, 1)}`, b[0] + 12, (b[1] + c[1]) / 2, { size: sz, color: COL.coral, align: "left", stroke: 5 }); }
}
function gauge(D, cx, cy, r, v, vmax, unit = "km/jam") {
  D.g.save(); D.g.lineCap = "round";
  D.g.beginPath(); D.g.arc(cx, cy, r, Math.PI, 2 * Math.PI); D.g.lineWidth = 26; D.g.strokeStyle = "#e9e3d6"; D.g.stroke();
  D.g.beginPath(); D.g.arc(cx, cy, r, Math.PI, Math.PI + Math.PI * clamp(v / vmax, 0, 1)); D.g.strokeStyle = OR; D.g.stroke(); D.g.restore();
  for (let k = 0; k <= 4; k++) { const a = Math.PI + Math.PI * k / 4; D.text(String(Math.round(vmax * k / 4)), cx + Math.cos(a) * (r - 46), cy + Math.sin(a) * (r - 46), { size: 20, color: COL.soft }); }
  const a = Math.PI + Math.PI * clamp(v / vmax, 0, 1); D.line([[cx, cy], [cx + Math.cos(a) * (r - 20), cy + Math.sin(a) * (r - 20)]], COL.coral, 7); D.circ(cx, cy, 13, COL.ink);
  D.text(Math.round(v) + " " + unit, cx, cy + 46, { size: 34 });
}
function zoomBox(D, X, Y, S, f, x0, hw, m, showTan = true) {   // jendela kaca pembesar, skala x = skala y
  const y0 = f(x0), P = (x, y) => [X + (x - (x0 - hw)) / (2 * hw) * S, Y + S - (y - (y0 - hw)) / (2 * hw) * S];
  D.g.save(); D.rr(X, Y, S, S, 18, "#fff"); D.g.beginPath(); D.g.roundRect ? D.g.roundRect(X, Y, S, S, 18) : D.g.rect(X, Y, S, S); D.g.clip();
  D.grid(X, Y, 6, 6, S / 6, "rgba(38,41,61,.12)", 2);
  if (showTan) D.line([P(x0 - 2 * hw, y0 - m * 2 * hw), P(x0 + 2 * hw, y0 + m * 2 * hw)], OR, 4, [10, 8]);
  const pts = []; for (let k = 0; k <= 80; k++) { const x = x0 - hw * 1.2 + k / 80 * hw * 2.4; pts.push(P(x, f(x))); } D.line(pts, COL.blue, 7);
  const [cx, cy] = P(x0, y0); D.circ(cx, cy, 9, "#fff", OR, 4);
  D.g.restore(); D.rr(X, Y, S, S, 18, null, COL.ink, 5);
}

// ---------- VIDEO ----------
const V_TR_INTRO = [
  { say: "Halo, aku Kak Owi lagi! Di Pulau Integral kita belajar menjumlahkan. Sekarang kita belajar pasangannya, namanya turunan!", draw(D, p, t) {
    D.bg("#fdf6e8"); D.owl(230, 470, 1.5 * ease.back(seg(p, 0, .3)), false, t);
    D.alpha(seg(p, .2, .45), () => { D.text("TURUNAN", 640, 210, { size: 104, color: OR, stroke: 10 }); D.text("📈", 640, 340, { size: 110 }); });
  } },
  { say: "Ini tanaman kacang milik Sinta. Setiap hari, tingginya bertambah dua sentimeter.", draw(D, p) {
    D.bg("#eaf7ff"); D.rr(0, 470, 960, 70, 0, "#c8e6a0"); const days = 5 * seg(p, .1, .9), d = Math.floor(days + 1e-6);
    ruler(D, 560, 470, 10, 24, 2); plant(D, 420, 470, 2 * days * 24);
    D.text(`Hari ke-${d}`, 760, 160, { size: 46, color: COL.ink }); D.text(`${2 * d} cm`, 760, 230, { size: 64, color: "#3b8c3a" });
    D.alpha(seg(p, .4, .7), () => D.text("+2 cm setiap hari", 760, 300, { size: 34, color: OR }));
  } },
  { say: "Tanaman Budi bertambah lima sentimeter setiap hari. Setelah lima hari, mana yang lebih tinggi?", draw(D, p) {
    D.bg("#eaf7ff"); D.rr(0, 470, 960, 70, 0, "#c8e6a0"); const days = 5 * seg(p, .1, .85);
    ruler(D, 120, 470, 25, 11.5, 5); plant(D, 330, 470, 2 * days * 11.5, "#3a86ff"); plant(D, 640, 470, 5 * days * 11.5, OR);
    D.text("Sinta: +2 cm/hari", 330, 510, { size: 26, color: "#fff", stroke: 6, strokeColor: COL.blue }); D.text("Budi: +5 cm/hari", 640, 510, { size: 26, color: "#fff", stroke: 6, strokeColor: ORD });
    D.text(`Hari ke-${Math.floor(days + 1e-6)}`, 840, 60, { size: 36 });
  } },
  { say: "Tanaman Budi! Karena tingginya berubah lebih cepat. Seberapa cepat sesuatu berubah, itulah yang dipelajari turunan.", draw(D, p, t) {
    D.bg("#eaf7ff"); D.rr(0, 470, 960, 70, 0, "#c8e6a0"); ruler(D, 120, 470, 25, 11.5, 5); plant(D, 330, 470, 115, "#3a86ff"); plant(D, 640, 470, 287, OR);
    D.text("⚡", 760, 120 + Math.sin(t * 5) * 6, { size: 70 }); D.alpha(seg(p, .1, .3), () => D.text("lebih cepat berubah!", 640, 60, { size: 40, color: ORD, stroke: 8 }));
    D.alpha(seg(p, .5, .7), () => D.text("turunan = seberapa cepat berubah", 480, 512, { size: 36, color: "#fff", stroke: 7, strokeColor: ORD }));
  } },
  { say: "Perubahan ada di mana-mana. Mobil melaju sekian meter tiap detik, suhu naik sekian derajat tiap jam, tabungan bertambah sekian rupiah tiap minggu.", draw(D, p) {
    D.bg("#fdf6e8"); [["🚗", "meter tiap detik"], ["🌡️", "derajat tiap jam"], ["🐷", "rupiah tiap minggu"]].forEach(([e, s], i) => D.alpha(seg(p, i * .22, i * .22 + .2), () => { D.text(e, 180 + i * 300, 230, { size: 120 }); D.text(s, 180 + i * 300, 360, { size: 32, color: ORD }); }));
    D.text("\"tiap\" = tanda perubahan", 480, 470, { size: 40, alpha: seg(p, .7, .9) });
  } },
  { say: "Turunan menjawab satu pertanyaan penting: seberapa cepat sesuatu berubah? Ayo kita pelajari langkah demi langkah!", draw(D, p, t) {
    D.bg("#fdf6e8"); D.owl(190, 480, 1.3, true, t);
    D.alpha(seg(p, 0, .3), () => { D.text("Turunan", 590, 200, { size: 96, color: OR, stroke: 8 }); });
    D.alpha(seg(p, .3, .6), () => { D.text("= seberapa cepat", 590, 330, { size: 52 }); D.text("sesuatu berubah", 590, 400, { size: 52, color: ORD }); });
  } },
];

const GR = { x0: 170, y0: 60, s: 50, cols: 12, rows: 8 };
const gp = (x, y) => [GR.x0 + x * GR.s, GR.y0 + GR.rows * GR.s - y * GR.s];
function steps(D, n, dx, dy, upto) {   // tangga: maju dx, naik dy, sebanyak n anak tangga (upto = berapa yang sudah tampil)
  for (let k = 0; k < n && k < upto; k++) { const a = gp(k * dx, k * dy), b = gp((k + 1) * dx, k * dy), c = gp((k + 1) * dx, (k + 1) * dy); D.arrow(a[0], a[1], b[0], b[1], COL.blue, 5); if (dy) D.arrow(b[0], b[1], c[0], c[1], COL.coral, 5); }
}
const V_MIRING = [
  { say: "Lihat dua perosotan ini. Yang satu landai, yang satu curam.", draw(D, p) {
    D.bg("#eaf7ff"); D.rr(0, 460, 960, 80, 0, "#c8e6a0");
    D.alpha(ease.out(seg(p, 0, .4)), () => { D.line([[150, 460], [150, 300]], COL.soft, 8); D.line([[150, 300], [450, 460]], COL.blue, 14); D.text("landai", 300, 340, { size: 40, color: COL.blue }); });
    D.alpha(ease.out(seg(p, .3, .7)), () => { D.line([[620, 460], [620, 150]], COL.soft, 8); D.line([[620, 150], [760, 460]], OR, 14); D.text("curam", 790, 260, { size: 40, color: ORD }); });
  } },
  { say: "Di perosotan yang curam, kita meluncur lebih cepat. Tapi bagaimana cara mengukur curamnya?", draw(D, p, t) {
    D.bg("#eaf7ff"); D.rr(0, 460, 960, 80, 0, "#c8e6a0"); D.line([[150, 460], [150, 300]], COL.soft, 8); D.line([[150, 300], [450, 460]], COL.blue, 14); D.line([[620, 460], [620, 150]], COL.soft, 8); D.line([[620, 150], [760, 460]], OR, 14);
    const ua = ease.inOut(clamp((t % 4) / 3.6, 0, 1)), ub = ease.inOut(clamp((t % 4) / 1.6, 0, 1));
    D.circ(lerp(150, 450, ua), lerp(300, 460, ua) - 24, 18, COL.coral, COL.ink, 3); D.circ(lerp(620, 760, ub) + 14, lerp(150, 460, ub) - 18, 18, COL.coral, COL.ink, 3);
    D.alpha(seg(p, .5, .8), () => D.text("Curamnya berapa?", 480, 80, { size: 48, stroke: 8 }));
  } },
  { say: "Caranya: kita lihat, setiap maju satu kotak ke kanan, garisnya naik berapa kotak?", draw(D, p) {
    D.bg("#fffdf8"); D.grid(GR.x0, GR.y0, GR.cols, GR.rows, GR.s); D.line([gp(0, 0), gp(4, 8)], COL.ink, 4, [8, 8]);
    steps(D, 4, 1, 2, Math.floor(seg(p, .1, .9) * 5));
    D.alpha(seg(p, .25, .45), () => { D.text("maju 1", gp(.5, 0)[0], gp(0, 0)[1] + 26, { size: 26, color: COL.blue }); D.text("naik 2", gp(1, 1)[0] + 14, gp(1, 1)[1], { size: 26, color: COL.coral, align: "left" }); });
  } },
  { say: "Garis ini, setiap maju satu, naik dua. Kita bilang kemiringannya dua.", draw(D, p) {
    D.bg("#fffdf8"); D.grid(GR.x0, GR.y0, GR.cols, GR.rows, GR.s); D.line([gp(0, 0), gp(4, 8)], OR, 7); steps(D, 4, 1, 2, 9);
    D.alpha(seg(p, .2, .5), () => { D.rr(560, 120, 340, 170, 22, "#fff", OR, 4); D.text("naik ÷ maju", 730, 170, { size: 36 }); D.text("2 ÷ 1 = 2", 730, 240, { size: 52, color: ORD }); });
  } },
  { say: "Garis yang landai ini harus maju dua kotak baru naik satu. Kemiringannya satu dibagi dua, yaitu setengah.", draw(D, p) {
    D.bg("#fffdf8"); D.grid(GR.x0, GR.y0, GR.cols, GR.rows, GR.s); D.line([gp(0, 0), gp(12, 6)], COL.blue, 7); steps(D, 6, 2, 1, Math.floor(seg(p, 0, .6) * 7));
    D.alpha(seg(p, .5, .8), () => { D.rr(200, 70, 330, 150, 22, "#fff", COL.blue, 4); D.text("1 ÷ 2 = ½", 365, 145, { size: 52, color: COL.blue }); });
  } },
  { say: "Jalan yang datar tidak naik sama sekali. Naiknya nol, jadi kemiringannya juga nol.", draw(D, p) {
    D.bg("#fffdf8"); D.grid(GR.x0, GR.y0, GR.cols, GR.rows, GR.s); D.line([gp(0, 3), gp(12, 3)], COL.green, 7);
    D.text("🚶", lerp(gp(0, 3)[0], gp(12, 3)[0], seg(p, 0, 1)), gp(0, 3)[1] - 34, { size: 52 });
    D.alpha(seg(p, .4, .7), () => D.text("naik 0  →  kemiringan 0", 480, gp(0, 1)[1], { size: 44, color: COL.green, stroke: 8 }));
  } },
  { say: "Ingat rumusnya: kemiringan sama dengan naik dibagi maju. Makin besar angkanya, makin curam garisnya!", draw(D, p) {
    D.bg("#fdf6e8"); D.text("kemiringan", 480, 150, { size: 70, color: ORD });
    D.alpha(seg(p, .1, .35), () => { D.text("=", 480, 230, { size: 70 }); D.text("naik", 400, 320, { size: 64, color: COL.coral }); D.text("÷", 480, 320, { size: 64 }); D.text("maju", 570, 320, { size: 64, color: COL.blue }); });
    D.alpha(seg(p, .5, .8), () => D.text("angka besar = curam ⛰️   ·   0 = datar", 480, 450, { size: 36 }));
  } },
];

const sJ = (t) => (t < 4 ? 2 * t : t < 6 ? 8 : 8 + 4 * (t - 6));
const V_JARAK = (() => {
  const B = { x: 130, y: 200, w: 700, h: 250, xm: 10, ym: 25 };
  const scene = (D, T, full) => {
    D.bg("#fffdf8"); D.rr(0, 0, 960, 160, 0, "#cfeeff"); D.rr(0, 96, 960, 44, 0, "#9e9e9e"); D.line([[0, 118], [960, 118]], "#fff", 3, [24, 18]);
    D.bike(60 + sJ(T) / 24 * 820, 116, .55, T * 2);
    axes(D, B, "waktu (detik)", "jarak (meter)", 10, 5);
    const pts = []; for (let x = 0; x <= (full ? 10 : T) + 1e-9; x += .05) pts.push(toPx(x, sJ(x), B)); if (pts.length > 1) D.line(pts, COL.blue, 6);
  };
  return [
    { say: "Di Pulau Integral, kita mengubah kecepatan menjadi jarak. Sekarang kita balik: dari jarak, kita cari kecepatannya!", draw(D, p) {
      D.bg("#fdf6e8"); const row = (y, a, b, lab, c, k) => D.alpha(seg(p, k, k + .25), () => { D.rr(110, y - 45, 230, 90, 20, "#fff", COL.ink, 4); D.text(a, 225, y, { size: 38 }); D.rr(620, y - 45, 230, 90, 20, "#fff", COL.ink, 4); D.text(b, 735, y, { size: 38 }); D.arrow(360, y, 600, y, c, 7); D.text(lab, 480, y - 34, { size: 30, color: c }); });
      row(190, "kecepatan", "jarak", "integral ∫", COL.teal, 0); row(360, "jarak", "kecepatan", "turunan", OR, .35);
    } },
    { say: "Dika bersepeda. Kita catat jaraknya setiap detik, lalu kita gambar grafik jaraknya.", draw(D, p) { scene(D, 10 * seg(p, .05, .95), false); } },
    { say: "Empat detik pertama, jaraknya naik delapan meter. Kecepatannya delapan dibagi empat, yaitu dua meter tiap detik.", draw(D, p) {
      scene(D, 4, true); D.alpha(seg(p, .1, .3), () => stepTri(D, B, 0, 0, 4, 8)); D.alpha(seg(p, .4, .6), () => D.text("8 ÷ 4 = 2 meter tiap detik", 480, 40, { size: 40, color: ORD }));
    } },
    { say: "Lalu grafiknya datar. Jaraknya tidak bertambah. Artinya Dika berhenti, kecepatannya nol!", draw(D, p) {
      scene(D, 5, true); D.alpha(seg(p, .1, .3), () => { const a = toPx(4, 8, B), b = toPx(6, 8, B); D.line([a, b], COL.green, 10); }); D.alpha(seg(p, .4, .6), () => D.text("datar = berhenti ✋  kecepatan 0", 480, 40, { size: 40, color: COL.green }));
    } },
    { say: "Terakhir grafiknya curam. Dalam empat detik, jaraknya bertambah enam belas meter. Kecepatannya empat meter tiap detik, paling cepat!", draw(D, p) {
      scene(D, 10, true); D.alpha(seg(p, .1, .3), () => stepTri(D, B, 6, 8, 10, 24)); D.alpha(seg(p, .4, .6), () => D.text("16 ÷ 4 = 4 meter tiap detik 🚀", 480, 40, { size: 40, color: ORD }));
    } },
    { say: "Jadi, makin curam grafik jarak, makin cepat Dika bersepeda. Kecepatan adalah kemiringan grafik jarak. Inilah turunan!", draw(D, p) {
      D.bg("#fdf6e8"); D.text("kecepatan", 480, 160, { size: 64, color: ORD }); D.text("=", 480, 240, { size: 60 }); D.text("kemiringan grafik jarak", 480, 320, { size: 54, color: COL.blue });
      D.alpha(seg(p, .4, .7), () => D.text("curam = cepat  ·  datar = berhenti", 480, 440, { size: 38 }));
    } },
  ];
})();

const fQ = (x) => x * x / 4;
const V_ZOOM = (() => {
  const B = { x: 90, y: 60, w: 460, h: 380, xm: 6, ym: 9 };
  const base = (D) => { D.bg("#fffdf8"); axes(D, B, "", "", 6, 0); curve(D, B, fQ, 0, 6); };
  return [
    { say: "Kemiringan garis lurus mudah dicari. Tapi garis lengkung ini kemiringannya berubah-ubah. Di bawah landai, di atas curam!", draw(D, p) {
      base(D); D.alpha(seg(p, .2, .4), () => { tangent(D, B, fQ, 1, .5, COL.green, 5, .8); D.text("landai", toPx(1, 0, B)[0] + 10, toPx(0, 1.4, B)[1], { size: 30, color: COL.green }); });
      D.alpha(seg(p, .5, .7), () => { tangent(D, B, fQ, 5, 2.5, COL.coral, 5, .6); D.text("curam", toPx(4.1, 0, B)[0], toPx(0, 6.6, B)[1], { size: 30, color: COL.coral }); });
      D.alpha(seg(p, .7, .9), () => { D.text("Kemiringannya", 760, 200, { size: 38 }); D.text("berubah-ubah!", 760, 250, { size: 38, color: ORD }); });
    } },
    { say: "Kak Owi punya kaca pembesar ajaib. Ayo kita perbesar satu titik di garis lengkung ini.", draw(D, p, t) {
      base(D); const [px, py] = toPx(3, fQ(3), B), s = ease.back(seg(p, .1, .5));
      D.circ(px, py, 48 * s, "rgba(255,255,255,.35)", COL.ink, 6); D.line([[px + 34 * s, py + 34 * s], [px + 80 * s, py + 80 * s]], "#7c5a3a", 12); D.circ(px, py, 8, OR);
      D.owl(800, 470, 1.1, true, t); D.text("🔍", 760, 150, { size: 90 });
    } },
    { say: "Makin besar perbesarannya, garis lengkung itu terlihat makin lurus! Seperti bumi yang bulat, tapi terlihat datar dari tempat kita berdiri.", draw(D, p) {
      base(D); const z = 2 ** (6 * ease.inOut(seg(p, .05, .8))), hw = 1.5 / z, [px, py] = toPx(3, fQ(3), B);
      const rw = hw / 6 * B.w, rh = hw / 9 * B.h; D.rr(px - rw, py - rh, rw * 2, rh * 2, 4, "rgba(244,132,11,.18)", OR, 3);
      zoomBox(D, 600, 90, 320, fQ, 3, hw, 1.5, false); D.text(`diperbesar ${Math.round(z)}×`, 760, 450, { size: 36, color: ORD });
    } },
    { say: "Garis lurus yang menempel di titik itu disebut garis singgung. Kemiringan garis singgung adalah turunan di titik itu.", draw(D, p) {
      base(D); D.alpha(ease.out(seg(p, .05, .35)), () => tangent(D, B, fQ, 3, 1.5)); zoomBox(D, 600, 90, 320, fQ, 3, 1.5 / 64, 1.5, seg(p, .2, 1) > 0);
      D.alpha(seg(p, .3, .5), () => D.text("garis singgung", 760, 450, { size: 36, color: ORD })); D.alpha(seg(p, .5, .7), () => D.text("kemiringan = 1,5", 760, 500, { size: 32 }));
    } },
    { say: "Coba geser titiknya. Makin ke kanan, garis singgungnya makin curam, jadi turunannya makin besar.", draw(D, p) {
      base(D); const x0 = .5 + 5 * ease.inOut(seg(p, .05, .9)); tangent(D, B, fQ, x0, x0 / 2);
      D.rr(610, 150, 300, 200, 22, "#fff", OR, 4); D.text(`di x = ${fmt(x0, 1)}`, 760, 210, { size: 38 }); D.text(`kemiringan`, 760, 265, { size: 30, color: COL.soft }); D.text(fmt(x0 / 2, 2), 760, 315, { size: 50, color: ORD });
    } },
    { say: "Speedometer motor menunjukkan kecepatan saat ini juga. Angka itu adalah kemiringan garis singgung pada grafik jarak!", draw(D, p, t) {
      D.bg("#fdf6e8"); gauge(D, 480, 330, 200, 40 + 30 * Math.sin(t * 1.3) + 20 * seg(p, 0, 1), 120);
      D.text("🏍️ kecepatan saat ini = turunan", 480, 80, { size: 40, color: ORD, alpha: seg(p, .3, .6) });
    } },
  ];
})();

const hBall = (t) => 20 * t - 5 * t * t, vBall = (t) => 20 - 10 * t;
const V_PUNCAK = (() => {
  const B = { x: 390, y: 70, w: 490, h: 350, xm: 4, ym: 25 };
  const ballScene = (D, T, graphUpto) => {
    D.bg("#eaf7ff"); D.rr(0, 440, 960, 100, 0, "#c8e6a0"); D.text("🧒", 140, 405, { size: 80 });
    D.circ(200, 380 - hBall(T) * 14, 20, OR, COL.ink, 3);
    if (graphUpto != null) { axes(D, B, "waktu (detik)", "tinggi (meter)", 4, 5); const pts = []; for (let x = 0; x <= graphUpto + 1e-9; x += .02) pts.push(toPx(x, hBall(x), B)); if (pts.length > 1) D.line(pts, COL.blue, 6); }
  };
  const badge = (D, txt, c) => { D.rr(420, 470, 460, 56, 18, "#fff", c, 4); D.text(txt, 650, 499, { size: 32, color: c }); };
  return [
    { say: "Andi melempar bola lurus ke atas. Bola naik, makin lama makin pelan, berhenti sebentar, lalu jatuh lagi.", draw(D, p, t) { ballScene(D, (t * 1.1) % 4.4 > 4 ? 0 : (t * 1.1) % 4.4); } },
    { say: "Kita gambar grafik tinggi bola setiap saat. Bentuknya seperti bukit.", draw(D, p) { const T = 4 * seg(p, .05, .9); ballScene(D, T, T); } },
    { say: "Saat bola naik, garis singgungnya miring ke atas. Turunannya positif, artinya tingginya bertambah.", draw(D, p) {
      const T = .3 + 1.2 * ease.inOut(seg(p, .05, .9)); ballScene(D, T, 4); tangent(D, B, hBall, T, vBall(T), OR, 5, .7); badge(D, `↗ naik · turunan = ${fmt(vBall(T), 0)}`, ORD);
    } },
    { say: "Di puncak, bola berhenti sebentar. Garis singgungnya datar. Turunannya nol!", draw(D, p, t) {
      ballScene(D, 2, 4); tangent(D, B, hBall, 2, 0, COL.green, 6, .8); D.alpha(.6 + .4 * Math.sin(t * 6), () => badge(D, "→ puncak! turunan = 0", COL.green));
    } },
    { say: "Saat bola jatuh, garis singgungnya miring ke bawah. Turunannya negatif atau minus, artinya tingginya berkurang.", draw(D, p) {
      const T = 2.4 + 1.3 * ease.inOut(seg(p, .05, .9)); ballScene(D, T, 4); tangent(D, B, hBall, T, vBall(T), COL.coral, 5, .7); badge(D, `↘ turun · turunan = ${fmt(vBall(T), 0)}`, COL.coral);
    } },
    { say: "Cara ini dipakai untuk mencari yang paling besar. Misalnya, pagar dua puluh meter dibuat kebun yang paling luas. Kebun terluas ada di titik yang turunannya nol!", draw(D, p, t) {
      D.bg("#fdf6e8"); const w = 5 + 3.6 * Math.sin(t * .9) * (1 - seg(p, .75, .95)), L = 10 - w, s = 24, x = 190 - w * s / 2, y = 250 - L * s / 2;
      D.rr(x, y, w * s, L * s, 4, "#a6dd8a", "#8b5a2b", 6); D.text(`${fmt(w, 1)} m`, 190, y - 20, { size: 24 }); D.text(`luas ${fmt(w * L, 1)} m²`, 190, 480, { size: 30, color: COL.tealD });
      const G = { x: 420, y: 70, w: 460, h: 340, xm: 10, ym: 30 }; axes(D, G, "lebar (m)", "luas (m²)", 10, 6); curve(D, G, (u) => u * (10 - u), 0, 10, COL.green);
      tangent(D, G, (u) => u * (10 - u), w, 10 - 2 * w, OR, 5, 1); D.alpha(seg(p, .8, 1), () => D.text("5 × 5 = 25 m² terluas!", 650, 480, { size: 34, color: COL.green }));
    } },
    { say: "Ingat: di puncak dan di lembah, turunannya nol. Ilmuwan memakai rahasia ini untuk mencari yang terbaik!", draw(D, p) {
      D.bg("#fdf6e8"); const f = (x) => 270 - 120 * Math.sin(x / 130), pts = []; for (let x = 60; x <= 900; x += 5) pts.push([x, f(x)]); D.line(pts, COL.blue, 7);
      const px = 130 * Math.PI / 2, vx = 130 * 3 * Math.PI / 2; D.line([[px - 90, f(px)], [px + 90, f(px)]], COL.green, 6); D.line([[vx - 90, f(vx)], [vx + 90, f(vx)]], COL.green, 6);
      D.text("puncak", px, f(px) - 40, { size: 34, color: COL.green }); D.text("lembah", vx, f(vx) + 44, { size: 34, color: COL.green });
      D.alpha(seg(p, .4, .7), () => D.text("puncak & lembah → turunan = 0", 480, 490, { size: 40, color: ORD }));
    } },
  ];
})();

const V_RUMUS_T = (() => {
  const B = { x: 90, y: 60, w: 420, h: 380, xm: 4, ym: 16 };
  const right = (D, a, b, c) => { D.rr(580, 140, 340, 230, 22, "#fff", OR, 4); D.text(a, 750, 200, { size: 40 }); D.text(b, 750, 260, { size: 30, color: COL.soft }); D.text(c, 750, 320, { size: 46, color: ORD }); };
  return [
    { say: "Sekarang kita belajar jurus cepat menghitung turunan, tanpa kaca pembesar!", draw(D, p, t) { D.bg("#fdf6e8"); D.owl(250, 470, 1.4, false, t); D.text("Jurus Cepat", 640, 210, { size: 80, color: OR, stroke: 8 }); D.text("Turunan ⚡", 640, 320, { size: 70, color: ORD }); } },
    { say: "Garis datar, y sama dengan tiga. Garisnya tidak naik, jadi turunannya nol.", draw(D, p) { D.bg("#fffdf8"); axes(D, B, "x", "y", 4, 4); curve(D, B, () => 3, 0, 4 * ease.out(seg(p, 0, .5)), COL.blue); D.alpha(seg(p, .4, .7), () => right(D, "y = 3", "turunannya", "0")); } },
    { say: "Garis y sama dengan dua x. Setiap maju satu, naik dua. Turunannya dua.", draw(D, p) {
      D.bg("#fffdf8"); axes(D, B, "x", "y", 4, 4); curve(D, B, (x) => 2 * x, 0, 4, COL.blue); D.alpha(seg(p, .2, .4), () => stepTri(D, B, 2, 4, 3, 6, true, 20)); D.alpha(seg(p, .4, .7), () => right(D, "y = 2x", "turunannya", "2"));
    } },
    { say: "Garis lengkung y sama dengan x kuadrat. Kemiringan di x satu adalah dua. Di x dua adalah empat. Di x tiga adalah enam. Polanya: dua kali x!", draw(D, p) {
      D.bg("#fffdf8"); axes(D, B, "x", "y", 4, 4); curve(D, B, (x) => x * x, 0, 4, COL.blue);
      [1, 2, 3].forEach((x, i) => D.alpha(seg(p, .1 + i * .2, .25 + i * .2), () => { tangent(D, B, (u) => u * u, x, 2 * x, OR, 4, .55); D.text(`x=${x} → ${2 * x}`, 750, 170 + i * 70, { size: 40, color: ORD }); }));
      D.alpha(seg(p, .8, .95), () => D.text("pola: 2 × x", 750, 410, { size: 46, color: COL.green }));
    } },
    { say: "Jurus rahasianya: pangkat turun ke depan, lalu pangkatnya dikurangi satu. x kuadrat menjadi dua x. x pangkat tiga menjadi tiga x kuadrat.", draw(D, p) {
      D.bg("#fdf6e8"); const k = ease.inOut(seg(p, .1, .45));
      D.text("x", 520, 200, { size: 130 }); D.text("2", lerp(585, 440, k), lerp(140, 200, k), { size: lerp(64, 130, k), color: OR });
      D.alpha(seg(p, .3, .5), () => D.text("y = x²  →  y' = 2x", 480, 330, { size: 52, color: ORD }));
      D.alpha(seg(p, .6, .8), () => D.text("y = x³  →  y' = 3x²", 480, 410, { size: 52, color: COL.purple }));
      D.alpha(seg(p, .8, 1), () => D.text("pangkat turun ke depan, lalu dikurangi 1", 480, 490, { size: 32 }));
    } },
    { say: "Ingat jurus integral? x menjadi x kuadrat dibagi dua. Turunan membaliknya: x kuadrat dibagi dua kembali menjadi x. Turunan dan integral adalah pasangan yang saling membalik!", draw(D, p) {
      D.bg("#fdf6e8"); D.rr(110, 200, 220, 120, 24, "#fff", COL.ink, 4); D.text("x", 220, 260, { size: 70 }); D.rr(630, 200, 220, 120, 24, "#fff", COL.ink, 4); D.text("x² ÷ 2", 740, 260, { size: 56 });
      D.alpha(seg(p, .1, .35), () => { D.arrow(340, 220, 620, 220, COL.teal, 7); D.text("integral ∫", 480, 180, { size: 34, color: COL.tealD }); });
      D.alpha(seg(p, .4, .65), () => { D.arrow(620, 300, 340, 300, OR, 7); D.text("turunan", 480, 345, { size: 34, color: ORD }); });
      D.alpha(seg(p, .7, .9), () => D.text("pasangan yang saling membalik 🔄", 480, 460, { size: 40 }));
    } },
  ];
})();

const V_KEHIDUPAN_T = [
  ["🏍️", "Speedometer", "Speedometer menunjukkan seberapa cepat jarak berubah, saat ini juga."],
  ["🌦️", "Prakiraan cuaca", "Ahli cuaca melihat seberapa cepat suhu dan angin berubah untuk menebak badai."],
  ["🎢", "Roller coaster", "Insinyur mengatur kemiringan rel supaya seru tetapi tetap aman."],
  ["🏥", "Dokter", "Dokter melihat seberapa cepat demam turun atau berat bayi bertambah."],
  ["📦", "Pabrik", "Pabrik mencari ukuran kotak yang paling hemat bahan, di titik yang turunannya nol."],
  ["🚀", "Roket", "Ilmuwan menghitung seberapa cepat kecepatan roket bertambah."],
].map(([e, judul, kal], i) => ({ say: judul + ". " + kal, draw(D, p, t) {
  D.bg(i % 2 ? "#eaf7ff" : "#fdf6e8"); D.text(e, 480, 210 + Math.sin(t * 2) * 8, { size: 170 * ease.back(seg(p, 0, .25)) });
  D.alpha(seg(p, .15, .35), () => { D.text(judul, 480, 400, { size: 52, color: ORD }); D.text("📈", 860, 90, { size: 80, alpha: .35 }); });
} }));

// ---------- ALAT INTERAKTIF ----------
const segBtns = (items, cur, on, label) => { const el = h("div", { class: "seg", role: "group", "aria-label": label }); items.forEach(([l, v]) => el.append(h("button", { class: v === cur ? "on" : "", onclick: (e) => { [...el.children].forEach((b) => b.classList.remove("on")); e.currentTarget.classList.add("on"); on(v); } }, l))); return el; };
const setSlider = (wrap, v, txt) => { wrap.querySelector("input").value = v; wrap.querySelector("output").textContent = txt ?? v; };

function wTanaman() {
  let rA = 2, rB = 5, day = 3, raf = 0;
  const G = { x: 480, y: 62, w: 370, h: 300, xm: 7, ym: 35 };
  const C = makeCanvas(900, 440, (g) => {
    const D = kit(g); D.bg("#fffdf8"); D.rr(0, 400, 440, 40, 0, "#c8e6a0");
    ruler(D, 40, 400, 35, 8, 5); plant(D, 160, 400, rA * day * 8, "#3a86ff"); plant(D, 320, 400, rB * day * 8, OR);
    D.text(`A: ${fmt(rA * day, 1)} cm`, 160, 422, { size: 20, color: "#fff", stroke: 5, strokeColor: COL.blue }); D.text(`B: ${fmt(rB * day, 1)} cm`, 320, 422, { size: 20, color: "#fff", stroke: 5, strokeColor: ORD });
    axes(D, G, "hari", "tinggi (cm)", 7, 7);
    D.line([toPx(0, 0, G), toPx(day, rA * day, G)], COL.blue, 6); D.line([toPx(0, 0, G), toPx(day, rB * day, G)], OR, 6);
    D.text("A", toPx(day, rA * day, G)[0] + 14, toPx(day, rA * day, G)[1], { size: 22, color: COL.blue, align: "left" }); D.text("B", toPx(day, rB * day, G)[0] + 14, toPx(day, rB * day, G)[1], { size: 22, color: ORD, align: "left" });
  });
  const oA = h("b"), oB = h("b"), win = h("b");
  const upd = () => { oA.textContent = fmt(rA * day, 1) + " cm"; oB.textContent = fmt(rB * day, 1) + " cm"; win.textContent = rA === rB ? "Sama cepat" : rA > rB ? "Tanaman A 🔵" : "Tanaman B 🟠"; C.redraw(); };
  const dayS = slider("Hari ke-", 0, 7, 1, 3, (v) => { cancelAnimationFrame(raf); day = v; upd(); });
  const grow = () => { cancelAnimationFrame(raf); day = 0; let last = performance.now();
    const step = (ts) => { if (!C.cv.isConnected) return; day = Math.min(7, day + (ts - last) / 1000 * 1.6); last = ts; setSlider(dayS, Math.floor(day)); upd(); if (day < 7) raf = requestAnimationFrame(step); else toast(`Hari ke-7: A ${rA * 7} cm, B ${rB * 7} cm 🌱`); };
    raf = requestAnimationFrame(step); };
  upd();
  return h("div", { class: "widget" }, C.cv, h("div", { class: "ctrls" },
    slider("🔵 A tumbuh (cm/hari)", 1, 5, 1, rA, (v) => { rA = v; upd(); }), slider("🟠 B tumbuh (cm/hari)", 1, 5, 1, rB, (v) => { rB = v; upd(); }), dayS,
    h("div", { class: "row" }, h("button", { class: "btn", onclick: grow }, "🌱 Tumbuhkan 7 hari")),
    readout([["Tinggi A", oA], ["Tinggi B", oB], ["Yang lebih cepat berubah", win]]),
    h("p", { class: "muted", style: { margin: 0 } }, "👀 Perhatikan grafiknya: tanaman yang tumbuh lebih cepat punya garis yang lebih curam!")));
}

function wMiring() {
  let maju = 2, naik = 4; const A = [1, 1], s = 50, x0 = 60, y0 = 25, cols = 12, rows = 7;
  const P = (x, y) => [x0 + x * s, y0 + rows * s - y * s];
  const C = makeCanvas(720, 420, (g) => {
    const D = kit(g); D.bg("#fffdf8"); D.grid(x0, y0, cols, rows, s);
    const m = naik / maju, ext = (x) => P(x, A[1] + m * (x - A[0])); D.g.save(); D.g.beginPath(); D.g.rect(x0, y0, cols * s, rows * s); D.g.clip(); D.line([ext(0), ext(cols)], "rgba(244,132,11,.35)", 4, [10, 8]); D.g.restore();
    const a = P(...A), b = P(A[0] + maju, A[1]), c = P(A[0] + maju, A[1] + naik);
    D.line([a, c], OR, 8); D.line([a, b], COL.blue, 5, [2, 0]); D.line([b, c], COL.coral, 5);
    D.text(`maju ${maju}`, (a[0] + b[0]) / 2, a[1] + 24, { size: 22, color: COL.blue, stroke: 5 }); if (naik) D.text(`naik ${naik}`, b[0] + 10, (b[1] + c[1]) / 2, { size: 22, color: COL.coral, align: "left", stroke: 5 });
    D.circ(a[0], a[1], 10, COL.ink); D.circ(c[0], c[1], 14, "#fff", OR, 5);
  });
  const frac = h("b"), feel = h("b");
  const upd = () => { const m = naik / maju; frac.textContent = `${naik} ÷ ${maju} = ${fmt(m, 2)}`; feel.textContent = m === 0 ? "Datar 🚶" : m < 1 ? "Landai 🛝" : m === 1 ? "Pas sedang 📐" : m < 3 ? "Curam ⛰️" : "Sangat curam 🧗"; C.redraw(); };
  const sM = slider("Maju (ke kanan)", 1, 10, 1, maju, (v) => { maju = v; upd(); }), sN = slider("Naik (ke atas)", 0, 6, 1, naik, (v) => { naik = v; upd(); });
  const fromPtr = (e) => { const q = C.pos(e); maju = clamp(Math.round((q.x - x0) / s) - A[0], 1, 10); naik = clamp(Math.round((y0 + rows * s - q.y) / s) - A[1], 0, 6); setSlider(sM, maju); setSlider(sN, naik); upd(); };
  C.cv.addEventListener("pointerdown", (e) => { C.cv.setPointerCapture(e.pointerId); fromPtr(e); });
  C.cv.addEventListener("pointermove", (e) => { if (e.buttons) fromPtr(e); });
  upd();
  return h("div", { class: "widget" }, C.cv, h("div", { class: "ctrls" },
    h("p", { class: "muted", style: { margin: 0 } }, "✋ Seret titik oranye di gambar, atau pakai penggeser di bawah."), sM, sN,
    readout([["Kemiringan = naik ÷ maju", frac], ["Rasanya", feel]]),
    h("p", { class: "muted", style: { margin: 0 } }, "Coba buat kemiringan 1. Lalu coba kemiringan ½ (naik 1, maju 2) dan 3 (naik 3, maju 1).")));
}

function wJarak() {
  const pts = [0, 8, 8, 24]; let T = 0, raf = 0;
  const B = { x: 80, y: 230, w: 760, h: 228, xm: 12, ym: 32 };
  const s = (t) => { const k = clamp(Math.floor(t / 4), 0, 2); return pts[k] + (pts[k + 1] - pts[k]) * clamp((t - k * 4) / 4, 0, 1); };
  const v = (k) => (pts[k + 1] - pts[k]) / 4;
  const C = makeCanvas(900, 520, (g) => {
    const D = kit(g); D.bg("#fffdf8"); D.rr(0, 0, 900, 150, 0, "#cfeeff"); D.rr(0, 96, 900, 40, 0, "#9e9e9e"); D.line([[0, 116], [900, 116]], "#fff", 3, [24, 18]);
    for (let m = 0; m <= 32; m += 4) { const x = 40 + m / 32 * 820; D.line([[x, 136], [x, 146]], COL.ink, 2); D.text(m + "m", x, 160, { size: 15, color: COL.soft }); }
    D.bike(40 + s(T) / 32 * 820, 114, .62, T * 2);
    axes(D, B, "waktu (detik)", "jarak (meter)", 6, 8);
    for (let k = 0; k < 3; k++) { const a = toPx(k * 4, pts[k], B), b = toPx(k * 4 + 4, pts[k], B), c = toPx(k * 4 + 4, pts[k + 1], B); D.line([a, b], "rgba(58,134,255,.5)", 3, [6, 6]); D.line([b, c], "rgba(255,107,107,.6)", 3, [6, 6]);
      const mx = (a[0] + c[0]) / 2, my = Math.min(a[1], c[1]) - 22; D.rr(mx - 50, my - 15, 100, 30, 12, v(k) ? ORL : "#e3f6ea", v(k) ? OR : COL.green, 2); D.text(v(k) ? `${fmt(v(k), 1)} m/dtk` : "berhenti", mx, my + 1, { size: 17, color: v(k) ? ORD : "#1d7a4a" }); }
    D.line(pts.map((d, k) => toPx(k * 4, d, B)), COL.blue, 6);
    if (T > 0) { const [x, y] = toPx(T, s(T), B); D.circ(x, y, 8, COL.coral); }
    for (let k = 1; k <= 3; k++) { const [x, y] = toPx(k * 4, pts[k], B); D.circ(x, y, 13, "#fff", COL.blue, 5); }
  });
  let drag = 0;
  const setFrom = (e) => { const q = C.pos(e); if (!drag) drag = clamp(Math.round((q.x - B.x) / B.w * 3), 1, 3);
    const val = clamp(Math.round((B.y + B.h - q.y) / B.h * 32 / 4) * 4, pts[drag - 1], 32); pts[drag] = val; for (let j = drag + 1; j <= 3; j++) pts[j] = Math.max(pts[j], val); T = 0; upd(); };
  C.cv.addEventListener("pointerdown", (e) => { const q = C.pos(e); if (q.y < B.y - 30) return; drag = 0; C.cv.setPointerCapture(e.pointerId); setFrom(e); });
  C.cv.addEventListener("pointermove", (e) => { if (drag && e.buttons) setFrom(e); });
  C.cv.addEventListener("pointerup", () => { drag = 0; });
  const cur = h("b"), spd = h("b"), list = h("div", { class: "muted", style: { fontWeight: 700, lineHeight: 1.7 } });
  const upd = () => { const k = clamp(Math.floor(T / 4), 0, 2); cur.textContent = fmt(s(T), 1) + " meter"; spd.textContent = T > 0 && T < 12 ? fmt(v(k), 1) + " m/detik" : "–";
    list.innerHTML = [0, 1, 2].map((k) => `Detik ${k * 4}–${k * 4 + 4}: naik <b>${pts[k + 1] - pts[k]} m</b> → ${pts[k + 1] - pts[k]} ÷ 4 = <b style="color:var(--c-d)">${fmt(v(k), 1)} m/detik</b>`).join("<br>"); C.redraw(); };
  const play = () => { cancelAnimationFrame(raf); T = 0; let last = performance.now();
    const step = (ts) => { if (!C.cv.isConnected) return; T = Math.min(12, T + (ts - last) / 1000 * 2); last = ts; upd(); if (T < 12) raf = requestAnimationFrame(step); else { const f = [0, 1, 2].reduce((a, k) => (v(k) > v(a) ? k : a), 0); toast(`Paling cepat di detik ${f * 4}–${f * 4 + 4}: garisnya paling curam! 🚲`); } };
    raf = requestAnimationFrame(step); };
  const preset = (arr) => () => { pts.splice(0, 4, ...arr); T = 0; upd(); };
  upd();
  return h("div", { class: "widget" }, C.cv, h("div", { class: "ctrls" },
    h("p", { class: "muted", style: { margin: 0 } }, "✋ Seret titik biru di grafik ke atas atau ke bawah untuk membuat cerita perjalananmu. Lalu tekan Jalan!"),
    h("div", { class: "row" }, h("button", { class: "btn", onclick: play }, "🚲 Jalan!"), h("button", { class: "btn white small", onclick: preset([0, 8, 8, 24]) }, "Berhenti di tengah"), h("button", { class: "btn white small", onclick: preset([0, 4, 12, 28]) }, "Makin cepat"), h("button", { class: "btn white small", onclick: preset([0, 8, 16, 24]) }, "Sama terus")),
    readout([["Jarak sekarang", cur], ["Kecepatan sekarang", spd]]), list));
}

function wZoom() {
  let x0 = 3, zi = 0, showT = false; const Z = [1, 2, 4, 8, 16, 32, 64];
  const B = { x: 60, y: 30, w: 440, h: 330, xm: 6, ym: 9 };
  const C = makeCanvas(900, 420, (g) => {
    const D = kit(g); D.bg("#fffdf8"); axes(D, B, "x", "y", 6, 0); curve(D, B, fQ, 0, 6);
    const hw = 1.5 / Z[zi], [px, py] = toPx(x0, fQ(x0), B), rw = hw / 6 * B.w, rh = hw / 9 * B.h;
    if (showT) tangent(D, B, fQ, x0, x0 / 2); D.rr(px - rw, py - rh, rw * 2, rh * 2, 4, "rgba(244,132,11,.15)", OR, 3); D.circ(px, py, 7, OR);
    zoomBox(D, 560, 40, 300, fQ, x0, hw, x0 / 2, showT); D.text(`🔍 diperbesar ${Z[zi]}×`, 710, 380, { size: 26, color: ORD });
  });
  const straight = h("b"), slope = h("b");
  const upd = () => { const hw = 1.5 / Z[zi]; straight.textContent = fmt(Math.max(0, 100 - hw / 4 * 100 * 1.6), 1) + "%"; slope.textContent = showT ? fmt(x0 / 2, 2) : "–"; C.redraw(); };
  const zS = slider("Kaca pembesar", 0, 6, 1, 0, (v) => { zi = v; zS.querySelector("output").textContent = Z[v] + "×"; upd(); }); zS.querySelector("output").textContent = "1×";
  const tBtn = h("button", { class: "btn soft small", onclick: () => { showT = !showT; tBtn.textContent = showT ? "🙈 Sembunyikan garis singgung" : "📏 Tampilkan garis singgung"; upd(); } }, "📏 Tampilkan garis singgung");
  upd();
  return h("div", { class: "widget" }, C.cv, h("div", { class: "ctrls" },
    slider("Titik di x =", .5, 5.5, .5, x0, (v) => { x0 = v; upd(); }), zS, h("div", { class: "row" }, tBtn),
    readout([["Seberapa lurus di kaca pembesar", straight], ["Kemiringan garis singgung (turunan)", slope]]),
    h("p", { class: "muted", style: { margin: 0 } }, "Perbesar sampai 64×: garis lengkungnya jadi hampir lurus, dan menempel dengan garis singgung oranye!")));
}

function wPuncak() {
  const M = {
    bola: { f: hBall, df: vBall, min: 0, max: 4, step: .1, v: .5, label: "Waktu (detik)", B: { x: 460, y: 30, w: 400, h: 320, xm: 4, ym: 25 }, tx: 4, ty: 5, xl: "waktu (detik)", yl: "tinggi (m)", what: "Tinggi bola", unit: " m" },
    kebun: { f: (w) => w * (10 - w), df: (w) => 10 - 2 * w, min: 1, max: 9, step: .5, v: 2, label: "Lebar kebun (m)", B: { x: 460, y: 30, w: 400, h: 320, xm: 10, ym: 30 }, tx: 10, ty: 6, xl: "lebar (m)", yl: "luas (m²)", what: "Luas kebun", unit: " m²" },
  };
  let mode = "bola", x = M.bola.v, found = false;
  const C = makeCanvas(900, 420, (g) => {
    const D = kit(g), m = M[mode], d = m.df(x); D.bg("#fffdf8");
    if (mode === "bola") { D.rr(0, 380, 420, 40, 0, "#c8e6a0"); D.text("🧒", 110, 345, { size: 64 }); for (let k = 0; k <= 20; k += 5) { const y = 340 - k * 13; D.line([[300, y], [312, y]], COL.soft, 2); D.text(k + " m", 318, y, { size: 15, align: "left", color: COL.soft }); } D.line([[306, 340], [306, 80]], COL.soft, 2); D.circ(200, 340 - hBall(x) * 13, 18, OR, COL.ink, 3); }
    else { const L = 10 - x, s = 26, X = 200 - x * s / 2, Y = 200 - L * s / 2; D.rr(X, Y, x * s, L * s, 4, "#a6dd8a", "#8b5a2b", 6); D.text("🌽", 200, 200, { size: 40 }); D.text(`lebar ${fmt(x, 1)} m`, 200, Y - 18, { size: 20 }); D.text(`panjang ${fmt(L, 1)} m`, X + x * s + 10, 200, { size: 18, align: "left" }); D.text("pagar total 20 m", 200, 400, { size: 20, color: "#8b5a2b" }); }
    axes(D, m.B, m.xl, m.yl, m.tx, m.ty); curve(D, m.B, m.f, 0, m.B.xm, COL.blue);
    const c = Math.abs(d) < 1e-9 ? COL.green : d > 0 ? OR : COL.coral; tangent(D, m.B, m.f, x, d, c, 5, m.B.xm / 6);
    D.text(Math.abs(d) < 1e-9 ? "→ PUNCAK!" : d > 0 ? "↗ naik" : "↘ turun", m.B.x + m.B.w - 6, m.B.y + 12, { size: 26, align: "right", color: c });
  });
  const val = h("b"), dv = h("b"), st = h("b"), slot = h("div"), whatL = h("span");
  const upd = () => { const m = M[mode], d = m.df(x); whatL.textContent = m.what; val.textContent = fmt(m.f(x), 2) + m.unit; dv.textContent = fmt(d, 1); st.textContent = Math.abs(d) < 1e-9 ? "Puncak! 🏔️" : d > 0 ? "Sedang naik ↗" : "Sedang turun ↘";
    if (Math.abs(d) < 1e-9 && !found) { found = true; toast("🏔️ Kamu menemukan puncaknya! Turunannya nol."); } C.redraw(); };
  const build = () => { const m = M[mode]; x = m.v; found = false; slot.replaceChildren(slider(m.label, m.min, m.max, m.step, x, (v) => { x = v; upd(); })); upd(); };
  build();
  return h("div", { class: "widget" }, C.cv, h("div", { class: "ctrls" },
    segBtns([["⚽ Bola dilempar", "bola"], ["🌽 Kebun berpagar", "kebun"]], mode, (v) => { mode = v; build(); }, "Pilih cerita"), slot,
    readout([[whatL, val], ["Turunan (kemiringan)", dv], ["Keadaan", st]]),
    h("p", { class: "muted", style: { margin: 0 } }, "🎯 Tantangan: geser sampai garis singgungnya hijau dan datar. Di situlah puncaknya!")));
}

function wRumusT() {
  const F = {
    datar: { f: () => 3, d: () => 0, ym: 6, ty: 6, html: (a) => `y = 3 → y' = <span class="hl">0</span>` },
    miring: { f: (x) => 2 * x, d: () => 2, ym: 8, ty: 4, html: (a) => `y = 2x → y' = <span class="hl">2</span>` },
    lengkung: { f: (x) => x * x, d: (x) => 2 * x, ym: 16, ty: 4, html: (a) => `y = x² → y' = 2 × x = 2 × ${fmt(a, 1)} = <span class="hl">${fmt(2 * a, 2)}</span>` },
    kubik: { f: (x) => x ** 3, d: (x) => 3 * x * x, ym: 30, ty: 6, html: (a) => `y = x³ → y' = 3 × x² = 3 × ${fmt(a * a, 2)} = <span class="hl">${fmt(3 * a * a, 2)}</span>` },
  };
  let mode = "lengkung", a = 1.5;
  const C = makeCanvas(720, 400, (g) => {
    const D = kit(g), m = F[mode], B = { x: 70, y: 30, w: 580, h: 310, xm: 4, ym: m.ym }; D.bg("#fffdf8");
    axes(D, B, "x", "y", 4, m.ty); curve(D, B, m.f, 0, 4); tangent(D, B, m.f, a, m.d(a), OR, 5, 1.2);
    D.line([toPx(a, 0, B), toPx(a, Math.min(m.ym, m.f(a)), B)], COL.ink, 2, [6, 6]);
  });
  const meas = h("b"), quick = h("b"), how = h("div", { class: "formula" });
  const upd = () => { const m = F[mode], e = 0.001, num = (m.f(a + e) - m.f(a - e)) / (2 * e); meas.textContent = fmt(num, 2); quick.textContent = fmt(m.d(a), 2); how.innerHTML = m.html(a); C.redraw(); };
  upd();
  return h("div", { class: "widget" }, C.cv, h("div", { class: "ctrls" },
    segBtns([["Datar (y = 3)", "datar"], ["Miring (y = 2x)", "miring"], ["Lengkung (y = x²)", "lengkung"], ["Lanjut (y = x³)", "kubik"]], mode, (v) => { mode = v; upd(); }, "Bentuk garis"),
    slider("Di titik x =", 0, 3, .5, a, (v) => { a = v; upd(); }), how,
    readout([["Diukur dengan kaca pembesar", meas], ["Hasil jurus cepat", quick]]),
    h("p", { class: "muted", style: { margin: 0 } }, "Kedua angka selalu sama! Jurus cepat memberi jawaban tanpa harus memperbesar.")));
}

function wLatihanT(onWin) {
  let q, solved = 0;
  const qEl = h("div", { class: "formula" }), inp = h("input", { class: "numin", inputmode: "decimal", "aria-label": "Jawabanmu", style: { width: "6em" } }), fb = h("div", { class: "feedback" }), sc = h("b", {}, "0");
  const make = () => {
    const t = rnd(0, 3), a = rnd(1, 4), k = rnd(1, 4), c = rnd(2, 9);
    q = t === 0 ? { html: `Garis maju ${a}, naik ${a * k}. Kemiringannya?`, ans: k, why: `naik ÷ maju = ${a * k} ÷ ${a} = ${k}` }
      : t === 1 ? { html: `y = ${c}x → y' = ?`, ans: c, why: `Garis lurus y = ${c}x: setiap maju 1, naik ${c}. Turunannya ${c}.` }
      : t === 2 ? { html: `y = x², kemiringan di x = ${a + 1}?`, ans: 2 * (a + 1), why: `y' = 2 × x = 2 × ${a + 1} = ${2 * (a + 1)}` }
      : { html: `Dalam ${a + 1} detik, jarak bertambah ${(a + 1) * k * 2} m. Kecepatannya (m/detik)?`, ans: k * 2, why: `${(a + 1) * k * 2} ÷ ${a + 1} = ${k * 2} meter tiap detik` };
    qEl.innerHTML = q.html; inp.value = ""; inp.className = "numin"; fb.className = "feedback"; inp.focus({ preventScroll: true });
  };
  const check = () => {
    const v = parseFloat(String(inp.value).replace(",", ".")); if (!isFinite(v)) { inp.focus(); return; }
    const ok = Math.abs(v - q.ans) < 0.01; inp.className = "numin " + (ok ? "ok" : "bad"); fb.className = "feedback show " + (ok ? "good" : "bad");
    fb.textContent = ok ? "🎉 Benar! " + q.why : "Belum tepat. Petunjuk: " + q.why;
    if (ok) { solved++; sc.textContent = solved; if (solved === 3) { confetti(); onWin && onWin(); } setTimeout(make, 1600); }
  };
  inp.addEventListener("keydown", (e) => { if (e.key === "Enter") check(); });
  make();
  return h("div", { class: "widget" }, qEl, h("div", { class: "row", style: { justifyContent: "center", marginTop: "12px" } }, inp, h("button", { class: "btn", onclick: check }, "Periksa"), h("button", { class: "btn white small", onclick: make }, "Soal lain")), fb,
    h("p", { class: "center muted", style: { marginTop: "10px" } }, "Benar: ", sc, " (jawab 3 soal untuk dapat bintang ⭐)"));
}

// ---------- PELAJARAN ----------
export const turunan = {
  key: "turunan", name: "Pulau Turunan", emoji: "🌋", icon: "📈", hex: OR, tahap: 2, after: "integral",
  blurb: "Seberapa cepat sesuatu berubah? Dari tanaman yang tumbuh, curamnya perosotan, sampai speedometer motor.",
  intro: "Turunan adalah cara mengukur seberapa cepat sesuatu berubah. Turunan adalah pasangan integral: kalau integral menjumlahkan, turunan mengukur perubahan. Kita mulai dari tanaman kacang!",
  lessons: [
    { id: "t1", title: "Seberapa Cepat Berubah?", sub: "Berkenalan dengan turunan lewat tanaman", blocks: [
      { t: "say", html: "Selamat datang di <b>Pulau Turunan</b> 🌋! Pulau ini adalah pasangan Pulau Integral. Tonton dulu videonya ya." },
      { t: "video", title: "Apa itu Turunan?", scenes: V_TR_INTRO },
      { t: "text", html: "<p>Segala sesuatu bisa <b>berubah</b>: tinggi tanaman, jarak sepeda, suhu udara, isi tabungan.</p><p><b>Turunan</b> mengukur <span class='hl'>seberapa cepat</span> perubahan itu terjadi. Kata kuncinya adalah <b>\"tiap\"</b>: 2 cm <i>tiap</i> hari, 3 meter <i>tiap</i> detik.</p>" },
      { t: "widget", title: "Coba sendiri: Lomba tanaman", make: wTanaman },
      { t: "tip", html: "💡 Tanaman yang bertambah <b>5 cm tiap hari</b> berubah lebih cepat daripada yang bertambah <b>2 cm tiap hari</b>. Di grafik, garisnya juga <b>lebih curam</b>. Ingat ini, karena di pelajaran berikutnya kita akan mengukur curamnya garis!" },
      { t: "check", q: "Tabungan Rina bertambah Rp3.000 tiap hari, tabungan Dodi bertambah Rp5.000 tiap hari. Tabungan siapa yang berubah lebih cepat?", opts: ["Rina", "Dodi", "Sama saja"], a: 1, why: "Rp5.000 tiap hari lebih besar daripada Rp3.000 tiap hari, jadi tabungan Dodi berubah lebih cepat." },
    ] },
    { id: "t2", title: "Curamnya Garis", sub: "Kemiringan = naik ÷ maju", blocks: [
      { t: "say", html: "Pernah main perosotan? Yang curam pasti lebih seru! Sekarang kita belajar <b>mengukur curamnya</b> dengan angka." },
      { t: "video", title: "Mengukur Kemiringan", scenes: V_MIRING },
      { t: "formula", html: "kemiringan = naik ÷ maju" },
      { t: "text", html: "<ul><li>Maju 1, naik 2 → kemiringan <b>2</b> (curam)</li><li>Maju 2, naik 1 → kemiringan <b>½</b> (landai)</li><li>Maju berapa pun, naik 0 → kemiringan <b>0</b> (datar)</li></ul><p>Makin besar angkanya, makin curam garisnya.</p>" },
      { t: "widget", title: "Coba sendiri: Buat garismu", make: wMiring },
      { t: "check", q: "Sebuah garis maju 3 kotak dan naik 6 kotak. Berapa kemiringannya?", opts: ["3", "2", "9", "18"], a: 1, why: "naik ÷ maju = 6 ÷ 3 = 2." },
    ] },
    { id: "t3", title: "Jarak Jadi Kecepatan", sub: "Kecepatan = kemiringan grafik jarak", blocks: [
      { t: "say", html: "Masih ingat sepeda Dika di Pulau Integral? Sekarang kita balik caranya: dari <b>grafik jarak</b>, kita cari <b>kecepatan</b>!" },
      { t: "video", title: "Membaca Grafik Jarak", scenes: V_JARAK },
      { t: "text", html: "<p>Di grafik jarak (ke kanan = waktu, ke atas = jarak):</p><ul><li>Garis <b>curam</b> → bergerak <b>cepat</b> 🚀</li><li>Garis <b>landai</b> → bergerak <b>pelan</b> 🐢</li><li>Garis <b>datar</b> → <b>berhenti</b> ✋</li></ul><p><span class='hl'>Kecepatan = naik ÷ maju</span> pada grafik jarak. Inilah <b>turunan</b> pertama kita!</p>" },
      { t: "widget", title: "Coba sendiri: Cerita perjalanan", make: wJarak },
      { t: "tip", html: "🔄 <b>Integral dan turunan berpasangan.</b> Integral: dari kecepatan → jarak (menjumlahkan luas). Turunan: dari jarak → kecepatan (mengukur kemiringan)." },
      { t: "check", q: "Pada grafik jarak, garisnya datar dari detik 5 sampai detik 8. Apa artinya?", opts: ["Bergerak sangat cepat", "Berhenti", "Mundur", "Terbang"], a: 1, why: "Garis datar artinya jarak tidak bertambah. Benda itu sedang berhenti, kecepatannya 0." },
    ] },
    { id: "t4", title: "Kaca Pembesar Ajaib", sub: "Garis singgung pada garis lengkung", blocks: [
      { t: "say", html: "Garis lurus mudah. Tapi bagaimana kemiringan <b>garis lengkung</b>, yang curamnya berubah-ubah? Kita pakai <b>kaca pembesar ajaib</b> 🔍!" },
      { t: "video", title: "Kaca Pembesar & Garis Singgung", scenes: V_ZOOM },
      { t: "text", html: "<p>Kalau satu titik di garis lengkung kita <b>perbesar terus</b>, garisnya terlihat <b>hampir lurus</b>. Garis lurus itu disebut <b>garis singgung</b>: garis yang <i>menempel</i> tepat di satu titik.</p><p><span class='hl'>Turunan di sebuah titik = kemiringan garis singgung di titik itu.</span></p>" },
      { t: "widget", title: "Coba sendiri: Perbesar garis lengkung", make: wZoom },
      { t: "tip", html: "🏍️ <b>Speedometer</b> motor tidak menunjukkan kecepatan rata-rata, tetapi kecepatan <b>saat ini juga</b>. Itulah kemiringan garis singgung pada grafik jarak!" },
      { t: "check", q: "Garis lurus yang menempel tepat di satu titik garis lengkung disebut…", opts: ["Garis singgung", "Garis datar", "Garis bilangan", "Garis tengah"], a: 0, why: "Garis singgung menempel di satu titik. Kemiringannya adalah turunan di titik itu." },
    ] },
    { id: "t5", title: "Mencari Puncak", sub: "Di puncak, turunannya nol", blocks: [
      { t: "say", html: "Bola yang dilempar ke atas akan naik, berhenti sebentar, lalu jatuh. Di titik paling tinggi itu ada <b>rahasia</b> turunan!" },
      { t: "video", title: "Rahasia Puncak", scenes: V_PUNCAK },
      { t: "text", html: "<ul><li>Saat <b>naik</b>, garis singgung miring ke atas → turunan <b>positif</b> (lebih dari 0).</li><li>Di <b>puncak</b>, garis singgung <b>datar</b> → turunan <b>0</b>.</li><li>Saat <b>turun</b>, garis singgung miring ke bawah → turunan <b>negatif</b> (kurang dari 0, ditulis dengan tanda minus).</li></ul><p>Jadi, untuk mencari yang <b>paling tinggi</b> atau <b>paling besar</b>, cari titik yang turunannya <b>nol</b>!</p>" },
      { t: "widget", title: "Coba sendiri: Temukan puncaknya", make: wPuncak },
      { t: "tip", html: "🌽 Dengan pagar 20 meter, kebun <b>terluas</b> adalah persegi 5 m × 5 m = 25 m². Insinyur dan pabrik memakai cara yang sama untuk mencari ukuran yang paling hemat atau paling kuat." },
      { t: "check", q: "Bola dilempar ke atas. Di titik paling tinggi, turunannya (kemiringan garis singgung) adalah…", opts: ["Sangat besar", "Nol", "Sepuluh", "Tidak ada"], a: 1, why: "Di puncak, bola berhenti sesaat dan garis singgungnya datar. Turunannya 0." },
    ] },
    { id: "t6", title: "Cara Menghitung Turunan", sub: "Jurus cepat: pangkat turun ke depan", blocks: [
      { t: "say", html: "Memakai kaca pembesar setiap kali itu repot. Ayo kita pelajari <b>jurus cepat</b> turunan!" },
      { t: "video", title: "Jurus Cepat Turunan", scenes: V_RUMUS_T },
      { t: "text", html: "<p><b>Cara menulis:</b> para ilmuwan menulis turunan dengan tanda aksen. Kalau <b>y = x²</b>, turunannya ditulis <b>y' = 2x</b> (dibaca \"y aksen sama dengan dua x\").</p><p><b>Jurus cepat:</b></p><ol><li>Garis datar <b>y = 3</b> → <b>y' = 0</b></li><li>Garis miring <b>y = 2x</b> → <b>y' = 2</b> (angka di depan x)</li><li>Lengkung <b>y = x²</b> → <b>y' = 2x</b></li><li>Lengkung <b>y = x³</b> → <b>y' = 3x²</b> <span class='chip'>jurus tingkat lanjut</span></li></ol>" },
      { t: "formula", html: "pangkat turun ke depan, lalu pangkatnya dikurangi 1" },
      { t: "widget", title: "Coba sendiri: Kaca pembesar vs jurus cepat", make: wRumusT },
      { t: "tip", html: "🔄 <b>Pasangan yang saling membalik:</b> integral mengubah x menjadi x² ÷ 2. Turunan mengubah x² ÷ 2 kembali menjadi x. Seperti memakai dan melepas sepatu!" },
      { t: "widget", title: "Latihan: Hitung turunannya!", make: () => wLatihanT(() => { if (progress.mark("t6-latihan")) toast("⭐ Bintang latihan didapat!"); }) },
      { t: "check", q: "Berapa kemiringan garis singgung y = x² di x = 4?", opts: ["4", "8", "16", "2"], a: 1, why: "y' = 2 × x = 2 × 4 = 8." },
    ] },
    { id: "t7", title: "Turunan di Kehidupan", sub: "Siapa saja yang memakai turunan?", blocks: [
      { t: "say", html: "Hebat! Sekarang lihat, turunan dipakai di banyak tempat untuk mengukur perubahan dan mencari yang terbaik." },
      { t: "video", title: "Turunan di Sekitar Kita", scenes: V_KEHIDUPAN_T },
      { t: "apps", items: [
        ["🏍️", "Speedometer", "Menunjukkan seberapa cepat jarak berubah, saat ini juga."],
        ["🌦️", "Prakiraan cuaca", "Melihat seberapa cepat suhu dan tekanan udara berubah untuk menebak hujan dan badai."],
        ["🎢", "Roller coaster", "Mengatur kemiringan rel supaya seru tetapi tetap aman."],
        ["🏥", "Kesehatan", "Memantau seberapa cepat demam turun atau berat bayi bertambah."],
        ["📦", "Pabrik kemasan", "Mencari ukuran kotak yang paling hemat bahan, di titik yang turunannya nol."],
        ["🚀", "Roket & mobil", "Menghitung percepatan: seberapa cepat kecepatan bertambah."],
        ["📈", "Toko & usaha", "Melihat seberapa cepat penjualan naik atau turun setiap bulan."],
        ["🎮", "Game", "Menghitung arah dan kecepatan bola yang memantul di dinding."],
      ] },
      { t: "tip", html: "🌟 <b>Ringkasan Pulau Turunan:</b> turunan = <b>seberapa cepat sesuatu berubah</b> = <b>kemiringan</b> garis (naik ÷ maju). Pada garis lengkung, turunan adalah kemiringan <b>garis singgung</b>. Di puncak dan lembah, turunannya <b>nol</b>." },
      { t: "check", q: "Mana yang paling tepat menggambarkan turunan?", opts: ["Menjumlahkan irisan tipis", "Mengukur seberapa cepat sesuatu berubah", "Menyusun angka dalam tabel", "Mengurutkan angka dari kecil ke besar"], a: 1, why: "Turunan mengukur seberapa cepat sesuatu berubah. Menjumlahkan irisan tipis adalah integral, dan tabel angka adalah matriks." },
    ] },
  ],
  quiz: [
    { q: "Tanaman A bertambah 3 cm tiap hari, tanaman B bertambah 6 cm tiap hari. Mana yang berubah lebih cepat?", opts: ["Tanaman A", "Tanaman B", "Sama cepat"], a: 1, why: "6 cm tiap hari lebih cepat daripada 3 cm tiap hari." },
    { q: "Garis maju 1 dan naik 3. Kemiringannya…", opts: ["1", "3", "4", "⅓"], a: 1, why: "naik ÷ maju = 3 ÷ 1 = 3." },
    { q: "Kemiringan jalan yang datar adalah…", opts: ["0", "1", "10", "100"], a: 0, why: "Jalan datar tidak naik sama sekali, jadi kemiringannya 0." },
    { q: "Pada grafik jarak, garis yang paling curam artinya…", opts: ["Berhenti", "Bergerak paling cepat", "Bergerak paling pelan", "Mundur"], a: 1, why: "Makin curam grafik jarak, makin cepat geraknya." },
    { q: "Mobil menempuh 30 meter dalam 5 detik dengan kecepatan tetap. Kecepatannya…", opts: ["35 m/detik", "6 m/detik", "150 m/detik", "25 m/detik"], a: 1, why: "30 ÷ 5 = 6 meter tiap detik." },
    { q: "Turunan pada garis lengkung adalah kemiringan dari…", opts: ["Garis singgung", "Sumbu x", "Garis paling bawah", "Kotak di bawah grafik"], a: 0, why: "Garis singgung menempel di satu titik. Kemiringannya adalah turunan di titik itu." },
    { q: "Di puncak bukit grafik, turunannya…", opts: ["Positif", "Nol", "Negatif", "Seratus"], a: 1, why: "Di puncak, garis singgung datar, jadi turunannya 0." },
    { q: "Turunan dari y = x² adalah…", opts: ["y' = x", "y' = 2x", "y' = x³", "y' = 2"], a: 1, why: "Pangkat 2 turun ke depan, pangkatnya dikurangi 1: y' = 2x." },
  ],
};
