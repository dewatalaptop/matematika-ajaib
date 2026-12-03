// Pulau Integral: 7 pelajaran berurutan + kuis. Tiap pelajaran = cerita, video bernarasi, alat interaktif, soal kecil.
import { h, makeCanvas, clamp, fmt, rnd, toast, confetti, progress } from "./core.js";
import { kit, ease, seg, COL } from "./player.js";

// ---------- bentuk-bentuk yang dipakai berulang ----------
// Sawah melengkung: daerah antara kurva atas & bawah, x 250..710 (koordinat video 960x540)
const fieldTop = (x) => { const u = (x - 250) / 460; return 280 - 110 * Math.sin(Math.PI * u) * (1 + 0.22 * Math.sin(3 * Math.PI * u)); };
const fieldBot = (x) => { const u = (x - 250) / 460; return 300 + 80 * Math.sin(Math.PI * u) * (1 + 0.18 * Math.cos(2 * Math.PI * u)); };
function drawField(D, a = 1, fill = "#8ad16b") {
  const pts = []; for (let x = 250; x <= 710; x += 5) pts.push([x, fieldTop(x)]); for (let x = 710; x >= 250; x -= 5) pts.push([x, fieldBot(x)]);
  D.alpha(a, () => { D.poly(pts, fill, "#4f8a3a", 5); for (let k = 0; k < 6; k++) { const x = 300 + k * 70; D.line([[x, fieldTop(x) + 18], [x, fieldBot(x) - 14]], "rgba(79,138,58,.45)", 3, [4, 10]); } });
}
// kolam: bentuk lonjong bergelombang, pusat (cx,cy), jari-jari dasar R (piksel), sx = pemipihan horizontal
const pondR = (th) => 1 + 0.2 * Math.sin(3 * th + 0.5) + 0.1 * Math.cos(2 * th);
function pondInside(px, py, cx, cy, R, sx = 1.35) { const dx = (px - cx) / sx, dy = py - cy, r = Math.hypot(dx, dy), th = Math.atan2(dy, dx); return r <= R * pondR(th); }
function pondPath(D, cx, cy, R, fill, stroke, sx = 1.35) { const pts = []; for (let i = 0; i <= 120; i++) { const th = i / 120 * Math.PI * 2, r = R * pondR(th); pts.push([cx + Math.cos(th) * r * sx, cy + Math.sin(th) * r]); } D.poly(pts, fill, stroke, 5); }
function pondArea(R, sx = 1.35) { let a = 0; const N = 2000; for (let i = 0; i < N; i++) { const r = R * pondR(i / N * Math.PI * 2); a += 0.5 * r * r * (Math.PI * 2 / N); } return a * sx; }
function cover(cx, cy, R, gx, gy, cols, rows, s) {   // hitung kotak penuh & sebagian
  const k = s >= 30 ? 7 : s >= 15 ? 5 : 3; let full = 0, part = 0; const cells = [];
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
    let n = 0; for (let a = 0; a < k; a++) for (let b = 0; b < k; b++) if (pondInside(gx + (i + (a + .5) / k) * s, gy + (j + (b + .5) / k) * s, cx, cy, R)) n++;
    if (n === k * k) { full++; cells.push([i, j, 2]); } else if (n > 0) { part++; cells.push([i, j, 1]); }
  }
  return { full, part, cells };
}
// bukit untuk irisan
const hill = (x) => 1.6 + 1.2 * Math.sin(0.7 * x) + 0.35 * Math.sin(1.9 * x + 1) + 0.05 * x * x;
const hillArea = (() => { let s = 0; const N = 4000, dx = 10 / N; for (let i = 0; i < N; i++) s += hill((i + .5) * dx) * dx; return s; })();

// ---------- VIDEO ----------
const V_INTRO = [
  { say: "Halo! Aku Kak Owi. Hari ini kita akan berkenalan dengan sesuatu yang keren, namanya integral!", draw(D, p, t) {
    D.bg("#fdf6e8"); D.owl(250, 470, 1.6 * ease.back(seg(p, 0, .3)), false, t);
    D.alpha(seg(p, .2, .45), () => { D.text("INTEGRAL", 640, 230, { size: 110, color: COL.teal, stroke: 10 }); D.text("∫", 640, 380, { size: 150, color: COL.purple }); });
  } },
  { say: "Ini sawah milik Pak Tani. Bentuknya melengkung, tidak kotak seperti kertas.", draw(D, p, t) {
    D.bg("#e8f6ff"); D.rr(0, 380, 960, 160, 0, "#c8e6a0"); drawField(D, ease.out(seg(p, 0, .5)));
    D.alpha(seg(p, .4, .7), () => { D.text("👨‍🌾", 800, 300, { size: 90 }); });
  } },
  { say: "Pak Tani ingin tahu, seberapa luas sawahnya? Supaya ia tahu berapa banyak bibit padi yang harus dibeli.", draw(D, p, t) {
    D.bg("#e8f6ff"); D.rr(0, 380, 960, 160, 0, "#c8e6a0"); drawField(D); D.text("👨‍🌾", 800, 300, { size: 90 });
    const s = 1 + Math.sin(t * 5) * 0.06; D.text("?", 480, 290, { size: 150 * s, color: COL.coral, stroke: 10 });
    D.alpha(seg(p, .5, .8), () => { D.text("🌾 Butuh berapa bibit?", 480, 470, { size: 40 }); });
  } },
  { say: "Kalau sawahnya kotak, gampang! Kita tinggal menghitung kotak-kotak kecil di dalamnya.", draw(D, p) {
    D.bg("#e8f6ff"); const x0 = 300, y0 = 150, s = 60, C = 6, R = 4, n = Math.floor(seg(p, .15, .85) * C * R);
    D.rr(x0, y0, C * s, R * s, 6, "#8ad16b", "#4f8a3a", 5); D.grid(x0, y0, C, R, s, "rgba(40,80,30,.4)", 3);
    for (let k = 0; k < n; k++) { const i = k % C, j = Math.floor(k / C); D.text(String(k + 1), x0 + i * s + s / 2, y0 + j * s + s / 2 + 2, { size: 28, color: "#fff", stroke: 4, strokeColor: "#2f6a24" }); }
    D.alpha(seg(p, .8, 1), () => D.text("6 × 4 = 24 kotak", 480, 470, { size: 46, color: COL.tealD }));
  } },
  { say: "Tapi sawah Pak Tani melengkung. Caranya, kita potong sawah menjadi irisan-irisan yang tipis.", draw(D, p) {
    D.bg("#e8f6ff"); drawField(D, .35); const n = Math.round(4 + ease.inOut(seg(p, .1, .9)) * 16), w = 460 / n;
    for (let i = 0; i < n; i++) { const xm = 250 + (i + .5) * w, a = fieldTop(xm), b = fieldBot(xm); D.rr(250 + i * w + 1, a, w - 2, b - a, 3, i % 2 ? "#2ec4b6" : "#5fd9cd", "#1a9488", 2); }
    D.text(n + " irisan", 480, 470, { size: 44, color: COL.tealD });
  } },
  { say: "Lalu semua irisan kita jumlahkan. Makin tipis irisannya, makin tepat hasilnya!", draw(D, p) {
    D.bg("#e8f6ff"); const n = Math.round(20 + ease.inOut(seg(p, 0, .8)) * 100), w = 460 / n; let sum = 0;
    for (let i = 0; i < n; i++) { const xm = 250 + (i + .5) * w, a = fieldTop(xm), b = fieldBot(xm); sum += (b - a) * w; D.rr(250 + i * w, a, Math.max(1, w - (n > 60 ? 0 : 1)), b - a, 1, i % 2 ? "#2ec4b6" : "#5fd9cd"); }
    D.text("Irisan 1 + Irisan 2 + Irisan 3 + …", 480, 90, { size: 40 }); D.text(n + " irisan sangat tipis", 480, 470, { size: 44, color: COL.tealD });
  } },
  { say: "Menjumlahkan irisan-irisan yang sangat tipis, itulah yang disebut integral. Ayo kita pelajari pelan-pelan, langkah demi langkah!", draw(D, p, t) {
    D.bg("#fdf6e8"); D.owl(190, 480, 1.3, true, t);
    D.text("∫", 560, 250, { size: 220 * ease.back(seg(p, 0, .3)), color: COL.purple });
    D.alpha(seg(p, .3, .6), () => { D.text("integral =", 560, 400, { size: 44 }); D.text("menjumlahkan irisan tipis", 560, 455, { size: 44, color: COL.tealD }); });
  } },
];

const V_KOLAM = (() => {
  const cx = 480, cy = 280, R = 118, s = 40, gx = 160, gy = 80, cols = 16, rows = 10;
  const big = cover(cx, cy, R, gx, gy, cols, rows, s), small = cover(cx, cy, R, gx, gy, cols * 4, rows * 4, s / 4);
  const fish = (D, t) => { for (let k = 0; k < 3; k++) { const a = t * .8 + k * 2.1; D.text("🐟", cx + Math.cos(a) * 80, cy + Math.sin(a) * 45, { size: 34 }); } };
  const pond = (D) => pondPath(D, cx, cy, R, "#7cc7f2", "#2b7bb9");
  const cells = (D, C, sz, upto, which) => { let k = 0; for (const [i, j, v] of C.cells) { if (which && !which.includes(v)) continue; if (k++ > upto) break; D.rr(gx + i * sz + 1, gy + j * sz + 1, sz - 2, sz - 2, sz > 20 ? 6 : 1, v === 2 ? "rgba(59,178,115,.75)" : "rgba(255,210,63,.85)"); } };
  return [
    { say: "Ini kolam ikan berbentuk lonjong. Berapa ya luasnya?", draw(D, p, t) { D.bg("#d9f1d0"); pond(D); fish(D, t); D.alpha(seg(p, .4, .7), () => D.text("Luasnya berapa?", 480, 470, { size: 44 })); } },
    { say: "Kita taruh kertas berkotak di atas kolam. Setiap kotak luasnya satu meter persegi.", draw(D, p, t) { D.bg("#d9f1d0"); pond(D); fish(D, t); D.alpha(ease.out(seg(p, 0, .5)), () => D.grid(gx, gy, cols, rows, s, "rgba(38,41,61,.45)", 2)); D.alpha(seg(p, .5, .8), () => D.text("1 kotak = 1 m²", 480, 500, { size: 36 })); } },
    { say: `Kotak yang tertutup air penuh kita warnai hijau. Ada ${big.full} kotak hijau.`, draw(D, p, t) { D.bg("#d9f1d0"); pond(D); cells(D, big, s, seg(p, .05, .8) * big.full, [2]); D.grid(gx, gy, cols, rows, s, "rgba(38,41,61,.45)", 2); D.text(`Hijau (penuh): ${Math.round(seg(p, .05, .8) * big.full)}`, 480, 500, { size: 38, color: "#1d7a4a" }); } },
    { say: `Kotak yang hanya tertutup sebagian kita warnai kuning. Ada ${big.part} kotak kuning. Dua kotak kuning kira-kira sama dengan satu kotak penuh.`, draw(D, p) { D.bg("#d9f1d0"); pond(D); cells(D, big, s, 1e9, [2]); cells(D, big, s, seg(p, .05, .6) * big.part, [1]); D.grid(gx, gy, cols, rows, s, "rgba(38,41,61,.45)", 2); D.text(`Kuning (sebagian): ${Math.round(seg(p, .05, .6) * big.part)}`, 480, 500, { size: 38, color: "#a07800" }); } },
    { say: `Jadi luasnya kira-kira ${big.full} ditambah setengah dari ${big.part}, yaitu sekitar ${fmt(big.full + big.part / 2, 1)} meter persegi.`, draw(D, p) { D.bg("#fdf6e8"); D.text(`${big.full}  +  ½ × ${big.part}`, 480, 200, { size: 70 }); D.alpha(seg(p, .3, .6), () => D.text(`≈ ${fmt(big.full + big.part / 2, 1)} m²`, 480, 320, { size: 90, color: COL.tealD })); } },
    { say: "Kalau kotaknya kita buat lebih kecil, kotak kuning yang ditebak-tebak jadi lebih sedikit. Hasilnya makin tepat! Inilah kunci rahasia integral.", draw(D, p, t) { D.bg("#d9f1d0"); pond(D); cells(D, small, s / 4, 1e9); D.grid(gx, gy, cols * 4, rows * 4, s / 4, "rgba(38,41,61,.25)", 1); fish(D, t); D.alpha(seg(p, .3, .6), () => D.text("Kotak kecil = lebih tepat ✨", 480, 500, { size: 40, color: COL.tealD, stroke: 6 })); } },
  ];
})();

export const toPx = (x, y, B) => [B.x + x / B.xm * B.w, B.y + B.h - y / B.ym * B.h];
export function axes(D, B, xl, yl, ticksX = 10, ticksY = 0) {
  D.line([[B.x, B.y - 10], [B.x, B.y + B.h], [B.x + B.w + 10, B.y + B.h]], COL.ink, 4);
  D.arrow(B.x + B.w, B.y + B.h, B.x + B.w + 26, B.y + B.h, COL.ink, 4); D.arrow(B.x, B.y + 10, B.x, B.y - 20, COL.ink, 4);
  if (xl) D.text(xl, B.x + B.w + 26, B.y + B.h + 46, { size: 22, align: "right", color: COL.soft });
  if (yl) D.text(yl, B.x + 10, B.y - 32, { size: 22, align: "left", color: COL.soft });
  for (let i = 0; i <= ticksX; i++) { const [x] = toPx(i * B.xm / ticksX, 0, B); D.line([[x, B.y + B.h], [x, B.y + B.h + 8]], COL.ink, 3); D.text(String(Math.round(i * B.xm / ticksX)), x, B.y + B.h + 22, { size: 18, color: COL.soft }); }
  for (let i = 1; i <= ticksY; i++) { const [, y] = toPx(0, i * B.ym / ticksY, B); D.line([[B.x - 8, y], [B.x, y]], COL.ink, 3); D.text(String(Math.round(i * B.ym / ticksY)), B.x - 14, y, { size: 18, color: COL.soft, align: "right" }); }
}
function hillCurve(D, B, upto = 10) { const pts = []; for (let x = 0; x <= upto + 1e-9; x += 0.05) pts.push(toPx(x, hill(x), B)); D.line(pts, COL.tealD, 6); }
function hillFill(D, B, fill) { const pts = [toPx(0, 0, B)]; for (let x = 0; x <= 10.0001; x += 0.05) pts.push(toPx(x, hill(x), B)); pts.push(toPx(10, 0, B)); D.poly(pts, fill); }
function hillBars(D, B, n, fill = "rgba(46,196,182,.55)", stroke = "#1a9488") { const w = 10 / n; for (let i = 0; i < n; i++) { const y = hill((i + .5) * w), [x1, y1] = toPx(i * w, y, B), [x2, y2] = toPx((i + 1) * w, 0, B); D.rr(x1, y1, x2 - x1, y2 - y1, 0, fill, n <= 40 ? stroke : null, 2); } }

const V_IRISAN = (() => {
  const B = { x: 140, y: 90, w: 700, h: 330, xm: 10, ym: 8 };
  return [
    { say: "Lihat bukit ini. Bagian atasnya melengkung, naik dan turun.", draw(D, p) { D.bg("#eaf7ff"); D.alpha(ease.out(seg(p, 0, .6)), () => hillFill(D, B, "#9bd88a")); hillCurve(D, B, 10 * ease.out(seg(p, 0, .7))); axes(D, B); } },
    { say: "Kita potong bukit menjadi empat irisan berbentuk persegi panjang.", draw(D, p) { D.bg("#eaf7ff"); hillFill(D, B, "rgba(155,216,138,.5)"); D.alpha(ease.out(seg(p, .1, .5)), () => hillBars(D, B, 4)); hillCurve(D, B); axes(D, B); } },
    { say: "Luas setiap persegi panjang mudah dihitung, yaitu lebar dikali tinggi.", draw(D, p) {
      D.bg("#eaf7ff"); hillFill(D, B, "rgba(155,216,138,.5)"); hillBars(D, B, 4, "rgba(46,196,182,.25)"); const y = hill(3.75), [x1, y1] = toPx(2.5, y, B), [x2, y2] = toPx(5, 0, B);
      D.rr(x1, y1, x2 - x1, y2 - y1, 0, "rgba(255,210,63,.8)", COL.ink, 4); hillCurve(D, B); axes(D, B);
      D.alpha(seg(p, .2, .5), () => { D.text("lebar", (x1 + x2) / 2, y2 - 24, { size: 28 }); D.text("tinggi", x2 + 50, (y1 + y2) / 2, { size: 28 }); D.text("luas = lebar × tinggi", 480, 500, { size: 40, color: COL.tealD }); });
    } },
    { say: "Tapi lihat, ada bagian yang kelebihan dan ada yang kekurangan. Jadi hasilnya belum tepat.", draw(D, p, t) {
      D.bg("#eaf7ff"); hillFill(D, B, "rgba(255,107,107,.45)"); hillBars(D, B, 4); hillCurve(D, B); axes(D, B);
      D.alpha(.6 + .4 * Math.sin(t * 6), () => D.text("celah & kelebihan ✗", 480, 500, { size: 40, color: COL.coral }));
    } },
    { say: "Sekarang kita buat sepuluh irisan, lalu lima puluh irisan! Celahnya hampir tidak kelihatan lagi.", draw(D, p) {
      D.bg("#eaf7ff"); const n = Math.round(4 + ease.inOut(seg(p, .05, .9)) * 56); hillFill(D, B, "rgba(255,107,107,.45)"); hillBars(D, B, n); hillCurve(D, B); axes(D, B);
      let s = 0; for (let i = 0; i < n; i++) s += hill((i + .5) * 10 / n) * 10 / n; D.text(`${n} irisan → hampir tepat!`, 480, 500, { size: 40, color: COL.tealD });
    } },
    { say: "Para ilmuwan memakai simbol ini, huruf S yang ditarik memanjang. S artinya sum, yaitu menjumlahkan.", draw(D, p) {
      D.bg("#fdf6e8"); const k = ease.inOut(seg(p, .1, .6));
      D.alpha(1 - k, () => D.text("S", 480, 250, { size: 220, color: COL.purple }));
      D.alpha(k, () => { D.g.save(); D.g.translate(480, 250); D.g.scale(1, 1 + k * .5); D.text("∫", 0, 0, { size: 220, color: COL.purple }); D.g.restore(); });
      D.alpha(seg(p, .6, .9), () => D.text("∫ = Sum = jumlahkan", 480, 470, { size: 50, color: COL.tealD }));
    } },
  ];
})();

const V_SEPEDA = (() => {
  const road = (D, x, t) => { D.bg("#cfeeff"); D.rr(0, 210, 960, 70, 0, "#9e9e9e"); D.line([[0, 245], [960, 245]], "#fff", 4, [30, 24]); D.rr(0, 280, 960, 260, 0, "#a6dd8a"); D.text("☀️", 860, 70, { size: 70 }); };
  const marks = (D, scale) => { for (let m = 0; m <= 30; m += 3) { const x = 80 + m * scale; D.line([[x, 280], [x, 296]], COL.ink, 3); D.text(m + " m", x, 312, { size: 18 }); } };
  const B = { x: 120, y: 340, w: 700, h: 150, xm: 10, ym: 5 };
  return [
    { say: "Ini Dika naik sepeda. Kecepatannya tiga meter setiap detik.", draw(D, p, t) { road(D); marks(D, 26); const d = Math.min(30, t * 3); D.bike(80 + d * 26, 228, 1, t); D.text("3 meter tiap detik", 480, 130, { size: 44 }); } },
    { say: "Setelah satu detik, Dika maju tiga meter. Setelah dua detik, enam meter. Setelah tiga detik, sembilan meter.", draw(D, p, t) {
      road(D); marks(D, 26); const sec = Math.min(3, Math.floor(seg(p, 0, .95) * 4)); D.bike(80 + sec * 3 * 26, 228, 1, sec);
      for (let k = 1; k <= sec; k++) D.text(`${k} detik → ${k * 3} m`, 480, 60 + k * 44, { size: 36, color: COL.tealD });
    } },
    { say: "Sekarang kita gambar grafiknya. Ke kanan adalah waktu, ke atas adalah kecepatan.", draw(D, p) {
      D.bg("#fdf6e8"); const B2 = { x: 140, y: 110, w: 680, h: 300, xm: 10, ym: 5 }; axes(D, B2, "waktu (detik)", "kecepatan (m/detik)", 10, 5);
      const k = ease.out(seg(p, .2, .8)); D.line([toPx(0, 3, B2), toPx(10 * k, 3, B2)], COL.coral, 7);
    } },
    { say: "Setelah sepuluh detik, Dika menempuh tiga kali sepuluh, yaitu tiga puluh meter. Lihat! Itu sama dengan luas kotak di bawah grafik.", draw(D, p) {
      D.bg("#fdf6e8"); const B2 = { x: 140, y: 110, w: 680, h: 300, xm: 10, ym: 5 }; const k = ease.out(seg(p, .1, .6));
      const [x1, y1] = toPx(0, 3, B2), [x2, y2] = toPx(10 * k, 0, B2); D.rr(x1, y1, x2 - x1, y2 - y1, 0, "rgba(46,196,182,.55)");
      axes(D, B2, "waktu (detik)", "kecepatan (m/detik)", 10, 5); D.line([toPx(0, 3, B2), toPx(10, 3, B2)], COL.coral, 7);
      D.alpha(seg(p, .5, .8), () => D.text("3 × 10 = 30 meter", 480, 280, { size: 56, color: "#fff", stroke: 8, strokeColor: COL.tealD }));
    } },
    { say: "Kalau kecepatannya berubah-ubah, grafiknya naik turun. Jarak yang ditempuh tetap sama dengan luas di bawah grafik.", draw(D, p) {
      D.bg("#fdf6e8"); const B2 = { x: 140, y: 110, w: 680, h: 300, xm: 10, ym: 5 }; const v = (x) => 2.4 + 1.6 * Math.sin(x * .8) * Math.min(1, x / 2);
      const k = ease.out(seg(p, .05, .8)), pts = [toPx(0, 0, B2)]; for (let x = 0; x <= 10 * k; x += .05) pts.push(toPx(x, v(x), B2)); pts.push(toPx(10 * k, 0, B2)); D.poly(pts, "rgba(46,196,182,.55)");
      axes(D, B2, "waktu (detik)", "kecepatan (m/detik)", 10, 5); const ln = []; for (let x = 0; x <= 10 * k; x += .05) ln.push(toPx(x, v(x), B2)); D.line(ln, COL.coral, 7);
      D.alpha(seg(p, .7, 1), () => D.text("jarak = luas di bawah grafik", 480, 470, { size: 42, color: COL.tealD }));
    } },
    { say: "Dengan cara inilah speedometer motor dan GPS di HP menghitung jarak perjalananmu. Mereka memakai integral!", draw(D, p, t) {
      D.bg("#fdf6e8"); D.text("🏍️", 270, 260, { size: 150 }); D.text("📱", 690, 260, { size: 150 }); D.alpha(seg(p, .3, .6), () => D.text("jarak = ∫ kecepatan", 480, 450, { size: 54, color: COL.purple }));
    } },
  ];
})();

const V_BAK = (() => {
  const tub = (D, level, flow, t) => {
    D.rr(560, 150, 300, 280, 18, "#e9f4fb", COL.ink, 5); const hh = 270 * clamp(level, 0, 1); D.rr(565, 425 - hh, 290, hh, 10, "#7cc7f2");
    D.rr(600, 60, 120, 30, 10, "#b0b7c3", COL.ink, 4); D.rr(690, 88, 30, 40, 6, "#b0b7c3", COL.ink, 4);
    if (flow > 0) for (let k = 0; k < 12; k++) { const y = 130 + ((t * 300 + k * 30) % (300 - hh)); D.circ(705 + Math.sin(k) * flow * 2, y, 3 + flow * 1.6, "#4aa8e0"); }
  };
  const B = { x: 70, y: 120, w: 420, h: 280, xm: 10, ym: 5 };
  const rate = (x) => (x < 3 ? 2 : x < 6 ? 5 : x < 8 ? 3 : 1);
  const graph = (D, upto, shade) => {
    if (shade) { for (let x = 0; x < upto; x += 0.05) { const [a, b] = toPx(x, rate(x), B), [c, d] = toPx(Math.min(upto, x + .05), 0, B); D.rr(a, b, c - a + .5, d - b, 0, "rgba(46,196,182,.55)"); } }
    axes(D, B, "menit", "liter/menit", 10, 5); const ln = []; for (let x = 0; x <= upto; x += .05) ln.push(toPx(x, rate(x), B)); D.line(ln, COL.blue, 6);
  };
  const vol = (x) => { let s = 0; for (let u = 0; u < x; u += .01) s += rate(u) * .01; return s; };
  return [
    { say: "Keran ini mengalirkan air ke bak mandi.", draw(D, p, t) { D.bg("#fdf6e8"); tub(D, .1 + p * .1, 2, t); D.text("🚿 Mengisi bak mandi", 280, 270, { size: 44 }); } },
    { say: "Kalau keran dibuka sedikit, airnya dua liter tiap menit. Kalau dibuka lebar, lima liter tiap menit.", draw(D, p, t) { D.bg("#fdf6e8"); const f = p < .5 ? 2 : 5; tub(D, .2 + p * .15, f, t); D.text(f + " liter tiap menit", 280, 270, { size: 46, color: COL.blue }); } },
    { say: "Grafik ini mencatat besar aliran air setiap menit. Kadang besar, kadang kecil.", draw(D, p, t) { D.bg("#fdf6e8"); const x = 10 * ease.inOut(seg(p, 0, .95)); graph(D, x, false); tub(D, vol(x) / 32, rate(x), t); } },
    { say: "Banyaknya air di dalam bak sama dengan luas daerah di bawah grafik. Coba lihat, keduanya bertambah bersama-sama!", draw(D, p, t) { D.bg("#fdf6e8"); const x = 10 * ease.inOut(seg(p, 0, .9)); graph(D, x, true); tub(D, vol(x) / 32, rate(x), t); D.text(`air = ${fmt(vol(x), 0)} liter`, 710, 470, { size: 36, color: COL.tealD }); } },
    { say: "Integral membantu kita menghitung jumlah total dari sesuatu yang terus berubah, seperti air, listrik, dan bensin.", draw(D, p) { D.bg("#fdf6e8"); ["💧", "⚡", "⛽"].forEach((e, i) => D.alpha(seg(p, i * .2, i * .2 + .2), () => D.text(e, 240 + i * 240, 250, { size: 130 }))); D.alpha(seg(p, .6, .9), () => D.text("jumlah total = integral", 480, 440, { size: 50, color: COL.purple })); } },
  ];
})();

const V_RUMUS = (() => {
  const B = { x: 150, y: 90, w: 380, h: 340, xm: 5, ym: 5 };
  return [
    { say: "Sekarang kita belajar menghitung integral dengan cara cepat, tanpa memotong satu per satu.", draw(D, p, t) { D.bg("#fdf6e8"); D.owl(250, 470, 1.4, false, t); D.text("Jurus Cepat", 640, 220, { size: 80, color: COL.teal, stroke: 8 }); D.text("⚡", 640, 340, { size: 100 }); } },
    { say: "Garis datar setinggi dua, dari nol sampai lima. Bentuknya persegi panjang. Luasnya dua kali lima, sama dengan sepuluh.", draw(D, p) {
      D.bg("#fdf6e8"); const k = ease.out(seg(p, .1, .5)), [x1, y1] = toPx(0, 2, B), [x2, y2] = toPx(5 * k, 0, B); D.rr(x1, y1, x2 - x1, y2 - y1, 0, "rgba(46,196,182,.55)");
      axes(D, B, "", "", 5, 5); D.line([toPx(0, 2, B), toPx(5, 2, B)], COL.coral, 6); D.alpha(seg(p, .5, .8), () => { D.text("2 × 5 = 10", 760, 240, { size: 60, color: COL.tealD }); });
    } },
    { say: "Garis miring, y sama dengan x, dari nol sampai empat. Bentuknya segitiga.", draw(D, p) {
      D.bg("#fdf6e8"); const k = ease.out(seg(p, .1, .6)); D.poly([toPx(0, 0, B), toPx(4 * k, 4 * k, B), toPx(4 * k, 0, B)], "rgba(46,196,182,.55)");
      axes(D, B, "", "", 5, 5); D.line([toPx(0, 0, B), toPx(5, 5, B)], COL.coral, 6); D.text("y = x", 760, 160, { size: 50, color: COL.coral });
    } },
    { say: "Segitiga itu adalah setengah dari persegi. Persegi empat kali empat sama dengan enam belas. Dibagi dua, hasilnya delapan.", draw(D, p) {
      D.bg("#fdf6e8"); D.alpha(seg(p, 0, .3), () => D.poly([toPx(0, 0, B), toPx(0, 4, B), toPx(4, 4, B)], "rgba(255,210,63,.6)", COL.ink, 3));
      D.poly([toPx(0, 0, B), toPx(4, 4, B), toPx(4, 0, B)], "rgba(46,196,182,.6)", COL.ink, 3); axes(D, B, "", "", 5, 5);
      D.alpha(seg(p, .3, .55), () => D.text("4 × 4 = 16", 770, 200, { size: 54 })); D.alpha(seg(p, .55, .8), () => D.text("16 ÷ 2 = 8", 770, 290, { size: 54, color: COL.tealD }));
    } },
    { say: "Para ilmuwan menulisnya begini. Angka kecil di bawah adalah awal, angka di atas adalah akhir.", draw(D, p) {
      D.bg("#fdf6e8"); D.text("∫", 330, 270, { size: 200, color: COL.purple }); D.text("4", 400, 128, { size: 56, color: COL.coral }); D.text("0", 318, 418, { size: 56, color: COL.blue });
      D.text("x dx = 8", 560, 280, { size: 90 });
      D.alpha(seg(p, .3, .6), () => { D.arrow(470, 120, 400, 140, COL.coral, 4); D.text("akhir", 530, 110, { size: 32, color: COL.coral }); D.arrow(240, 440, 310, 410, COL.blue, 4); D.text("awal", 200, 460, { size: 32, color: COL.blue }); });
    } },
    { say: "Tulisan dx artinya irisan yang sangat tipis. Jadi kalimat lengkapnya: jumlahkan irisan tipis dari garis y sama dengan x, mulai dari nol sampai empat. Hasilnya delapan!", draw(D, p) {
      D.bg("#fdf6e8"); D.text("∫₀⁴ x dx", 480, 170, { size: 80, color: COL.purple });
      D.alpha(seg(p, .2, .5), () => D.text("= jumlahkan irisan tipis", 480, 300, { size: 48 })); D.alpha(seg(p, .5, .8), () => D.text("dari 0 sampai 4  =  8 ✓", 480, 380, { size: 48, color: COL.tealD }));
    } },
  ];
})();

const V_KEHIDUPAN = [
  ["🚗", "Menghitung jarak perjalanan", "Mobil dan GPS menjumlahkan kecepatan setiap saat untuk tahu jarak yang ditempuh."],
  ["💧", "Meteran air di rumah", "Meteran PDAM menjumlahkan aliran air setiap detik, jadi tahu berapa liter yang dipakai sebulan."],
  ["🌾", "Luas sawah dan danau", "Petani dan peta satelit menghitung luas tanah yang bentuknya melengkung."],
  ["🚀", "Bahan bakar roket", "Insinyur menghitung berapa banyak bahan bakar yang dibakar roket selama terbang."],
  ["❤️", "Dokter dan jantung", "Dokter menghitung berapa banyak darah yang dipompa jantung dalam satu menit."],
  ["☀️", "Panel surya", "Panel surya menjumlahkan cahaya matahari sepanjang hari menjadi listrik."],
].map(([e, judul, kal], i) => ({ say: judul + ". " + kal, draw(D, p, t) {
  D.bg(i % 2 ? "#eaf7ff" : "#fdf6e8"); D.text(e, 480, 210 + Math.sin(t * 2) * 8, { size: 170 * ease.back(seg(p, 0, .25)) });
  D.alpha(seg(p, .15, .35), () => { D.text(judul, 480, 400, { size: 52, color: COL.tealD }); D.text("∫", 860, 90, { size: 90, color: COL.purple, alpha: .3 }); });
} }));

// ---------- ALAT INTERAKTIF ----------
export function slider(label, min, max, step, val, on, unit = "") {
  const out = h("output", {}, val + unit);
  const inp = h("input", { type: "range", min, max, step, value: val, "aria-label": label, oninput: (e) => { out.textContent = e.target.value + unit; on(+e.target.value); } });
  return h("div", { class: "slider" }, h("label", {}, label), inp, out);
}
export const readout = (items) => h("div", { class: "readout" }, items.map(([k, el]) => h("div", {}, h("small", {}, k), el)));

function wKotak() {
  let P = 5, L = 3, count = -1;
  const C = makeCanvas(720, 420, (g) => {
    const D = kit(g); D.bg("#fffdf8"); const s = Math.min(60, 640 / 10), x0 = 360 - P * s / 2, y0 = 210 - L * s / 2;
    D.rr(x0, y0, P * s, L * s, 8, "#bde9b0", "#4f8a3a", 4); D.grid(x0, y0, P, L, s, "rgba(40,80,30,.45)", 2);
    const n = count < 0 ? 0 : count; for (let k = 0; k < Math.min(n, P * L); k++) { const i = k % P, j = Math.floor(k / P); D.text(String(k + 1), x0 + i * s + s / 2, y0 + j * s + s / 2 + 2, { size: 24, color: "#2f6a24" }); }
    D.text(`panjang ${P}`, 360, y0 - 22, { size: 26, color: COL.soft }); D.text(`lebar ${L}`, x0 - 16, 210, { size: 26, color: COL.soft, align: "right" });
  });
  const res = h("b"), how = h("b");
  const upd = () => { res.textContent = `${P * L} kotak`; how.textContent = `${P} × ${L} = ${P * L}`; C.redraw(); };
  let timer = 0;
  const countUp = () => { clearInterval(timer); count = 0; timer = setInterval(() => { count++; C.redraw(); if (count >= P * L) clearInterval(timer); }, 160); };
  upd();
  return h("div", { class: "widget" }, C.cv, h("div", { class: "ctrls" },
    slider("Panjang", 1, 10, 1, P, (v) => { P = v; count = -1; upd(); }), slider("Lebar", 1, 6, 1, L, (v) => { L = v; count = -1; upd(); }),
    readout([["Luas", res], ["Cara cepat", how]]),
    h("div", { class: "row" }, h("button", { class: "btn soft small", onclick: countUp }, "🔢 Hitung satu per satu"))));
}

function wKolam() {
  const cx = 360, cy = 210, R = 120, gx = 40, gy = 10, Wd = 640, Hd = 400; let s = 40, show = true;
  const truth = pondArea(R) / (40 * 40);
  let cv = cover(cx, cy, R, gx, gy, Wd / s, Hd / s, s);
  const C = makeCanvas(720, 420, (g) => {
    const D = kit(g); D.bg("#d9f1d0"); pondPath(D, cx, cy, R, "#7cc7f2", "#2b7bb9");
    if (show) for (const [i, j, v] of cv.cells) D.rr(gx + i * s + .5, gy + j * s + .5, s - 1, s - 1, s > 20 ? 5 : 0, v === 2 ? "rgba(59,178,115,.7)" : "rgba(255,210,63,.85)");
    D.grid(gx, gy, Wd / s, Hd / s, s, "rgba(38,41,61,.35)", s >= 20 ? 2 : 1);
  });
  const full = h("b"), part = h("b"), est = h("b"), real = h("b", {}, "≈ " + fmt(truth, 2) + " m²"), acc = h("b");
  const upd = () => { cv = cover(cx, cy, R, gx, gy, Wd / s, Hd / s, s); const u = (s / 40) ** 2, e = (cv.full + cv.part / 2) * u;
    full.textContent = cv.full + " kotak"; part.textContent = cv.part + " kotak"; est.textContent = fmt(e, 2) + " m²"; acc.textContent = fmt(100 - Math.abs(e - truth) / truth * 100, 1) + "%"; C.redraw(); };
  const segB = h("div", { class: "seg", role: "group", "aria-label": "Ukuran kotak" });
  [["Besar (1 m²)", 40], ["Sedang", 20], ["Kecil", 10], ["Mini", 5]].forEach(([l, v]) => segB.append(h("button", { class: v === s ? "on" : "", onclick: (e) => { s = v; [...segB.children].forEach((b) => b.classList.remove("on")); e.currentTarget.classList.add("on"); upd(); } }, l)));
  upd();
  return h("div", { class: "widget" }, C.cv, h("div", { class: "ctrls" },
    h("div", { class: "row" }, h("b", {}, "Ukuran kotak:"), segB),
    readout([["🟩 Kotak penuh", full], ["🟨 Kotak sebagian", part], ["Perkiraan luas (penuh + ½ sebagian)", est], ["Luas sebenarnya", real], ["Ketepatan", acc]]),
    h("p", { class: "muted", style: { margin: 0 } }, "Coba ganti ukuran kotak dari Besar ke Mini. Perhatikan angka ketepatannya!")));
}

function wIrisan() {
  let n = 4; const B = { x: 60, y: 30, w: 620, h: 300, xm: 10, ym: 8 };
  const C = makeCanvas(720, 380, (g) => { const D = kit(g); D.bg("#eaf7ff"); hillFill(D, B, "rgba(255,107,107,.4)"); hillBars(D, B, n); hillCurve(D, B); axes(D, B); });
  const sum = h("b"), real = h("b", {}, fmt(hillArea, 2)), gap = h("b"), acc = h("b");
  const upd = () => { let s = 0; for (let i = 0; i < n; i++) s += hill((i + .5) * 10 / n) * 10 / n; sum.textContent = fmt(s, 2); gap.textContent = fmt(Math.abs(s - hillArea), 3); acc.textContent = fmt(100 - Math.abs(s - hillArea) / hillArea * 100, 2) + "%"; C.redraw(); };
  upd();
  return h("div", { class: "widget" }, C.cv, h("div", { class: "ctrls" },
    slider("Banyak irisan", 1, 100, 1, n, (v) => { n = v; upd(); }),
    readout([["Jumlah luas irisan", sum], ["Luas bukit sebenarnya", real], ["Selisih", gap], ["Ketepatan", acc]]),
    h("p", { class: "muted", style: { margin: 0 } }, "🔴 Merah = bagian yang belum tertutup irisan. Geser ke kanan dan lihat merahnya menghilang!")));
}

function wSepeda() {
  const sp = [3, 5, 6, 2, 4, 6]; let T = 0, playing = false, raf = 0, drag = -1;
  const B = { x: 80, y: 238, w: 760, h: 215, xm: 60, ym: 8 };
  const dist = (upto) => { let d = 0; for (let i = 0; i < 6; i++) d += sp[i] * clamp(upto - i * 10, 0, 10); return d; };
  const total = () => dist(60);
  const C = makeCanvas(900, 520, (g) => {
    const D = kit(g); D.bg("#fffdf8"); D.rr(0, 0, 900, 150, 0, "#cfeeff"); D.rr(0, 96, 900, 40, 0, "#9e9e9e"); D.line([[0, 116], [900, 116]], "#fff", 3, [24, 18]);
    const maxD = 8 * 60, d = dist(T); for (let m = 0; m <= maxD; m += 60) { const x = 40 + m / maxD * 820; D.line([[x, 136], [x, 146]], COL.ink, 2); D.text(m + "m", x, 160, { size: 16, color: COL.soft }); }
    D.bike(40 + d / maxD * 820, 114, .62, T * 2);
    for (let i = 0; i < 6; i++) { const [x1, y1] = toPx(i * 10, sp[i], B), [x2, y2] = toPx(i * 10 + 10, 0, B);
      D.rr(x1 + 3, y1, x2 - x1 - 6, y2 - y1, 6, "rgba(46,196,182,.22)", "#1a9488", 2);
      const done = clamp(T - i * 10, 0, 10), [xd] = toPx(i * 10 + done, 0, B); if (done > 0) D.rr(x1 + 3, y1, xd - x1 - (done >= 10 ? 6 : 3), y2 - y1, 6, "rgba(46,196,182,.75)");
      D.rr((x1 + x2) / 2 - 18, y1 - 12, 36, 12, 6, COL.coral); D.text(String(sp[i]), (x1 + x2) / 2, y1 - 28, { size: 22, color: COL.coral }); }
    axes(D, B, "waktu (detik)", "kecepatan (m/detik)", 6, 8);
  });
  const segIndex = (x) => clamp(Math.floor((x - B.x) / B.w * 6), 0, 5);
  const setFrom = (e) => { const q = C.pos(e); if (drag < 0) drag = segIndex(q.x); sp[drag] = clamp(Math.round((B.y + B.h - q.y) / B.h * 8), 0, 8); T = 0; upd(); };
  C.cv.addEventListener("pointerdown", (e) => { const q = C.pos(e); if (q.y < B.y - 30) return; drag = -1; C.cv.setPointerCapture(e.pointerId); setFrom(e); });
  C.cv.addEventListener("pointermove", (e) => { if (drag >= 0 && e.buttons) setFrom(e); });
  C.cv.addEventListener("pointerup", () => { drag = -1; });
  const tot = h("b"), cur = h("b"), list = h("div", { class: "muted", style: { fontWeight: 700, lineHeight: 1.7 } });
  const upd = () => { tot.textContent = total() + " meter"; cur.textContent = dist(T).toFixed(0) + " meter"; list.innerHTML = sp.map((v, i) => `Detik ${i * 10}–${i * 10 + 10}: <b>${v} × 10 = ${v * 10} m</b>`).join("<br>") + `<br>Jumlah semua = <b style="color:var(--c-d)">${total()} meter</b>`; C.redraw(); };
  const play = () => { if (playing) return; playing = true; T = 0; let last = performance.now();
    const step = (ts) => { if (!C.cv.isConnected) return; T = Math.min(60, T + (ts - last) / 1000 * 10); last = ts; upd(); if (T < 60) raf = requestAnimationFrame(step); else { playing = false; toast(`Dika menempuh ${total()} meter! 🚲`); } };
    raf = requestAnimationFrame(step); };
  upd();
  return h("div", { class: "widget" }, C.cv, h("div", { class: "ctrls" },
    h("p", { style: { margin: 0 }, class: "muted" }, "✋ Seret batang grafik ke atas atau ke bawah untuk mengubah kecepatan Dika. Lalu tekan Jalan!"),
    h("div", { class: "row" }, h("button", { class: "btn", onclick: play }, "🚲 Jalan!"), h("button", { class: "btn white small", onclick: () => { sp.splice(0, 6, 3, 3, 3, 3, 3, 3); T = 0; upd(); } }, "Semua 3")),
    readout([["Jarak sekarang", cur], ["Total jarak (= luas biru)", tot]]), list));
}

function wBak() {
  let rate = 2, T = 0, playing = false; const samp = []; const B = { x: 70, y: 30, w: 460, h: 300, xm: 10, ym: 5 }, CAP = 50;
  const vol = () => samp.reduce((s, [, r, dt]) => s + r * dt, 0);
  const C = makeCanvas(900, 400, (g) => {
    const D = kit(g); D.bg("#fffdf8");
    for (const [t0, r, dt] of samp) { const [a, b] = toPx(t0, r, B), [c, d] = toPx(t0 + dt, 0, B); D.rr(a, b, c - a + .6, d - b, 0, "rgba(46,196,182,.6)"); }
    axes(D, B, "menit", "liter/menit", 10, 5); const ln = samp.map(([t0, r]) => toPx(t0, r, B)); if (ln.length > 1) D.line(ln, COL.blue, 5);
    const v = vol(), lvl = clamp(v / CAP, 0, 1); D.rr(620, 110, 230, 250, 16, "#e9f4fb", COL.ink, 5); D.rr(625, 355 - 240 * lvl, 220, 240 * lvl, 10, "#7cc7f2");
    for (let k = 10; k < CAP; k += 10) { const y = 355 - 240 * k / CAP; D.line([[620, y], [640, y]], COL.ink, 2); D.text(k + " L", 652, y, { size: 16, align: "left", color: COL.soft }); }
    D.rr(650, 40, 100, 26, 8, "#b0b7c3", COL.ink, 3); D.rr(722, 64, 24, 30, 5, "#b0b7c3", COL.ink, 3);
    if (playing && rate > 0) for (let k = 0; k < 10; k++) { const y = 98 + ((performance.now() / 4 + k * 28) % Math.max(10, 255 - 240 * lvl)); D.circ(734, y, 2 + rate * 1.3, "#4aa8e0"); }
    D.text(fmt(v, 1) + " liter", 735, 385, { size: 26, color: COL.tealD });
  });
  const vOut = h("b"), tOut = h("b"), note = h("p", { class: "muted", style: { margin: 0 } }, "Tekan Mulai, lalu geser keran selama 10 menit (dipercepat). Coba buka besar, lalu kecil!");
  const upd = () => { vOut.textContent = fmt(vol(), 1) + " liter"; tOut.textContent = fmt(T, 1) + " menit"; C.redraw(); };
  const start = () => { if (playing) return; samp.length = 0; T = 0; playing = true; let last = performance.now();
    const step = (ts) => { if (!C.cv.isConnected) return; const dt = Math.min(.2, (ts - last) / 1000 * .7); last = ts; const d = Math.min(dt, 10 - T); samp.push([T, rate, d]); T += d; upd();
      if (T < 10) requestAnimationFrame(step); else { playing = false; note.innerHTML = `✅ Selesai! Luas daerah biru di bawah grafik = <b>${fmt(vol(), 1)}</b> = jumlah air di bak (${fmt(vol(), 1)} liter).`; upd(); } };
    requestAnimationFrame(step); };
  upd();
  return h("div", { class: "widget" }, C.cv, h("div", { class: "ctrls" },
    slider("🚰 Keran (liter per menit)", 0, 5, 0.5, rate, (v) => { rate = v; }),
    h("div", { class: "row" }, h("button", { class: "btn", onclick: start }, "▶ Mulai")),
    readout([["Waktu", tOut], ["Air di bak (= luas biru)", vOut]]), note));
}

function wRumus() {
  let mode = "miring", a = 4, n = 0;
  const F = { datar: (x) => 2, miring: (x) => x, lengkung: (x) => x * x };
  const C = makeCanvas(720, 400, (g) => {
    const D = kit(g); D.bg("#fffdf8"); const f = F[mode], ym = mode === "lengkung" ? 26 : 6, B = { x: 70, y: 30, w: 580, h: 310, xm: 6, ym };
    const pts = [toPx(0, 0, B)]; for (let x = 0; x <= a + 1e-9; x += .02) pts.push(toPx(x, f(x), B)); pts.push(toPx(a, 0, B)); D.poly(pts, "rgba(46,196,182,.5)");
    if (n > 0) { const w = a / n; for (let i = 0; i < n; i++) { const [x1, y1] = toPx(i * w, f((i + .5) * w), B), [x2, y2] = toPx((i + 1) * w, 0, B); D.rr(x1, y1, x2 - x1, y2 - y1, 0, "rgba(255,210,63,.55)", n <= 30 ? "#b38b00" : null, 1.5); } }
    axes(D, B, "x", "y", 6, mode === "lengkung" ? 0 : 6); if (mode === "lengkung") for (const v of [5, 10, 15, 20, 25]) { const [, y] = toPx(0, v, B); D.text(String(v), B.x - 12, y, { size: 16, align: "right", color: COL.soft }); D.line([[B.x - 6, y], [B.x, y]], COL.ink, 2); }
    const ln = []; for (let x = 0; x <= 6; x += .02) { const y = f(x); if (y <= ym) ln.push(toPx(x, y, B)); } D.line(ln, COL.coral, 5);
    D.line([toPx(a, 0, B), toPx(a, Math.min(ym, f(a)), B)], COL.ink, 2, [6, 6]); D.text("x = " + a, toPx(a, 0, B)[0], B.y + B.h + 46, { size: 20, color: COL.coral });
  });
  const exact = h("b"), approx = h("b"), how = h("div", { class: "formula" });
  const upd = () => {
    const f = F[mode]; let s = 0; if (n > 0) { const w = a / n; for (let i = 0; i < n; i++) s += f((i + .5) * w) * w; }
    const ex = mode === "datar" ? 2 * a : mode === "miring" ? a * a / 2 : a ** 3 / 3;
    exact.textContent = fmt(ex, 2); approx.textContent = n > 0 ? fmt(s, 2) : "(geser irisan)";
    how.innerHTML = mode === "datar" ? `∫<sub>0</sub><sup>${a}</sup> 2 dx = 2 × ${a} = <span class="hl">${2 * a}</span>`
      : mode === "miring" ? `∫<sub>0</sub><sup>${a}</sup> x dx = ${a} × ${a} ÷ 2 = <span class="hl">${fmt(a * a / 2, 2)}</span>`
      : `∫<sub>0</sub><sup>${a}</sup> x² dx = ${a} × ${a} × ${a} ÷ 3 = <span class="hl">${fmt(a ** 3 / 3, 2)}</span>`;
    C.redraw();
  };
  const segB = h("div", { class: "seg", role: "group", "aria-label": "Bentuk garis" });
  [["Datar (y = 2)", "datar"], ["Miring (y = x)", "miring"], ["Lengkung (y = x²)", "lengkung"]].forEach(([l, v]) => segB.append(h("button", { class: v === mode ? "on" : "", onclick: (e) => { mode = v; [...segB.children].forEach((b) => b.classList.remove("on")); e.currentTarget.classList.add("on"); upd(); } }, l)));
  upd();
  return h("div", { class: "widget" }, C.cv, h("div", { class: "ctrls" }, segB,
    slider("Sampai x =", 1, 6, 1, a, (v) => { a = v; upd(); }), slider("Irisan kuning", 0, 60, 1, n, (v) => { n = v; upd(); }),
    how, readout([["Hasil rumus cepat", exact], ["Jumlah irisan kuning", approx]]),
    h("p", { class: "muted", style: { margin: 0 } }, "Geser irisan kuning ke kanan: jumlahnya makin dekat dengan hasil rumus cepat!")));
}

function wLatihan(onWin) {
  let q, streak = 0, solved = 0;
  const qEl = h("div", { class: "formula" }), inp = h("input", { class: "numin", inputmode: "decimal", "aria-label": "Jawabanmu", style: { width: "6em" } }), fb = h("div", { class: "feedback" }), sc = h("b", {}, "0");
  const make = () => {
    const t = rnd(0, 2), a = rnd(2, t === 2 ? 3 : 6), c = rnd(2, 5);
    q = t === 0 ? { html: `∫<sub>0</sub><sup>${a}</sup> ${c} dx = ?`, ans: c * a, why: `Garis datar setinggi ${c}, lebar ${a}: ${c} × ${a} = ${c * a}` }
      : t === 1 ? { html: `∫<sub>0</sub><sup>${a * 2}</sup> x dx = ?`, ans: (a * 2) ** 2 / 2, why: `Segitiga: ${a * 2} × ${a * 2} ÷ 2 = ${(a * 2) ** 2 / 2}` }
      : { html: `∫<sub>0</sub><sup>${a}</sup> x² dx = ?`, ans: a ** 3 / 3, why: `Rumus lengkung: ${a} × ${a} × ${a} ÷ 3 = ${a ** 3} ÷ 3 = ${fmt(a ** 3 / 3, 2)}` };
    qEl.innerHTML = q.html; inp.value = ""; inp.className = "numin"; fb.className = "feedback"; inp.focus({ preventScroll: true });
  };
  const check = () => {
    const v = parseFloat(String(inp.value).replace(",", ".")); if (!isFinite(v)) { inp.focus(); return; }
    const ok = Math.abs(v - q.ans) < 0.06 || Math.abs(v - Math.round(q.ans * 10) / 10) < 0.001;
    inp.className = "numin " + (ok ? "ok" : "bad"); fb.className = "feedback show " + (ok ? "good" : "bad");
    fb.textContent = ok ? "🎉 Benar! " + q.why : "Belum tepat. Petunjuk: " + q.why;
    if (ok) { streak++; solved++; sc.textContent = solved; if (solved === 3) { confetti(); onWin && onWin(); } setTimeout(make, 1600); } else streak = 0;
  };
  inp.addEventListener("keydown", (e) => { if (e.key === "Enter") check(); });
  make();
  return h("div", { class: "widget" }, qEl, h("div", { class: "row", style: { justifyContent: "center", marginTop: "12px" } }, inp, h("button", { class: "btn", onclick: check }, "Periksa"), h("button", { class: "btn white small", onclick: make }, "Soal lain")), fb,
    h("p", { class: "center muted", style: { marginTop: "10px" } }, "Benar: ", sc, " (jawab 3 soal untuk dapat bintang ⭐) · Untuk x², boleh jawab dengan koma, misalnya 21,33"));
}

// ---------- PELAJARAN ----------
export const integral = {
  key: "integral", name: "Pulau Integral", emoji: "🏝️", icon: "∫", hex: "#2ec4b6", tahap: 1,
  blurb: "Menghitung luas bentuk melengkung dan menjumlahkan hal yang terus berubah, seperti jarak dan air.",
  intro: "Integral adalah cara pintar untuk menghitung luas bentuk yang melengkung dan menjumlahkan sesuatu yang terus berubah. Kita mulai dari yang paling dasar: luas kotak!",
  lessons: [
    { id: "i1", title: "Apa itu Luas?", sub: "Berkenalan dengan integral dan menghitung kotak", blocks: [
      { t: "say", html: "Halo! Aku <b>Kak Owi</b> 🦉. Tonton dulu videonya ya, supaya kamu tahu kita akan belajar apa." },
      { t: "video", title: "Apa itu Integral?", scenes: V_INTRO },
      { t: "text", html: "<p><b>Luas</b> artinya <span class='hl'>seberapa banyak tempat</span> yang ditutupi sebuah bentuk.</p><p>Kita mengukur luas dengan menghitung <b>kotak-kotak kecil</b> yang sama besar, seperti ubin di lantai kelasmu.</p>" },
      { t: "widget", title: "Coba sendiri: Lantai ubin", make: wKotak },
      { t: "tip", html: "💡 <b>Rumus luas persegi panjang = panjang × lebar.</b> Kenapa dikali? Karena ada <i>lebar</i> baris, dan setiap baris berisi <i>panjang</i> kotak. Jadi 5 × 3 artinya 3 baris yang masing-masing berisi 5 kotak." },
      { t: "check", q: "Lantai kamar berukuran 5 ubin × 4 ubin. Berapa ubin yang dibutuhkan untuk menutupi seluruh lantai?", opts: ["9 ubin", "20 ubin", "18 ubin", "54 ubin"], a: 1, why: "5 × 4 = 20. Ada 4 baris, setiap baris berisi 5 ubin." },
    ] },
    { id: "i2", title: "Bentuk yang Tidak Rapi", sub: "Menghitung luas kolam dengan kotak", blocks: [
      { t: "say", html: "Bentuk kotak itu mudah. Tapi bagaimana dengan kolam yang bentuknya lonjong? Ayo kita akali!" },
      { t: "video", title: "Menghitung Luas Kolam", scenes: V_KOLAM },
      { t: "text", html: "<p>Caranya: taruh kertas berkotak di atas kolam.</p><ul><li>🟩 Kotak yang tertutup air <b>penuh</b> dihitung 1.</li><li>🟨 Kotak yang tertutup <b>sebagian</b> dihitung ½ (setengah).</li></ul><p>Hasilnya memang <i>perkiraan</i>, tapi bisa kita buat makin tepat!</p>" },
      { t: "widget", title: "Coba sendiri: Kotak besar vs kotak kecil", make: wKolam },
      { t: "tip", html: "🔑 <b>Kunci rahasia integral:</b> makin kecil potongannya, makin tepat jawabannya. Kalau potongannya kecil sekali (sangat-sangat kecil), jawabannya menjadi <b>tepat</b>!" },
      { t: "check", q: "Kalau kotak-kotaknya dibuat makin kecil, hasil perkiraan luas kolam akan…", opts: ["Makin tepat", "Makin salah", "Tidak berubah sama sekali"], a: 0, why: "Kotak kecil membuat bagian yang 'ditebak' (kotak kuning) makin sedikit, jadi hasilnya makin tepat." },
    ] },
    { id: "i3", title: "Iris Tipis-Tipis", sub: "Persegi panjang tipis di bawah garis lengkung", blocks: [
      { t: "say", html: "Sekarang kita pakai cara yang dipakai para ilmuwan: memotong bentuk menjadi <b>irisan persegi panjang</b> yang tipis, seperti roti tawar!" },
      { t: "video", title: "Rahasia Irisan Tipis", scenes: V_IRISAN },
      { t: "text", html: "<p>Setiap irisan berbentuk persegi panjang, jadi luasnya mudah: <b>lebar × tinggi</b>.</p><p>Lalu semua irisan kita <b>jumlahkan</b>. Makin banyak irisannya (makin tipis), makin tepat hasilnya.</p>" },
      { t: "widget", title: "Coba sendiri: Berapa banyak irisan?", make: wIrisan },
      { t: "formula", html: "∫ &nbsp;=&nbsp; jumlahkan semua irisan yang sangat tipis" },
      { t: "tip", html: "✏️ Simbol <b class='sym'>∫</b> dibaca <b>integral</b>. Bentuknya adalah huruf <b>S</b> yang ditarik memanjang. S singkatan dari <i>Sum</i> (bahasa Inggris) yang artinya <b>jumlah</b>." },
      { t: "check", q: "Simbol integral ∫ berasal dari huruf apa?", opts: ["Huruf I", "Huruf S", "Huruf F", "Huruf J"], a: 1, why: "∫ adalah huruf S yang ditarik panjang. S = Sum = menjumlahkan." },
    ] },
    { id: "i4", title: "Kecepatan Jadi Jarak", sub: "Luas di bawah grafik = jarak yang ditempuh", blocks: [
      { t: "say", html: "Integral tidak cuma untuk luas tanah. Integral juga bisa menghitung <b>jarak</b> perjalanan! Ayo ikut Dika bersepeda 🚲." },
      { t: "video", title: "Sepeda Dika", scenes: V_SEPEDA },
      { t: "text", html: "<p>Kalau Dika bersepeda <b>3 meter setiap detik</b> selama <b>10 detik</b>, jaraknya 3 × 10 = <b>30 meter</b>.</p><p>Di grafik kecepatan, 3 × 10 adalah <b>luas kotak</b> di bawah garis. Jadi: <span class='hl'>jarak = luas di bawah grafik kecepatan</span>.</p>" },
      { t: "widget", title: "Coba sendiri: Atur kecepatan Dika", make: wSepeda },
      { t: "check", q: "Sepeda melaju 4 meter setiap detik selama 5 detik. Berapa jarak yang ditempuh?", opts: ["9 meter", "20 meter", "45 meter", "1 meter"], a: 1, why: "4 × 5 = 20 meter. Itu sama dengan luas kotak di bawah grafik: tinggi 4, lebar 5." },
    ] },
    { id: "i5", title: "Mengisi Bak Mandi", sub: "Menjumlahkan sesuatu yang terus berubah", blocks: [
      { t: "say", html: "Pernah mengisi bak mandi? Air dari keran kadang deras, kadang pelan. Berapa liter air yang terkumpul? Integral jawabannya!" },
      { t: "video", title: "Air dari Keran", scenes: V_BAK },
      { t: "text", html: "<p>Grafik di bawah mencatat <b>besar aliran air</b> setiap saat (liter per menit).</p><p><b>Luas daerah di bawah grafik</b> = jumlah <b>air di bak</b>. Kalau keran dibuka besar, grafik naik dan bak cepat penuh.</p>" },
      { t: "widget", title: "Coba sendiri: Kamu yang pegang keran", make: wBak },
      { t: "check", q: "Keran mengalir 3 liter setiap menit selama 4 menit. Berapa liter air di bak?", opts: ["7 liter", "12 liter", "34 liter", "1 liter"], a: 1, why: "3 × 4 = 12 liter: luas kotak di bawah grafik (tinggi 3, lebar 4)." },
    ] },
    { id: "i6", title: "Cara Menghitung Integral", sub: "Rumus cepat dan cara menulisnya", blocks: [
      { t: "say", html: "Memotong ratusan irisan itu melelahkan. Untungnya ada <b>jurus cepat</b>! Ayo kita pelajari cara menulis dan menghitung integral." },
      { t: "video", title: "Jurus Cepat Integral", scenes: V_RUMUS },
      { t: "text", html: "<p><b>Cara membaca tulisan integral:</b></p><div class='formula' style='margin-bottom:10px'>∫<sub>0</sub><sup>4</sup> x dx = 8</div><ul><li><b>∫</b> → jumlahkan (integral)</li><li><b>0</b> di bawah → mulai dari 0 (awal)</li><li><b>4</b> di atas → sampai 4 (akhir)</li><li><b>x</b> → bentuk garisnya (y = x)</li><li><b>dx</b> → irisan yang sangat tipis</li></ul>" },
      { t: "text", html: "<p><b>Tiga jurus cepat</b> (dari 0 sampai <i>a</i>):</p><ol><li><b>Garis datar</b> setinggi c → persegi panjang → <b>c × a</b></li><li><b>Garis miring</b> y = x → segitiga → <b>a × a ÷ 2</b></li><li><b>Garis lengkung</b> y = x² → <b>a × a × a ÷ 3</b> <span class='chip'>jurus tingkat lanjut</span></li></ol>" },
      { t: "widget", title: "Coba sendiri: Bandingkan irisan dengan jurus cepat", make: wRumus },
      { t: "tip", html: "🧙 <b>Rahasia jurus lengkung:</b> para ilmuwan menemukan pola: <i>pangkatnya naik satu, lalu dibagi pangkat yang baru</i>. x¹ menjadi x² ÷ 2, dan x² menjadi x³ ÷ 3. Kamu bisa membuktikannya sendiri dengan irisan kuning di atas!" },
      { t: "widget", title: "Latihan: Hitung integralnya!", make: (L) => wLatihan(() => { if (progress.mark("i6-latihan")) toast("⭐ Bintang latihan didapat!"); }) },
      { t: "check", q: "Berapa hasil ∫₀⁶ x dx? (Petunjuk: segitiga, 6 × 6 ÷ 2)", opts: ["12", "18", "36", "6"], a: 1, why: "6 × 6 = 36, dibagi 2 = 18." },
    ] },
    { id: "i7", title: "Integral di Kehidupan", sub: "Siapa saja yang memakai integral?", blocks: [
      { t: "say", html: "Kamu sudah hebat! Sekarang lihat, ternyata integral dipakai di banyak tempat di sekitar kita." },
      { t: "video", title: "Integral di Sekitar Kita", scenes: V_KEHIDUPAN },
      { t: "apps", items: [
        ["🚗", "Mobil & GPS", "Menjumlahkan kecepatan setiap detik untuk mengetahui jarak perjalanan."],
        ["💧", "Meteran air PDAM", "Menjumlahkan aliran air menjadi jumlah liter yang dipakai sebulan."],
        ["🌾", "Luas sawah & danau", "Menghitung luas tanah yang bentuknya melengkung dari peta satelit."],
        ["🚀", "Roket & pesawat", "Menghitung bahan bakar yang terpakai dan jarak terbang."],
        ["❤️", "Kedokteran", "Menghitung banyaknya darah yang dipompa jantung."],
        ["☀️", "Listrik tenaga surya", "Menjumlahkan cahaya matahari sepanjang hari menjadi listrik."],
        ["🏗️", "Arsitek & bangunan", "Menghitung bahan untuk atap melengkung dan jembatan."],
        ["🎮", "Game & animasi", "Menghitung gerakan benda yang jatuh, melompat, dan memantul."],
      ] },
      { t: "tip", html: "🌟 <b>Ringkasan Pulau Integral:</b> integral = <b>menjumlahkan irisan-irisan yang sangat tipis</b>. Dengan integral kita bisa menghitung luas bentuk melengkung, jarak dari kecepatan, dan jumlah total dari sesuatu yang terus berubah." },
      { t: "check", q: "Mana yang BUKAN contoh pemakaian integral?", opts: ["Menghitung jarak dari kecepatan mobil", "Menghitung air yang mengalir ke bak", "Menghitung luas sawah melengkung", "Mengurutkan nama teman sesuai abjad"], a: 3, why: "Mengurutkan nama tidak memakai integral. Tiga lainnya menjumlahkan sesuatu yang terus berubah atau melengkung." },
    ] },
  ],
  quiz: [
    { q: "Luas persegi panjang 7 × 3 adalah…", opts: ["10", "21", "73", "4"], a: 1, why: "7 × 3 = 21 kotak." },
    { q: "Untuk menghitung luas bentuk melengkung, kita memotongnya menjadi…", opts: ["Irisan-irisan tipis", "Dua bagian besar saja", "Lingkaran-lingkaran", "Tidak bisa dihitung"], a: 0, why: "Bentuk melengkung dipotong menjadi irisan persegi panjang yang tipis, lalu dijumlahkan." },
    { q: "Supaya hasil perkiraan luas makin tepat, irisannya harus…", opts: ["Makin tebal", "Makin tipis", "Berwarna merah", "Sedikit saja"], a: 1, why: "Makin tipis irisan, makin sedikit celahnya, makin tepat hasilnya." },
    { q: "Simbol ∫ artinya…", opts: ["Kurangi", "Jumlahkan (Sum)", "Bagi dua", "Kalikan"], a: 1, why: "∫ adalah huruf S panjang: Sum = menjumlahkan." },
    { q: "Mobil melaju 10 meter tiap detik selama 6 detik. Jaraknya…", opts: ["16 meter", "60 meter", "4 meter", "106 meter"], a: 1, why: "10 × 6 = 60 meter: luas kotak di bawah grafik kecepatan." },
    { q: "Pada grafik aliran air, jumlah air di bak sama dengan…", opts: ["Tinggi grafik", "Luas daerah di bawah grafik", "Panjang garis", "Warna grafik"], a: 1, why: "Luas di bawah grafik aliran = jumlah air yang terkumpul." },
    { q: "Berapa ∫₀⁵ 3 dx? (garis datar setinggi 3, dari 0 sampai 5)", opts: ["8", "15", "35", "2"], a: 1, why: "Persegi panjang: 3 × 5 = 15." },
    { q: "Berapa ∫₀⁴ x dx? (segitiga)", opts: ["16", "4", "8", "2"], a: 2, why: "4 × 4 ÷ 2 = 8." },
  ],
};
