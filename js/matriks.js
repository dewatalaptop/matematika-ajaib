// Pulau Matriks: 7 pelajaran berurutan + kuis.
import { h, makeCanvas, clamp, lerp, rnd, toast, confetti, progress } from "./core.js";
import { kit, ease, seg, COL } from "./player.js";

const HL_R = "#ffe7a8", HL_C = "#cfe3ff", HL_X = "#ffd23f";

// ---------- VIDEO ----------
const V_MX_INTRO = (() => {
  const vals = [[4, 6, 2], [3, 5, 7]], rows = ["Bu Ani", "Pak Budi"], cols = ["🍬", "🍞", "🥛"];
  const table = (D, labelA, br, hlRow = -1, hlCol = -1) => {
    const m = D.matrix(560, 300, vals, { cell: 80, size: 42, bracket: `rgba(38,41,61,${br})`, hl: (i, j) => (i === hlRow && j === hlCol ? HL_X : i === hlRow ? HL_R : j === hlCol ? HL_C : "#fff"), cellStroke: COL.line });
    D.alpha(labelA, () => { rows.forEach((r, i) => D.text(r, m.x0 - 30, m.cell(i, 0).y, { size: 32, align: "right" })); cols.forEach((c, j) => D.text(c, m.cell(0, j).x, m.y0 - 40, { size: 44 })); });
    return m;
  };
  return [
    { say: "Selamat datang di Pulau Matriks! Tenang saja, matriks itu sebenarnya sangat sederhana.", draw(D, p, t) { D.bg("#f6f0ff"); D.owl(230, 470, 1.5 * ease.back(seg(p, 0, .3)), false, t); D.alpha(seg(p, .2, .5), () => { D.text("MATRIKS", 640, 200, { size: 96, color: COL.purple, stroke: 10 }); D.matrix(640, 360, [[1, 2], [3, 4]], { cell: 60 }); }); } },
    { say: "Bu Ani dan Pak Budi punya warung. Mereka mencatat jajanan yang terjual hari ini: permen, roti, dan susu.", draw(D, p, t) { D.bg("#fff7e8"); D.text("🏪", 260, 230, { size: 140 }); D.text("🏪", 700, 230, { size: 140 }); D.text("Bu Ani", 260, 360, { size: 40 }); D.text("Pak Budi", 700, 360, { size: 40 }); D.alpha(seg(p, .4, .8), () => D.text("🍬  🍞  🥛", 480, 460, { size: 60 })); } },
    { say: "Kalau catatannya ditulis berantakan seperti ini, kita jadi bingung membacanya.", draw(D, p, t) { D.bg("#fff7e8"); const msg = ["Ani: permen 4", "Budi susu 7!", "roti Ani 6", "Budi: permen 3", "susu Ani = 2", "roti Budi 5"]; msg.forEach((m, i) => D.text(m, 200 + (i % 3) * 280 + Math.sin(t * 2 + i) * 10, 150 + Math.floor(i / 3) * 200 + Math.cos(t * 1.5 + i) * 14, { size: 36, color: [COL.coral, COL.blue, COL.green][i % 3] })); D.alpha(seg(p, .5, .8), () => D.text("😵‍💫", 480, 470, { size: 70 })); } },
    { say: "Kita susun rapi dalam tabel. Baris untuk warung, kolom untuk jenis jajanan.", draw(D, p) { D.bg("#fff7e8"); D.alpha(ease.out(seg(p, 0, .4)), () => table(D, 1, 0)); } },
    { say: "Kalau labelnya kita ingat di kepala, lalu angkanya diberi kurung besar, jadilah sebuah matriks!", draw(D, p) { D.bg("#fff7e8"); table(D, 1 - seg(p, .1, .5), seg(p, .4, .7)); D.alpha(seg(p, .7, 1), () => D.text("Ini matriks! ✨", 560, 490, { size: 48, color: COL.purple })); } },
    { say: "Matriks ini punya dua baris dan tiga kolom. Kita sebut ukurannya, atau ordonya, dua kali tiga.", draw(D, p) { D.bg("#fff7e8"); const r = p < .5 ? Math.floor(seg(p, 0, .5) * 2.99) : -1, c = p >= .5 ? Math.floor(seg(p, .5, .95) * 2.99) : -1; table(D, 0, 1, r, c); D.text(p < .5 ? `baris ke-${r + 1}` : `kolom ke-${c + 1}`, 560, 470, { size: 44, color: p < .5 ? "#c28a00" : COL.blue }); D.alpha(seg(p, .9, 1), () => D.text("ordo 2 × 3", 560, 80, { size: 54, color: COL.purple })); } },
    { say: "Ingat ya: baris itu mendatar seperti barisan upacara. Kolom itu tegak seperti tiang bendera.", draw(D, p) { D.bg("#eaf7ff"); D.text("🧒🧒🧒🧒", 290, 230, { size: 64 }); D.arrow(140, 300, 440, 300, "#c28a00", 6); D.text("BARIS ↔ mendatar", 290, 360, { size: 38, color: "#c28a00" }); D.alpha(seg(p, .3, .6), () => { D.line([[700, 120], [700, 400]], COL.ink, 8); D.poly([[704, 125], [790, 150], [704, 175]], COL.coral); D.text("KOLOM ↕ tegak", 700, 450, { size: 38, color: COL.blue }); }); } },
  ];
})();

const V_ALAMAT = [
  { say: "Di bioskop, setiap kursi punya alamat: baris berapa dan nomor berapa.", draw(D, p, t) { D.bg("#2b2140"); D.rr(180, 40, 600, 70, 10, "#f5f5f5"); D.text("LAYAR", 480, 76, { size: 34, color: COL.ink }); for (let i = 0; i < 4; i++) for (let j = 0; j < 6; j++) { const on = i === 1 && j === 3 && p > .4; D.rr(230 + j * 85, 160 + i * 85, 70, 60, 14, on ? COL.yellow : "#c0392b"); } D.alpha(seg(p, .4, .7), () => D.text("baris 2, kursi 4", 480, 510, { size: 40, color: "#fff" })); } },
  { say: "Matriks juga begitu. Setiap angka punya alamat. Kita sebut barisnya dulu, baru kolomnya.", draw(D, p) { D.bg("#f6f0ff"); D.matrix(480, 270, [[8, 1, 6], [3, 5, 7], [4, 9, 2]], { cell: 90, size: 46 }); } },
  { say: "Angka di baris kedua, kolom ketiga adalah tujuh. Kita tulis a dua tiga sama dengan tujuh.", draw(D, p) {
    D.bg("#f6f0ff"); const r = p > .1 ? 1 : -1, c = p > .35 ? 2 : -1;
    D.matrix(400, 270, [[8, 1, 6], [3, 5, 7], [4, 9, 2]], { cell: 90, size: 46, hl: (i, j) => (i === r && j === c ? HL_X : i === r ? HL_R : j === c ? HL_C : "#fff") });
    D.alpha(seg(p, .1, .3), () => D.text("baris 2 →", 130, 270, { size: 30, color: "#c28a00" })); D.alpha(seg(p, .35, .55), () => D.text("kolom 3 ↓", 520, 90, { size: 30, color: COL.blue }));
    D.alpha(seg(p, .6, .85), () => D.text("a₂₃ = 7", 780, 270, { size: 64, color: COL.purple }));
  } },
  { say: "Cara mudah mengingatnya: B dulu baru K. Baris dulu, baru Kolom. Sama seperti urutan abjad, B datang sebelum K!", draw(D, p) { D.bg("#fff7e8"); D.text("B", 340, 240, { size: 180, color: "#c28a00" }); D.text("→", 480, 240, { size: 120 }); D.text("K", 620, 240, { size: 180, color: COL.blue }); D.alpha(seg(p, .3, .6), () => { D.text("Baris", 340, 380, { size: 48, color: "#c28a00" }); D.text("Kolom", 620, 380, { size: 48, color: COL.blue }); }); } },
];

const V_JUMLAH = (() => {
  const A = [[5, 3], [2, 4]], B = [[1, 2], [6, 3]];
  const labels = (D, m) => { D.text("🍫", m.cell(0, 0).x, m.y0 - 34, { size: 34 }); D.text("🧀", m.cell(0, 1).x, m.y0 - 34, { size: 34 }); };
  return [
    { say: "Toko kue mencatat stok kue cokelat dan kue keju di dua rak.", draw(D, p) { D.bg("#fff7e8"); const m = D.matrix(480, 280, A, { cell: 90, size: 48 }); labels(D, m); D.text("Rak 1", m.x0 - 30, m.cell(0, 0).y, { size: 30, align: "right" }); D.text("Rak 2", m.x0 - 30, m.cell(1, 0).y, { size: 30, align: "right" }); D.text("Stok pagi", 480, 470, { size: 40, color: COL.purple }); } },
    { say: "Siang hari datang kiriman kue baru dari dapur.", draw(D, p) { D.bg("#fff7e8"); D.matrix(250, 280, A, { cell: 80, size: 42 }); D.alpha(seg(p, .1, .5), () => { D.text("+", 480, 280, { size: 80 }); D.matrix(700, 280, B, { cell: 80, size: 42, hl: () => "#e3f6ea" }); D.text("kiriman 🚚", 700, 450, { size: 36, color: COL.green }); }); } },
    { say: "Untuk tahu stok sekarang, kita jumlahkan angka yang posisinya sama. Lima tambah satu sama dengan enam, tiga tambah dua sama dengan lima, dan seterusnya.", draw(D, p) {
      D.bg("#fff7e8"); const k = Math.floor(seg(p, .05, .95) * 4.99), cur = [Math.floor(Math.min(k, 3) / 2), Math.min(k, 3) % 2];
      const hl = (i, j) => (i === cur[0] && j === cur[1] && k < 4 ? HL_X : "#fff");
      D.matrix(170, 260, A, { cell: 64, size: 34, hl }); D.text("+", 320, 260, { size: 60 }); D.matrix(470, 260, B, { cell: 64, size: 34, hl }); D.text("=", 620, 260, { size: 60 });
      const R = A.map((r, i) => r.map((v, j) => (i * 2 + j < k ? v + B[i][j] : ""))); D.matrix(780, 260, R, { cell: 64, size: 34, hl, color: () => COL.green });
      if (k < 4) D.text(`${A[cur[0]][cur[1]]} + ${B[cur[0]][cur[1]]} = ${A[cur[0]][cur[1]] + B[cur[0]][cur[1]]}`, 480, 440, { size: 54, color: COL.purple });
    } },
    { say: "Ingat dua aturannya: hanya angka di tempat yang sama yang dijumlahkan, dan ukuran kedua matriks harus sama.", draw(D, p) { D.bg("#f6f0ff"); D.text("✅ posisi sama + posisi sama", 480, 200, { size: 46, color: COL.green }); D.alpha(seg(p, .3, .6), () => D.text("✅ ukuran (ordo) harus sama", 480, 300, { size: 46, color: COL.green })); } },
  ];
})();

const V_SKALAR = [
  { say: "Ini resep untuk membuat satu kue: tepung dua gelas, gula satu gelas, telur tiga butir, dan susu dua gelas.", draw(D, p) { D.bg("#fff7e8"); const m = D.matrix(560, 280, [[2, 1], [3, 2]], { cell: 90, size: 48 }); [["🌾 tepung", 0, 0], ["🍚 gula", 0, 1], ["🥚 telur", 1, 0], ["🥛 susu", 1, 1]].forEach(([l, i, j]) => D.text(l, j ? m.x0 + m.w + 40 : m.x0 - 40, m.cell(i, j).y, { size: 30, align: j ? "left" : "right" })); D.text("🎂 × 1", 560, 470, { size: 44 }); } },
  { say: "Kalau ingin membuat tiga kue, semua bahan harus dikali tiga.", draw(D, p) { D.bg("#fff7e8"); D.text("3 ×", 300, 280, { size: 80, color: COL.coral }); D.matrix(500, 280, [[2, 1], [3, 2]], { cell: 90, size: 48 }); D.alpha(seg(p, .3, .6), () => D.text("🎂🎂🎂", 500, 470, { size: 56 })); } },
  { say: "Dua kali tiga sama dengan enam. Satu kali tiga sama dengan tiga. Semua isi matriks dikali tiga.", draw(D, p) {
    D.bg("#fff7e8"); const k = Math.floor(seg(p, .05, .9) * 4.99), base = [[2, 1], [3, 2]];
    D.text("3 ×", 150, 280, { size: 60, color: COL.coral }); D.matrix(320, 280, base, { cell: 80, size: 42, hl: (i, j) => (i * 2 + j === k ? HL_X : "#fff") }); D.text("=", 500, 280, { size: 60 });
    D.matrix(680, 280, base.map((r, i) => r.map((v, j) => (i * 2 + j < k ? v * 3 : ""))), { cell: 80, size: 42, color: () => COL.purple });
    if (k < 4) { const v = base[Math.floor(k / 2)][k % 2]; D.text(`${v} × 3 = ${v * 3}`, 480, 470, { size: 50, color: COL.purple }); }
  } },
  { say: "Ini namanya perkalian skalar: satu angka mengalikan semua isi matriks. Mudah, kan?", draw(D, p, t) { D.bg("#f6f0ff"); D.owl(220, 470, 1.3, true, t); D.text("k × matriks", 620, 220, { size: 64, color: COL.purple }); D.text("= semua isi dikali k", 620, 320, { size: 44 }); } },
];

const V_KALI = (() => {
  const A = [[2, 3], [1, 4]], P = [[5], [2]];
  const scene = (D, row, step, showR) => {
    const hlA = (i) => (i === row ? HL_R : "#fff"), m = D.matrix(250, 250, A, { cell: 76, size: 40, hl: (i, j) => hlA(i) });
    D.text("Ani", m.x0 - 24, m.cell(0, 0).y, { size: 28, align: "right" }); D.text("Budi", m.x0 - 24, m.cell(1, 0).y, { size: 28, align: "right" });
    D.text("🍎", m.cell(0, 0).x, m.y0 - 32, { size: 32 }); D.text("🍞", m.cell(0, 1).x, m.y0 - 32, { size: 32 });
    D.text("×", 430, 250, { size: 56 }); const q = D.matrix(540, 250, P, { cell: 76, size: 40, hl: () => (row >= 0 ? HL_C : "#fff") });
    D.text("harga", 540, q.y0 - 32, { size: 26 }); D.text("=", 650, 250, { size: 56 });
    const R = [[showR > 0 ? 16 : ""], [showR > 1 ? 13 : ""]]; D.matrix(770, 250, R, { cell: 76, size: 40, color: () => COL.green, hl: (i) => (i === row ? "#e3f6ea" : "#fff") }); D.text("total", 770, q.y0 - 32, { size: 26 });
  };
  return [
    { say: "Ani membeli dua apel dan tiga roti. Budi membeli satu apel dan empat roti.", draw(D, p) { D.bg("#fff7e8"); D.text("Ani:  🍎🍎  🍞🍞🍞", 480, 200, { size: 54 }); D.alpha(seg(p, .4, .7), () => D.text("Budi:  🍎  🍞🍞🍞🍞", 480, 330, { size: 54 })); } },
    { say: "Harga satu apel lima ribu rupiah, dan harga satu roti dua ribu rupiah. Berapa yang harus dibayar masing-masing?", draw(D, p) { D.bg("#fff7e8"); D.text("🍎 = 5 ribu", 480, 200, { size: 60 }); D.text("🍞 = 2 ribu", 480, 300, { size: 60 }); D.alpha(seg(p, .5, .8), () => D.text("Bayar berapa? 🤔", 480, 430, { size: 48, color: COL.purple })); } },
    { say: "Kita tulis belanjaan sebagai matriks, dan harga sebagai matriks juga.", draw(D, p) { D.bg("#fff7e8"); scene(D, -1, 0, 0); } },
    { say: "Untuk Ani, ambil baris Ani lalu pasangkan dengan kolom harga. Dua kali lima sama dengan sepuluh, ditambah tiga kali dua sama dengan enam. Totalnya enam belas ribu!", draw(D, p) { D.bg("#fff7e8"); scene(D, 0, 0, p > .85 ? 1 : 0); D.text(p < .3 ? "2 × 5 = 10" : p < .6 ? "2 × 5  +  3 × 2" : "10 + 6 = 16 ribu", 480, 450, { size: 52, color: COL.purple }); } },
    { say: "Untuk Budi: satu kali lima sama dengan lima, ditambah empat kali dua sama dengan delapan. Totalnya tiga belas ribu.", draw(D, p) { D.bg("#fff7e8"); scene(D, 1, 0, p > .85 ? 2 : 1); D.text(p < .5 ? "1 × 5  +  4 × 2" : "5 + 8 = 13 ribu", 480, 450, { size: 52, color: COL.purple }); } },
    { say: "Jurusnya: baris kali kolom. Pasangkan, kalikan, lalu jumlahkan!", draw(D, p, t) { D.bg("#f6f0ff"); D.owl(200, 470, 1.3, true, t); D.text("Baris × Kolom", 620, 160, { size: 64, color: COL.purple }); ["1. Pasangkan", "2. Kalikan", "3. Jumlahkan"].forEach((s, i) => D.alpha(seg(p, .15 + i * .2, .35 + i * .2), () => D.text(s, 620, 270 + i * 70, { size: 46 }))); } },
  ];
})();

const HOUSE = [[-2, 0], [2, 0], [2, 3], [1.4, 3.6], [1.4, 4.6], [0.8, 4.6], [0.8, 4.2], [0, 5], [-2, 3]];   // rumah dengan cerobong (tidak simetris, supaya cermin terlihat)
const ROOF = 7;
function drawShape(D, pts, cx, cy, s, fill, stroke) { D.poly(pts.map(([x, y]) => [cx + x * s, cy - y * s]), fill, stroke, 4); }
const apply = (M, pts) => pts.map(([x, y]) => [M[0][0] * x + M[0][1] * y, M[1][0] * x + M[1][1] * y]);
const V_GERAK = (() => {
  const OY = 360, S = 30;   // titik (0,0) dan skala; rumah 2× tetap muat di layar
  const plane = (D) => { D.bg("#fdfcff"); D.grid(90, 30, 26, 16, 30, "rgba(38,41,61,.08)", 1); D.line([[480, 30], [480, 510]], "rgba(38,41,61,.4)", 3); D.line([[90, OY], [870, OY]], "rgba(38,41,61,.4)", 3); };
  const show = (D, M, p) => { const k = ease.inOut(seg(p, .2, .7)), I = [[1, 0], [0, 1]], Mk = I.map((r, i) => r.map((v, j) => lerp(v, M[i][j], k))); drawShape(D, HOUSE, 480, OY, S, "rgba(142,92,247,.15)", "rgba(142,92,247,.4)"); drawShape(D, apply(Mk, HOUSE), 480, OY, S, "rgba(255,159,28,.6)", COL.ink); D.matrix(800, 110, M.map((r) => r.map((v) => +v.toFixed(1))), { cell: 46, size: 24 }); };
  return [
    { say: "Di dalam game, karakter bisa membesar, berputar, dan bercermin. Rahasianya adalah matriks!", draw(D, p, t) { plane(D); const a = t * 1.2, s = 1 + .3 * Math.sin(t * 2); drawShape(D, apply([[Math.cos(a) * s, -Math.sin(a) * s], [Math.sin(a) * s, Math.cos(a) * s]], HOUSE), 480, OY, S, "rgba(255,159,28,.7)", COL.ink); D.text("🎮", 820, 450, { size: 80 }); } },
    { say: "Setiap titik gambar punya alamat, yaitu x dan y. Seperti alamat rumah di peta.", draw(D, p) { plane(D); drawShape(D, HOUSE, 480, OY, S, "rgba(255,159,28,.6)", COL.ink); [0, 1, 2, 7, 8].map((i) => [HOUSE[i], i]).forEach(([[x, y], i], n) => D.alpha(seg(p, n * .12, n * .12 + .2), () => { D.circ(480 + x * S, OY - y * S, 9, COL.purple); D.text(`(${x},${y})`, 480 + x * S + (x >= 0 ? 44 : -44), OY - y * S - 16, { size: 22, color: COL.purple }); })); } },
    { say: "Matriks perbesar membuat semua titik menjauh dua kali lipat. Gambarnya jadi dua kali lebih besar.", draw(D, p) { plane(D); show(D, [[2, 0], [0, 2]], p); D.text("Perbesar 2×", 240, 80, { size: 40, color: COL.purple }); } },
    { say: "Matriks putar membuat gambar berputar seperempat lingkaran.", draw(D, p) { plane(D); show(D, [[0, -1], [1, 0]], p); D.text("Putar 90°", 240, 80, { size: 40, color: COL.purple }); } },
    { say: "Matriks cermin membuat gambar terbalik, seperti bayangan di kaca.", draw(D, p) { plane(D); show(D, [[-1, 0], [0, 1]], p); D.text("Cermin 🪞", 240, 80, { size: 40, color: COL.purple }); } },
    { say: "Komputer menghitung ini jutaan kali setiap detik. Karena itulah gambar di game bisa bergerak dengan mulus.", draw(D, p, t) { plane(D); for (let k = 0; k < 6; k++) { const a = t + k; drawShape(D, apply([[Math.cos(a) * .5, -Math.sin(a) * .5], [Math.sin(a) * .5, Math.cos(a) * .5]], HOUSE), 180 + k * 125, 270 + Math.sin(t * 2 + k) * 60, 30, ["#ff9f1c", "#8e5cf7", "#2ec4b6", "#ff6b6b", "#3a86ff", "#ffd23f"][k], COL.ink); } } },
  ];
})();

const SMILE = ["0011111100", "0100000010", "1001001001", "1000000001", "1010000101", "1001111001", "0100000010", "0011111100"].map((r) => [...r].map(Number));
const V_PIKSEL = [
  { say: "Coba perbesar sebuah foto di HP berkali-kali. Lama-lama akan terlihat kotak-kotak kecil.", draw(D, p) { D.bg("#fdfcff"); const s = lerp(8, 48, ease.inOut(seg(p, .1, .9))); const w = 10 * s, hh = 8 * s; SMILE.forEach((r, i) => r.forEach((v, j) => D.rr(480 - w / 2 + j * s, 270 - hh / 2 + i * s, s - (s > 20 ? 2 : 0), s - (s > 20 ? 2 : 0), s > 20 ? 4 : 0, v ? "#26293d" : "#ffd23f"))); D.text("🔍", 840, 90, { size: 70 }); } },
  { say: "Kotak-kotak kecil itu namanya piksel. Setiap gambar di layar tersusun dari piksel.", draw(D, p) { D.bg("#fdfcff"); const s = 44; SMILE.forEach((r, i) => r.forEach((v, j) => D.rr(260 + j * s, 100 + i * s, s - 3, s - 3, 5, v ? "#26293d" : "#ffd23f"))); D.text("piksel", 760, 270, { size: 50, color: COL.purple }); D.arrow(740, 300, 665, 330, COL.purple, 5); } },
  { say: "Setiap piksel disimpan sebagai angka. Angka satu untuk hitam, dan angka nol untuk kuning.", draw(D, p) { D.bg("#fdfcff"); const s = 44, k = seg(p, .1, .7); SMILE.forEach((r, i) => r.forEach((v, j) => { D.rr(260 + j * s, 100 + i * s, s - 3, s - 3, 5, v ? `rgba(38,41,61,${1 - k * .85})` : `rgba(255,210,63,${1 - k * .7})`); D.alpha(k, () => D.text(String(v), 260 + j * s + s / 2 - 1, 100 + i * s + s / 2, { size: 26, color: v ? COL.ink : "#b38b00" })); })); } },
  { say: "Jadi sebuah gambar sebenarnya adalah matriks angka yang sangat besar! Foto di HP punya jutaan angka seperti ini.", draw(D, p) { D.bg("#fdfcff"); D.matrix(480, 260, SMILE.slice(1, 7).map((r) => r.slice(1, 9)), { cell: 44, gap: 4, size: 26 }); D.alpha(seg(p, .4, .7), () => D.text("📱 = jutaan angka", 480, 480, { size: 46, color: COL.purple })); } },
  { say: "Filter foto bekerja dengan mengubah angka-angka di dalam matriks. Misalnya, membalik semua angka membuat warnanya terbalik.", draw(D, p) { D.bg("#fdfcff"); const s = 36, inv = p > .45; [0, 1].forEach((side) => SMILE.forEach((r, i) => r.forEach((v, j) => { const vv = side && inv ? 1 - v : v; D.rr(110 + side * 420 + j * s, 120 + i * s, s - 3, s - 3, 4, vv ? "#26293d" : "#ffd23f"); }))); D.text("asli", 290, 440, { size: 36 }); D.text(inv ? "filter: 1 − angka" : "…", 710, 440, { size: 36, color: COL.purple }); } },
];

// ---------- ALAT BANTU DOM ----------
function mxEl(vals, o = {}) {
  const R = vals.length, C = vals[0].length; const cells = [];
  const el = h("div", { class: "mx" + (o.clickable ? " clickable" : ""), style: { gridTemplateColumns: `repeat(${C}, auto)` }, role: "grid" });
  for (let i = 0; i < R; i++) { cells.push([]); for (let j = 0; j < C; j++) { const c = h("div", { class: "c", role: "gridcell" }, o.cell ? o.cell(i, j, vals[i][j]) : String(vals[i][j])); cells[i].push(c); el.append(c); } }
  return { el, cells, set(i, j, v) { cells[i][j].textContent = v; }, clear() { cells.flat().forEach((c) => c.classList.remove("row-hl", "col-hl", "both", "pick", "wrong")); } };
}
const box = (...kids) => h("div", { style: { textAlign: "center" } }, ...kids);
function slider(label, min, max, step, val, on) {
  const out = h("output", {}, val);
  const inp = h("input", { type: "range", min, max, step, value: val, "aria-label": label, oninput: (e) => { out.textContent = e.target.value; on(+e.target.value); } });
  return h("div", { class: "slider" }, h("label", {}, label), inp, out);
}

function wTabel() {
  const vals = [[4, 6, 2], [3, 5, 7]];
  const tbl = h("table", { class: "table-shop" }, h("tr", {}, h("th"), ...["🍬 Permen", "🍞 Roti", "🥛 Susu"].map((x) => h("th", {}, x))),
    ...vals.map((r, i) => h("tr", {}, h("th", { style: { textAlign: "right" } }, ["Bu Ani", "Pak Budi"][i]), ...r.map((v) => h("td", {}, String(v))))));
  const wrap = h("div", { style: { display: "flex", justifyContent: "center", position: "relative", padding: "8px 0" } }, tbl);
  let asMx = false; const mx = mxEl(vals);
  const btn = h("button", { class: "btn", onclick: () => { asMx = !asMx; wrap.replaceChildren(asMx ? mx.el : tbl); btn.textContent = asMx ? "↩ Kembali ke tabel" : "✨ Ubah jadi matriks"; ordoTxt.style.opacity = asMx ? 1 : 0; } }, "✨ Ubah jadi matriks");
  const ordoTxt = h("p", { class: "center", style: { opacity: 0, transition: "opacity .4s", fontWeight: 800, margin: "6px 0 0" } }, "Ordo 2 × 3 → 2 baris, 3 kolom");
  // pembuat ordo
  let R = 2, C = 3; const build = h("div", { style: { display: "flex", justifyContent: "center", minHeight: "120px" } }), ord = h("div", { class: "formula" });
  const upd = () => { const v = Array.from({ length: R }, (_, i) => Array.from({ length: C }, (_, j) => (i * 3 + j * 7 + 1) % 10)); const m = mxEl(v); m.cells.forEach((row) => row[0].classList.add("row-hl")); m.cells[0].forEach((c) => c.classList.add("col-hl")); m.cells[0][0].classList.replace("row-hl", "both"); build.replaceChildren(m.el); ord.innerHTML = `Ordo <span class="hl">${R} × ${C}</span> = ${R} baris, ${C} kolom, isi ${R * C} angka`; };
  upd();
  return h("div", { class: "widget" }, wrap, ordoTxt, h("div", { class: "row", style: { justifyContent: "center", marginTop: "10px" } }, btn),
    h("hr", { style: { border: 0, borderTop: "2px dashed var(--line)", margin: "18px 0" } }),
    h("h3", { class: "center" }, "🧱 Pembuat matriks"), build, h("div", { class: "ctrls" }, slider("Banyak baris", 1, 4, 1, R, (v) => { R = v; upd(); }), slider("Banyak kolom", 1, 5, 1, C, (v) => { C = v; upd(); }), ord),
    h("p", { class: "muted center", style: { margin: 0 } }, "🟨 Kuning = baris pertama (mendatar) · 🟦 Biru = kolom pertama (tegak)"));
}

function wAlamat(onWin) {
  let vals, target, round = 0, score = 0; const N = 6;
  const grid = h("div", { style: { display: "flex", justifyContent: "center", margin: "6px 0" } }), prompt = h("div", { class: "formula" }), fb = h("div", { class: "feedback" }), sc = h("b", {}, "0");
  const newRound = () => {
    vals = Array.from({ length: 3 }, () => Array.from({ length: 4 }, () => rnd(1, 9))); target = [rnd(0, 2), rnd(0, 3)];
    prompt.innerHTML = `Klik angka di <span style="color:#c28a00">baris ${target[0] + 1}</span>, <span style="color:#2a6fd6">kolom ${target[1] + 1}</span> <small class="muted">(a<sub>${target[0] + 1}${target[1] + 1}</sub>)</small>`;
    const m = mxEl(vals, { clickable: true, cell: (i, j, v) => h("button", { "aria-label": `baris ${i + 1} kolom ${j + 1}`, onclick: () => pick(m, i, j) }, String(v)) });
    grid.replaceChildren(m.el); fb.className = "feedback";
  };
  const pick = (m, i, j) => {
    if (round >= N) return; const ok = i === target[0] && j === target[1]; m.clear();
    m.cells[target[0]].forEach((c) => c.classList.add("row-hl")); m.cells.forEach((r) => r[target[1]].classList.add("col-hl"));
    m.cells[target[0]][target[1]].classList.add(ok ? "pick" : "both"); if (!ok) m.cells[i][j].classList.add("wrong");
    round++; if (ok) score++; sc.textContent = `${score} / ${round}`;
    fb.className = "feedback show " + (ok ? "good" : "bad");
    fb.textContent = ok ? `🎉 Tepat! a${target[0] + 1}${target[1] + 1} = ${vals[target[0]][target[1]]}` : `Hampir! Ingat B dulu baru K: baris ${target[0] + 1} (mendatar 🟨), lalu kolom ${target[1] + 1} (tegak 🟦). Jawabannya ${vals[target[0]][target[1]]}.`;
    if (round < N) setTimeout(newRound, 1500); else { setTimeout(() => { fb.textContent = `Permainan selesai! Skor kamu ${score} dari ${N}. ` + (score >= 5 ? "Hebat sekali! 🏆" : "Coba lagi ya, pasti bisa!"); if (score >= 5) { confetti(); onWin && onWin(); } }, 1200); }
  };
  newRound();
  return h("div", { class: "widget" }, prompt, grid, fb, h("div", { class: "row", style: { justifyContent: "space-between", marginTop: "10px" } }, h("span", {}, "Skor: ", sc), h("button", { class: "btn white small", onclick: () => { round = 0; score = 0; sc.textContent = "0"; newRound(); } }, "🔄 Main lagi")));
}

function stepperMx(vals, onChange, color) {
  const m = mxEl(vals, { cell: (i, j, v) => {
    const inp = h("input", { class: "numin", type: "number", min: 0, max: 20, value: v, "aria-label": `baris ${i + 1} kolom ${j + 1}`, style: { width: "2.8em", border: 0, background: "transparent", minHeight: "40px", color: color || "inherit" },
      oninput: (e) => { vals[i][j] = clamp(Math.round(+e.target.value || 0), 0, 99); onChange(); } });
    return inp;
  } });
  return m;
}
function wJumlah(onWin) {
  const A = [[5, 3], [2, 4]], B = [[1, 2], [6, 3]];
  const R = mxEl([[0, 0], [0, 0]]); const line = h("div", { class: "calc-line" }, "Arahkan atau sentuh kotak hasil untuk melihat asalnya.");
  const ma = stepperMx(A, () => upd()), mb = stepperMx(B, () => upd());
  const upd = () => { for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) R.set(i, j, A[i][j] + B[i][j]); };
  const show = (i, j) => { [ma, mb, R].forEach((m) => m.clear()); [ma, mb, R].forEach((m) => m.cells[i][j].classList.add("both")); line.innerHTML = `<span class="a">${A[i][j]}</span> + <span class="b">${B[i][j]}</span> = <span class="r">${A[i][j] + B[i][j]}</span>`; };
  R.cells.forEach((row, i) => row.forEach((c, j) => { c.tabIndex = 0; c.addEventListener("pointerenter", () => show(i, j)); c.addEventListener("click", () => show(i, j)); c.addEventListener("focus", () => show(i, j)); }));
  upd();
  // latihan
  let P, Q; const pr = h("div", { class: "eq" }), fb = h("div", { class: "feedback" }); let ins = [];
  const newQ = () => { P = [[rnd(1, 9), rnd(1, 9)], [rnd(1, 9), rnd(1, 9)]]; Q = [[rnd(1, 9), rnd(1, 9)], [rnd(1, 9), rnd(1, 9)]]; ins = [];
    const ans = mxEl([[0, 0], [0, 0]], { cell: (i, j) => { const x = h("input", { class: "numin", inputmode: "numeric", "aria-label": `hasil baris ${i + 1} kolom ${j + 1}`, style: { width: "2.6em" } }); ins.push([x, P[i][j] + Q[i][j]]); return x; } });
    pr.replaceChildren(mxEl(P).el, "+", mxEl(Q).el, "=", ans.el); fb.className = "feedback"; };
  const chk = () => { let all = true; for (const [x, v] of ins) { const ok = +x.value === v && x.value !== ""; x.className = "numin " + (ok ? "ok" : "bad"); all = all && ok; }
    fb.className = "feedback show " + (all ? "good" : "bad"); fb.textContent = all ? "🎉 Semua benar! Kamu jago menjumlahkan matriks." : "Ada yang belum tepat (kotak merah). Jumlahkan angka di posisi yang sama ya!"; if (all) { confetti(); onWin && onWin(); } };
  newQ();
  return h("div", { class: "widget" },
    h("div", { class: "eq" }, box(ma.el, h("span", { class: "mx-label" }, "Stok pagi")), "+", box(mb.el, h("span", { class: "mx-label" }, "Kiriman")), "=", box(R.el, h("span", { class: "mx-label" }, "Stok sekarang"))),
    line, h("p", { class: "muted center", style: { margin: 0 } }, "✏️ Kamu boleh mengganti angka di matriks kiri, hasilnya berubah otomatis."),
    h("hr", { style: { border: 0, borderTop: "2px dashed var(--line)", margin: "18px 0" } }), h("h3", { class: "center" }, "🎯 Latihan: isi hasilnya!"), pr,
    h("div", { class: "row", style: { justifyContent: "center", marginTop: "12px" } }, h("button", { class: "btn", onclick: chk }, "Periksa"), h("button", { class: "btn white small", onclick: newQ }, "Soal lain")), fb);
}

function wSkalar() {
  const base = [[2, 1], [3, 2]]; let k = 2;
  const res = mxEl(base); const cakes = h("div", { class: "center", style: { fontSize: "2rem", minHeight: "1.6em" } }), kOut = h("span", { class: "big-num" });
  const lbl = (txt, m) => box(m.el, h("span", { class: "mx-label" }, txt));
  const upd = () => { base.forEach((r, i) => r.forEach((v, j) => res.set(i, j, v * k))); cakes.textContent = "🎂".repeat(k); kOut.textContent = k + " ×"; };
  upd();
  return h("div", { class: "widget" }, cakes,
    h("div", { class: "eq" }, kOut, lbl("resep 1 kue", mxEl(base)), "=", lbl(`resep untuk kue`, res)),
    h("p", { class: "center muted" }, "Urutan bahan: [ 🌾 tepung, 🍚 gula ] di baris atas, [ 🥚 telur, 🥛 susu ] di baris bawah"),
    h("div", { class: "ctrls" }, slider("Mau buat berapa kue?", 1, 6, 1, k, (v) => { k = v; upd(); })));
}

function wKali(onWin) {
  let A = [[2, 3], [1, 4]], P = [[5], [2]], step = 0;
  const area = h("div"), line = h("div", { class: "calc-line" }), info = h("p", { class: "center muted", style: { margin: "4px 0" } });
  const steps = () => [ // [baris, tahap]
    { r: 0, k: 1, txt: () => `<span class="a">${A[0][0]}</span> × <span class="b">${P[0][0]}</span> = ${A[0][0] * P[0][0]}` },
    { r: 0, k: 2, txt: () => `<span class="a">${A[0][0]}</span> × <span class="b">${P[0][0]}</span> + <span class="a">${A[0][1]}</span> × <span class="b">${P[1][0]}</span> = ${A[0][0] * P[0][0]} + ${A[0][1] * P[1][0]}` },
    { r: 0, k: 3, txt: () => `Total Ani = <span class="r">${A[0][0] * P[0][0] + A[0][1] * P[1][0]} ribu</span>` },
    { r: 1, k: 2, txt: () => `<span class="a">${A[1][0]}</span> × <span class="b">${P[0][0]}</span> + <span class="a">${A[1][1]}</span> × <span class="b">${P[1][0]}</span> = ${A[1][0] * P[0][0]} + ${A[1][1] * P[1][0]}` },
    { r: 1, k: 3, txt: () => `Total Budi = <span class="r">${A[1][0] * P[0][0] + A[1][1] * P[1][0]} ribu</span>` },
  ];
  const render = () => {
    const S = steps(), cur = step > 0 ? S[step - 1] : null; const tot = (i) => A[i][0] * P[0][0] + A[i][1] * P[1][0];
    const ma = mxEl(A), mp = mxEl(P), mr = mxEl([[step >= 3 ? tot(0) : "?"], [step >= 5 ? tot(1) : "?"]]);
    if (cur) { ma.cells[cur.r].forEach((c) => c.classList.add("row-hl")); mp.cells.forEach((r) => r[0].classList.add("col-hl")); if (cur.k === 1) { ma.cells[cur.r][0].classList.add("both"); mp.cells[0][0].classList.add("both"); } mr.cells[cur.r][0].classList.add(cur.k === 3 ? "pick" : "both"); }
    area.replaceChildren(h("div", { class: "eq" },
      box(h("div", { style: { display: "flex", alignItems: "center", gap: "6px" } }, h("div", { style: { display: "grid", gap: "6px", fontSize: "1rem", fontFamily: "var(--body)", textAlign: "right" } }, h("span", { style: { lineHeight: "52px" } }, "Ani"), h("span", { style: { lineHeight: "52px" } }, "Budi")), ma.el), h("span", { class: "mx-label" }, "🍎 apel · 🍞 roti")),
      "×", box(mp.el, h("span", { class: "mx-label" }, "harga (ribu)")), "=", box(mr.el, h("span", { class: "mx-label" }, "total bayar"))));
    line.innerHTML = cur ? cur.txt() : "Tekan <b>Langkah berikutnya</b> untuk mulai menghitung.";
    info.textContent = cur ? (cur.k === 3 ? "✅ Jumlahkan hasil perkaliannya." : "Pasangkan angka di baris (kuning) dengan angka di kolom (biru), lalu kalikan.") : "Baris belanjaan × kolom harga";
    nextB.textContent = step >= 5 ? "🔄 Ulangi" : "Langkah berikutnya ▶";
  };
  const nextB = h("button", { class: "btn", onclick: () => { step = step >= 5 ? 0 : step + 1; render(); if (step === 5) toast("Hebat! Kamu sudah mengalikan matriks 🎉"); } });
  const shuffle = h("button", { class: "btn white small", onclick: () => { A = [[rnd(1, 5), rnd(1, 5)], [rnd(1, 5), rnd(1, 5)]]; P = [[rnd(2, 9)], [rnd(1, 5)]]; step = 0; render(); } }, "🎲 Acak angka");
  render();
  // latihan
  let X, Y; const pr = h("div", { class: "eq" }), fb = h("div", { class: "feedback" }); let ins = [];
  const newQ = () => { X = [[rnd(1, 5), rnd(1, 4)], [rnd(1, 4), rnd(1, 5)]]; Y = [[rnd(1, 5)], [rnd(1, 5)]]; ins = [];
    const ans = mxEl([[0], [0]], { cell: (i) => { const x = h("input", { class: "numin", inputmode: "numeric", "aria-label": `hasil baris ${i + 1}`, style: { width: "2.8em" } }); ins.push([x, X[i][0] * Y[0][0] + X[i][1] * Y[1][0]]); return x; } });
    pr.replaceChildren(mxEl(X).el, "×", mxEl(Y).el, "=", ans.el); fb.className = "feedback"; };
  const chk = () => { let all = true; for (const [x, v] of ins) { const ok = x.value !== "" && +x.value === v; x.className = "numin " + (ok ? "ok" : "bad"); all = all && ok; }
    fb.className = "feedback show " + (all ? "good" : "bad");
    fb.innerHTML = all ? "🎉 Benar semua! Kamu sudah menguasai jurus baris × kolom." : `Petunjuk baris 1: ${X[0][0]}×${Y[0][0]} + ${X[0][1]}×${Y[1][0]}. Baris 2: ${X[1][0]}×${Y[0][0]} + ${X[1][1]}×${Y[1][0]}.`;
    if (all) { confetti(); onWin && onWin(); } };
  newQ();
  return h("div", { class: "widget" }, area, line, info, h("div", { class: "row", style: { justifyContent: "center" } }, nextB, shuffle),
    h("hr", { style: { border: 0, borderTop: "2px dashed var(--line)", margin: "18px 0" } }), h("h3", { class: "center" }, "🎯 Latihan: baris × kolom"), pr,
    h("div", { class: "row", style: { justifyContent: "center", marginTop: "12px" } }, h("button", { class: "btn", onclick: chk }, "Periksa"), h("button", { class: "btn white small", onclick: newQ }, "Soal lain")), fb);
}

function wTransform() {
  let M = [[1, 0], [0, 1]], from = M, k = 1, raf = 0, sel = ROOF;
  const PRE = [["🏠 Asli", [[1, 0], [0, 1]]], ["🔍 Perbesar 2×", [[2, 0], [0, 2]]], ["🐜 Perkecil ½", [[0.5, 0], [0, 0.5]]], ["🪞 Cermin kiri-kanan", [[-1, 0], [0, 1]]], ["🙃 Terbalik", [[1, 0], [0, -1]]], ["🔄 Putar 90°", [[0, -1], [1, 0]]], ["↗️ Miring", [[1, 1], [0, 1]]], ["↔️ Lebarkan", [[2, 0], [0, 1]]]];
  const cur = () => from.map((r, i) => r.map((v, j) => lerp(v, M[i][j], ease.inOut(k))));
  const C = makeCanvas(720, 440, (g) => {
    const D = kit(g); D.bg("#fdfcff"); const cx = 360, cy = 300, s = 24;
    D.grid(10, 6, 27, 17, s, "rgba(38,41,61,.08)", 1); D.line([[cx, 6], [cx, 440]], "rgba(38,41,61,.35)", 3); D.line([[10, cy], [712, cy]], "rgba(38,41,61,.35)", 3);
    drawShape(D, HOUSE, cx, cy, s, "rgba(142,92,247,.12)", "rgba(142,92,247,.35)");
    const Mc = cur(), P2 = apply(Mc, HOUSE); drawShape(D, P2, cx, cy, s, "rgba(255,159,28,.65)", COL.ink);
    const [px, py] = P2[sel]; D.circ(cx + px * s, cy - py * s, 9, COL.purple, "#fff", 3);
  });
  const tbl = h("div", { class: "eq" }), calc = h("div", { class: "calc-line" });
  const fmt1 = (v) => (Math.round(v * 10) / 10).toLocaleString("id-ID");
  const upd = () => {
    tbl.replaceChildren(box(mxEl(M.map((r) => r.map(fmt1))).el, h("span", { class: "mx-label" }, "matriks pengubah")));
    const [x, y] = HOUSE[sel], a = M[0][0], b = M[0][1], c = M[1][0], d = M[1][1];
    calc.innerHTML = `Titik atap (${x}, ${y}) → (<span class="a">${fmt1(a)}×${x} + ${fmt1(b)}×${y}</span>, <span class="b">${fmt1(c)}×${x} + ${fmt1(d)}×${y}</span>) = <span class="r">(${fmt1(a * x + b * y)}, ${fmt1(c * x + d * y)})</span>`;
  };
  const go = (N) => { from = cur(); M = N; k = 0; upd(); cancelAnimationFrame(raf); const t0 = performance.now(); const step = (t) => { if (!C.cv.isConnected) return; k = Math.min(1, (t - t0) / 700); C.redraw(); if (k < 1) raf = requestAnimationFrame(step); }; raf = requestAnimationFrame(step); };
  const btns = h("div", { class: "row", style: { justifyContent: "center" } }, PRE.map(([l, N]) => h("button", { class: "btn soft small", onclick: () => go(N) }, l)));
  upd();
  return h("div", { class: "widget" }, C.cv, h("div", { class: "ctrls" }, btns, tbl, calc,
    h("p", { class: "muted center", style: { margin: 0 } }, "🟣 Bayangan ungu = rumah asli · 🟧 oranye = setelah dikali matriks · titik ungu = atap rumah")));
}

function wPiksel() {
  const N = 10; let G = Array.from({ length: N }, () => Array(N).fill(0));
  const PRE = { "😊 Senyum": ["0011111100", "0100000010", "1001001001", "1000000001", "1010000101", "1001111001", "0100000010", "0011111100", "0000000000", "0000000000"], "❤️ Hati": ["0000000000", "0110001100", "1111011110", "1111111110", "1111111110", "0111111100", "0011111000", "0001110000", "0000100000", "0000000000"], "🏠 Rumah": ["0000110000", "0001111000", "0011111100", "0111111110", "1111111111", "0110000110", "0110110110", "0110110110", "0111111110", "0000000000"] };
  const pix = h("div", { style: { display: "grid", gridTemplateColumns: `repeat(${N}, 1fr)`, gap: "3px", width: "min(100%, 340px)", aspectRatio: "1", touchAction: "none", userSelect: "none" } });
  const nums = h("div", { style: { display: "grid", gridTemplateColumns: `repeat(${N}, 1fr)`, gap: "2px", width: "min(100%, 340px)", font: "800 1rem/1 var(--head)", padding: "8px 14px", position: "relative" }, class: "mx" });
  let paint = -1;
  const cells = [], ncell = [];
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
    const c = h("div", { style: { borderRadius: "4px", cursor: "pointer" }, "data-i": i, "data-j": j });
    c.addEventListener("pointerdown", (e) => { e.preventDefault(); paint = 1 - G[i][j]; G[i][j] = paint; upd(); });
    c.addEventListener("pointerenter", () => { if (paint >= 0) { G[i][j] = paint; upd(); } });
    cells.push(c); pix.append(c); const n = h("div", { style: { textAlign: "center", padding: "3px 0", borderRadius: "4px" } }); ncell.push(n); nums.append(n);
  }
  pix.addEventListener("pointermove", (e) => { if (paint < 0) return; const t = document.elementFromPoint(e.clientX, e.clientY); if (t && t.dataset && t.dataset.i != null) { G[+t.dataset.i][+t.dataset.j] = paint; upd(); } });
  window.addEventListener("pointerup", () => { paint = -1; });
  const upd = () => { for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { const v = G[i][j], k = i * N + j; cells[k].style.background = v ? "#26293d" : "#ffd23f"; ncell[k].textContent = v; ncell[k].style.color = v ? "#26293d" : "#b38b00"; ncell[k].style.background = v ? "#e9e6f5" : "transparent"; } };
  const load = (rows) => { G = rows.map((r) => [...r].map(Number)); upd(); };
  load(PRE["😊 Senyum"]);
  const ops = h("div", { class: "row", style: { justifyContent: "center" } },
    Object.entries(PRE).map(([k, v]) => h("button", { class: "btn soft small", onclick: () => load(v) }, k)),
    h("button", { class: "btn white small", onclick: () => { G = G.map((r) => r.map((v) => 1 - v)); upd(); toast("Filter: setiap angka diganti (1 − angka)"); } }, "🔁 Balik warna"),
    h("button", { class: "btn white small", onclick: () => { G = G.map((r) => r.slice().reverse()); upd(); toast("Cermin: urutan kolom dibalik"); } }, "🪞 Cermin"),
    h("button", { class: "btn white small", onclick: () => { G = G.map((r) => r.map(() => 0)); upd(); } }, "🧽 Hapus"));
  return h("div", { class: "widget" },
    h("div", { style: { display: "flex", flexWrap: "wrap", gap: "20px", justifyContent: "center", alignItems: "center" } }, box(pix, h("span", { class: "mx-label" }, "✋ gambar di sini (klik / seret)")), box(nums, h("span", { class: "mx-label" }, "matriks angkanya"))),
    h("div", { class: "ctrls" }, ops));
}

// ---------- PELAJARAN ----------
export const matriks = {
  key: "matriks", name: "Pulau Matriks", emoji: "🏰", icon: "[ ]", hex: "#8e5cf7", tahap: 1,
  blurb: "Menyusun angka dengan rapi, lalu menjumlah dan mengalikannya. Rahasia di balik game dan foto!",
  intro: "Matriks adalah cara menyusun angka dengan rapi dalam baris dan kolom. Komputer, game, dan kamera HP memakai matriks setiap detik!",
  lessons: [
    { id: "m1", title: "Matriks itu Tabel Angka", sub: "Baris, kolom, dan ordo", blocks: [
      { t: "say", html: "Selamat datang di <b>Pulau Matriks</b>! Kalau kamu pernah membaca tabel jadwal pelajaran, kamu sudah setengah jalan memahami matriks 😉" },
      { t: "video", title: "Apa itu Matriks?", scenes: V_MX_INTRO },
      { t: "text", html: "<p><b>Matriks</b> adalah kumpulan angka yang disusun rapi dalam <b>baris</b> dan <b>kolom</b>, lalu diberi kurung besar.</p><ul><li><b>Baris</b> = mendatar ↔ (seperti barisan upacara)</li><li><b>Kolom</b> = tegak ↕ (seperti tiang bendera)</li><li><b>Ordo</b> = ukuran matriks, ditulis <b>baris × kolom</b></li></ul>" },
      { t: "widget", title: "Coba sendiri: Tabel jadi matriks", make: wTabel },
      { t: "check", q: "Sebuah matriks punya 3 baris dan 2 kolom. Berapa ordonya?", opts: ["2 × 3", "3 × 2", "5", "6 × 1"], a: 1, why: "Ordo ditulis baris × kolom: 3 baris, 2 kolom → 3 × 2. Isinya ada 6 angka." },
    ] },
    { id: "m2", title: "Alamat Setiap Angka", sub: "Baris dulu, baru kolom", blocks: [
      { t: "say", html: "Setiap angka di matriks punya <b>alamat</b>, seperti kursi di bioskop. Ayo belajar membaca alamatnya!" },
      { t: "video", title: "Alamat di Dalam Matriks", scenes: V_ALAMAT },
      { t: "text", html: "<p>Angka di <b>baris i</b> dan <b>kolom j</b> ditulis <b>a<sub>ij</sub></b>. Misalnya a<sub>23</sub> artinya baris 2, kolom 3.</p>" },
      { t: "tip", html: "🧠 <b>Jembatan keledai:</b> <b>B</b> dulu baru <b>K</b>, <b>B</b>aris dulu baru <b>K</b>olom. Sama seperti abjad: B datang sebelum K!" },
      { t: "widget", title: "Permainan: Temukan alamatnya!", make: () => wAlamat(() => { if (progress.mark("m2-game")) toast("⭐ Bintang permainan didapat!"); }) },
      { t: "check", q: "Pada matriks [ 1 2 3 ; 4 5 6 ], angka berapa yang ada di baris 2, kolom 1?", opts: ["2", "4", "5", "1"], a: 1, why: "Baris 2 adalah 4 5 6. Kolom pertamanya adalah 4." },
    ] },
    { id: "m3", title: "Menjumlahkan Matriks", sub: "Tambahkan angka yang posisinya sama", blocks: [
      { t: "say", html: "Menjumlahkan matriks itu mudah sekali: pasangkan angka yang <b>tempatnya sama</b>, lalu jumlahkan!" },
      { t: "video", title: "Stok Toko Kue", scenes: V_JUMLAH },
      { t: "formula", html: "[ a b ] + [ p q ] = [ a+p &nbsp; b+q ]" },
      { t: "widget", title: "Coba sendiri: Stok kue", make: () => wJumlah(() => { if (progress.mark("m3-latihan")) toast("⭐ Bintang latihan didapat!"); }) },
      { t: "tip", html: "⚠️ Dua matriks hanya bisa dijumlahkan kalau <b>ordonya sama</b>. Matriks 2 × 2 tidak bisa dijumlahkan dengan matriks 3 × 3, karena ada angka yang tidak punya pasangan." },
      { t: "check", q: "Berapa hasil [ 3 1 ] + [ 2 5 ] ?", opts: ["[ 5 6 ]", "[ 6 5 ]", "[ 3 2 1 5 ]", "[ 11 ]"], a: 0, why: "3 + 2 = 5 dan 1 + 5 = 6, jadi hasilnya [ 5 6 ]." },
    ] },
    { id: "m4", title: "Mengali dengan Satu Angka", sub: "Perkalian skalar: resep kue", blocks: [
      { t: "say", html: "Kalau resep untuk satu kue sudah ada, bagaimana kalau mau membuat tiga kue? Kalikan semuanya!" },
      { t: "video", title: "Resep Kue Kali Tiga", scenes: V_SKALAR },
      { t: "text", html: "<p><b>Perkalian skalar</b> artinya mengalikan <b>satu angka</b> dengan <b>setiap isi</b> matriks. Semua angka di dalamnya ikut dikali.</p>" },
      { t: "widget", title: "Coba sendiri: Mau buat berapa kue?", make: wSkalar },
      { t: "check", q: "Berapa 2 × [ 4 1 ; 3 5 ] ?", opts: ["[ 8 2 ; 6 10 ]", "[ 6 3 ; 5 7 ]", "[ 8 1 ; 3 5 ]", "[ 13 ]"], a: 0, why: "Setiap angka dikali 2: 4→8, 1→2, 3→6, 5→10." },
    ] },
    { id: "m5", title: "Mengalikan Dua Matriks", sub: "Jurus baris × kolom", blocks: [
      { t: "say", html: "Ini jurus paling keren di Pulau Matriks: <b>perkalian matriks</b>! Kita pakai cerita belanja supaya mudah." },
      { t: "video", title: "Belanja Ani dan Budi", scenes: V_KALI },
      { t: "text", html: "<p>Untuk mengalikan matriks, ambil <b>satu baris</b> dari matriks kiri dan <b>satu kolom</b> dari matriks kanan, lalu:</p><ol><li><b>Pasangkan</b> angka pertama dengan pertama, kedua dengan kedua</li><li><b>Kalikan</b> setiap pasangan</li><li><b>Jumlahkan</b> semua hasilnya</li></ol>" },
      { t: "widget", title: "Coba sendiri: Hitung langkah demi langkah", make: () => wKali(() => { if (progress.mark("m5-latihan")) toast("⭐ Bintang latihan didapat!"); }) },
      { t: "tip", html: "💡 Perkalian matriks berbeda dengan penjumlahan! Di penjumlahan, angka di posisi sama yang digabung. Di perkalian, <b>baris bertemu kolom</b>." },
      { t: "check", q: "Rina membeli 3 pensil dan 2 buku. Harga pensil 2 ribu, buku 5 ribu. [ 3 2 ] × [ 2 ; 5 ] = ?", opts: ["16 ribu", "12 ribu", "10 ribu", "25 ribu"], a: 0, why: "3 × 2 + 2 × 5 = 6 + 10 = 16 ribu." },
    ] },
    { id: "m6", title: "Matriks Menggerakkan Gambar", sub: "Rahasia game: perbesar, putar, cermin", blocks: [
      { t: "say", html: "Tahukah kamu? Setiap kali karakter game berputar atau membesar, komputer sedang menghitung <b>perkalian matriks</b>!" },
      { t: "video", title: "Rahasia Gerakan di Game", scenes: V_GERAK },
      { t: "text", html: "<p>Setiap titik gambar punya alamat <b>(x, y)</b>. Kalau titik itu dikali sebuah matriks 2 × 2, alamatnya berubah. Lakukan untuk semua titik, maka gambarnya ikut berubah!</p>" },
      { t: "widget", title: "Coba sendiri: Ubah rumah dengan matriks", make: wTransform },
      { t: "check", q: "Matriks [ 2 0 ; 0 2 ] membuat gambar menjadi…", opts: ["Dua kali lebih besar", "Berputar", "Terbalik", "Menghilang"], a: 0, why: "Semua alamat titik dikali 2, jadi gambar menjadi dua kali lebih besar." },
    ] },
    { id: "m7", title: "Gambar adalah Matriks", sub: "Piksel, filter foto, dan matriks di kehidupan", blocks: [
      { t: "say", html: "Pelajaran terakhir! Foto di HP-mu ternyata adalah <b>matriks angka raksasa</b>. Ayo buktikan!" },
      { t: "video", title: "Foto adalah Kumpulan Angka", scenes: V_PIKSEL },
      { t: "widget", title: "Coba sendiri: Gambar piksel & matriksnya", make: wPiksel },
      { t: "apps", items: [
        ["📸", "Kamera & filter foto", "Setiap foto adalah matriks angka. Filter mengubah angka-angkanya."],
        ["🎮", "Game & animasi", "Memutar, memperbesar, dan menggerakkan karakter memakai perkalian matriks."],
        ["🗓️", "Jadwal & tabel", "Jadwal pelajaran dan daftar nilai disusun seperti matriks."],
        ["🛒", "Toko & gudang", "Stok barang di banyak toko dicatat dan dijumlahkan dengan matriks."],
        ["🗺️", "Peta & rute", "Aplikasi peta mencatat jarak antarkota dalam matriks untuk mencari jalan tercepat."],
        ["🤖", "Kecerdasan buatan", "Komputer pintar (AI) menghitung miliaran perkalian matriks untuk belajar."],
      ] },
      { t: "tip", html: "🌟 <b>Ringkasan Pulau Matriks:</b> matriks = angka yang disusun rapi dalam <b>baris dan kolom</b>. Kita bisa <b>menjumlahkan</b> (posisi sama), <b>mengali dengan satu angka</b> (semua isi), dan <b>mengalikan dua matriks</b> (baris × kolom)." },
      { t: "check", q: "Pada gambar piksel hitam-putih, angka 1 berarti hitam dan 0 berarti putih. Kalau semua angka diganti (1 − angka), gambarnya menjadi…", opts: ["Warnanya terbalik", "Lebih besar", "Berputar", "Tidak berubah"], a: 0, why: "1 menjadi 0 dan 0 menjadi 1: hitam jadi putih, putih jadi hitam." },
    ] },
  ],
  quiz: [
    { q: "Baris pada matriks arahnya…", opts: ["Mendatar ↔", "Tegak ↕", "Miring", "Melingkar"], a: 0, why: "Baris itu mendatar, seperti barisan upacara." },
    { q: "Matriks dengan 2 baris dan 4 kolom punya ordo…", opts: ["4 × 2", "2 × 4", "6", "8 × 1"], a: 1, why: "Ordo = baris × kolom = 2 × 4." },
    { q: "Pada [ 7 8 9 ; 1 2 3 ], berapa a₁₂ (baris 1, kolom 2)?", opts: ["8", "1", "2", "7"], a: 0, why: "Baris 1 = 7 8 9, kolom 2 = 8." },
    { q: "[ 2 4 ] + [ 3 1 ] = …", opts: ["[ 5 5 ]", "[ 6 4 ]", "[ 2 4 3 1 ]", "[ 10 ]"], a: 0, why: "2 + 3 = 5 dan 4 + 1 = 5." },
    { q: "3 × [ 1 2 ; 0 4 ] = …", opts: ["[ 3 6 ; 0 12 ]", "[ 4 5 ; 3 7 ]", "[ 3 2 ; 0 4 ]", "[ 21 ]"], a: 0, why: "Setiap angka dikali 3." },
    { q: "Jurus perkalian dua matriks adalah…", opts: ["Posisi sama dijumlahkan", "Baris × kolom: pasangkan, kalikan, jumlahkan", "Semua angka dikali 2", "Angka dibalik"], a: 1, why: "Perkalian matriks: baris bertemu kolom, pasangkan, kalikan, lalu jumlahkan." },
    { q: "[ 1 2 ] × [ 3 ; 4 ] = …", opts: ["10", "11", "7", "24"], a: 1, why: "1 × 3 + 2 × 4 = 3 + 8 = 11." },
    { q: "Mana yang memakai matriks?", opts: ["Memutar karakter di game", "Foto di HP", "Stok barang di toko", "Semua benar"], a: 3, why: "Ketiganya memakai matriks!" },
  ],
};
