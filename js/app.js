// Aplikasi: rute (#/...), beranda, peta pulau, halaman pelajaran, kuis, sertifikat, catatan orang tua.
import { h, $, owlEl, owlSVG, progress, updateStars, sound, stopSpeak, toast, confetti, store } from "./core.js";
import { makePlayer } from "./player.js";
import { integral } from "./integral.js";
import { matriks } from "./matriks.js";
import { turunan } from "./turunan.js";
import { peluang } from "./peluang.js";

// Materi disusun bertahap. Tambah materi baru: buat modulnya, masukkan ke ISLANDS dan ke salah satu tahap di STAGES.
const ISLANDS = { integral, matriks, turunan, peluang };
const STAGES = [
  { n: 1, name: "Tahap 1 · Pulau Pertama", sub: "Mulai dari sini. Boleh pilih yang mana dulu.", islands: [integral, matriks] },
  { n: 2, name: "Tahap 2 · Pulau Perubahan", sub: "Paling seru setelah menyelesaikan Pulau Integral.", islands: [turunan] },
  { n: 3, name: "Tahap 3 · Pulau Kemungkinan", sub: "Boleh dimulai kapan saja, tidak perlu menunggu pulau lain.", islands: [peluang], fresh: true },
];
const SOON = [
  ["📐", "Trigonometri", "Mengukur tinggi pohon hanya dengan segitiga dan bayangan."],
  ["🧭", "Vektor", "Panah yang punya arah dan besar, rahasia navigasi kapal."],
  ["🔢", "Pangkat & Logaritma", "Angka yang tumbuh berlipat ganda, seperti bakteri."],
];
const app = $("#app");

function stopMedia() { document.querySelectorAll(".player").forEach((p) => p._stop && p._stop()); stopSpeak(); }
function islandProgress(I) { const n = I.lessons.length + 1; const d = I.lessons.filter((l) => progress.done(l.id)).length + (progress.done(I.key + "-kuis") ? 1 : 0); return { d, n }; }
function nextLesson(I) { return I.lessons.find((l) => !progress.done(l.id)); }
const crumbs = (...items) => h("nav", { class: "crumbs", "aria-label": "Lokasi" }, items.flatMap((it, i) => [i ? h("span", { class: "muted" }, "›") : null, it[1] ? h("a", { href: it[1] }, it[0]) : h("span", {}, it[0])]));

// ---------- beranda ----------
const islandDone = (I) => { const { d, n } = islandProgress(I); return d === n; };
function islandCard(I) {
  const { d, n } = islandProgress(I), nx = nextLesson(I), pre = I.after && ISLANDS[I.after];
  return h("a", { class: `card island island-${I.key}`, href: `#/${I.key}` },
    h("div", { class: "emoji" }, I.emoji), h("h2", {}, I.name), h("p", { style: { margin: 0 } }, I.blurb),
    pre && !islandDone(pre) ? h("small", { class: "hint" }, `💡 Disarankan setelah ${pre.name}`) : null,
    h("div", { class: "bar", "aria-label": `Kemajuan ${d} dari ${n}` }, h("i", { style: { width: (d / n * 100) + "%" } })),
    h("small", { class: "muted", style: { fontWeight: 800 } }, `${d} dari ${n} selesai`),
    h("span", { class: "btn" }, d === 0 ? "Mulai petualangan ▶" : nx ? `Lanjut: ${nx.title} ▶` : d < n ? "Ke Kuis Akhir 🏆" : "Ulangi ⟲"));
}
function continueCard() {
  const last = store.get("last", ""); const [k, num] = last.split("/"); const I = ISLANDS[k], L = I && I.lessons[+num - 1];
  if (!L) return null;
  const target = progress.done(L.id) ? (nextLesson(I) ? `#/${I.key}/${I.lessons.indexOf(nextLesson(I)) + 1}` : `#/${I.key}`) : `#/${last}`;
  const label = progress.done(L.id) ? (nextLesson(I) ? `${I.name} · ${nextLesson(I).title}` : `${I.name} · Kuis Akhir`) : `${I.name} · Pelajaran ${num}: ${L.title}`;
  return h("a", { class: `card continue island-${I.key}`, href: target }, h("span", { class: "e" }, I.emoji), h("span", { class: "t" }, h("small", {}, "Lanjutkan belajar"), h("b", {}, label)), h("span", { class: "btn small" }, "▶"));
}
function home() {
  const all = Object.values(ISLANDS), lessons = all.flatMap((I) => I.lessons), doneL = lessons.filter((l) => progress.done(l.id)).length;
  return h("div", {},
    h("section", { class: "hero" },
      h("div", {}, h("span", { class: "chip" }, "Untuk anak kelas 5 SD 🎒"), h("h1", {}, "Petualangan ", h("span", { style: { color: "var(--teal)" } }, "Matematika"), " ", h("span", { style: { color: "var(--purple)" } }, "Ajaib"), "!"),
        h("p", {}, "Integral, matriks, turunan, peluang… biasanya dipelajari anak SMA dan kuliah. Tapi idenya sebenarnya sederhana! Bersama ", h("b", {}, "Kak Owi"), ", kamu akan menjelajahi pulau demi pulau: menonton video, bermain, dan mencoba sendiri.")),
      owlEl("hero-owl")),
    continueCard(),
    h("div", { class: "stats" },
      h("div", { class: "card" }, h("b", {}, String(progress.stars())), h("small", {}, "⭐ bintang")),
      h("div", { class: "card" }, h("b", {}, `${doneL}/${lessons.length}`), h("small", {}, "📘 pelajaran selesai")),
      h("div", { class: "card" }, h("b", {}, `${all.filter(islandDone).length}/${all.length}`), h("small", {}, "🏝️ pulau ditaklukkan"))),
    STAGES.map((S) => h("section", { class: "stage" },
      h("div", { class: "stage-head" }, h("span", { class: "stage-num" }, String(S.n)), h("div", {}, h("h2", {}, S.name, S.fresh ? h("span", { class: "new" }, "BARU") : null), h("p", { class: "muted" }, S.sub))),
      h("div", { class: "islands" }, S.islands.map(islandCard)))),
    h("section", { class: "stage" },
      h("div", { class: "stage-head" }, h("span", { class: "stage-num soon" }, "🔒"), h("div", {}, h("h2", {}, "Pulau Berikutnya"), h("p", { class: "muted" }, "Sedang dibangun Kak Owi. Akan dibuka satu per satu!"))),
      h("div", { class: "islands soon-grid" }, SOON.map(([e, t, s]) => h("div", { class: "card island soon", "aria-disabled": "true" }, h("div", { class: "emoji" }, e), h("h3", {}, t), h("p", { style: { margin: 0 } }, s), h("small", { class: "muted", style: { fontWeight: 800 } }, "🔒 Segera hadir"))))),
    h("section", { class: "how" },
      [["🎬", "Tonton video", "Ada suara Kak Owi yang menjelaskan"], ["🕹️", "Coba sendiri", "Geser, klik, dan lihat yang terjadi"], ["✅", "Jawab soal", "Dapatkan bintang ⭐ di setiap pelajaran"], ["🏆", "Kuis & sertifikat", "Selesaikan kuis untuk sertifikat"]]
        .map(([e, t, s]) => h("div", { class: "card" }, h("div", { class: "e" }, e), h("b", {}, t), h("div", { class: "muted", style: { fontSize: ".92rem" } }, s)))),
    h("p", { class: "center muted", style: { marginTop: "22px" } }, "💡 Saran urutan: Pulau Integral → Pulau Matriks → Pulau Turunan. Pulau Peluang boleh kapan saja. Setiap pelajaran sekitar 10–15 menit."));
}

// ---------- peta pulau ----------
function islandPage(I) {
  const nx = nextLesson(I);
  return h("div", { class: `island-${I.key}` },
    crumbs(["🏠 Beranda", "#/"], [I.name]),
    h("div", { class: "island-head" }, h("div", { class: "emoji" }, I.emoji), h("div", {}, h("span", { class: "chip" }, `Tahap ${I.tahap}`), h("h1", { style: { margin: 0 } }, I.name), h("p", { style: { margin: 0 } }, I.intro))),
    h("ol", { class: "path" },
      I.lessons.map((l, i) => h("li", {}, h("a", { class: "card step" + (progress.done(l.id) ? " done" : ""), href: `#/${I.key}/${i + 1}` },
        h("span", { class: "num" }, progress.done(l.id) ? "✓" : String(i + 1)),
        h("span", { class: "t" }, h("b", {}, l.title), h("span", {}, l.sub + (nx === l ? " · 👉 mulai dari sini" : ""))), h("span", { class: "go", "aria-hidden": "true" }, "▶")))),
      h("li", {}, h("a", { class: "card step quiz" + (progress.done(I.key + "-kuis") ? " done" : ""), href: `#/${I.key}/kuis` },
        h("span", { class: "num" }, progress.done(I.key + "-kuis") ? "✓" : "🏆"), h("span", { class: "t" }, h("b", {}, "Kuis Akhir & Sertifikat"), h("span", {}, `${I.quiz.length} soal · uji pemahamanmu`)), h("span", { class: "go", "aria-hidden": "true" }, "▶")))),
    otherIslands(I));
}
function otherIslands(I) {
  const others = Object.values(ISLANDS).filter((o) => o !== I);
  return h("section", { class: "others" }, h("h3", {}, "🧭 Pulau lainnya"),
    h("div", { class: "row" }, others.map((o) => h("a", { class: `btn white island-${o.key}`, href: `#/${o.key}` }, `${o.emoji} ${o.name}${islandDone(o) ? " ✓" : ""}`))));
}

// ---------- pelajaran ----------
function check(blk, onRight) {
  const fb = h("div", { class: "feedback", role: "status" });
  const opts = blk.opts.map((o, i) => h("button", { class: "opt", onclick: (e) => {
    const ok = i === blk.a, b = e.currentTarget;
    b.classList.add(ok ? "right" : "wrong");
    fb.className = "feedback show " + (ok ? "good" : "bad");
    fb.textContent = (ok ? "🎉 Benar! " : "Belum tepat, coba lagi ya. ") + (ok ? blk.why : "");
    if (ok) { opts.forEach((x) => (x.disabled = true)); onRight(); } else b.disabled = true;
  } }, o));
  return h("div", { class: "check" }, h("p", { style: { fontWeight: 800, fontSize: "1.12rem" } }, blk.q), h("div", { class: "opts" }, opts), fb);
}
function sectionCard(tag, title, body) { return h("section", { class: "card" }, h("div", { class: "section-title" }, h("span", { class: "tag" }, tag), h("h3", {}, title)), body); }

function lessonPage(I, n) {
  const L = I.lessons[n - 1]; if (!L) return notFound();
  store.set("last", `${I.key}/${n}`);
  const prev = n > 1 ? `#/${I.key}/${n - 1}` : `#/${I.key}`, next = n < I.lessons.length ? `#/${I.key}/${n + 1}` : `#/${I.key}/kuis`;
  const blocks = L.blocks.map((b) => {
    switch (b.t) {
      case "say": return h("div", { class: "say" }, owlEl("owl-mini"), h("div", { class: "bubble story", html: b.html }));
      case "text": return h("section", { class: "card story", html: b.html });
      case "video": return sectionCard("🎬 Video", b.title, makePlayer(b.title, b.scenes, L.id));
      case "widget": return sectionCard("🕹️ Coba", b.title, b.make(L));
      case "formula": return h("div", { class: "formula", html: b.html });
      case "tip": return h("div", { class: "tip story", html: b.html });
      case "apps": return sectionCard("🌍 Di kehidupan", "Siapa yang memakainya?", h("div", { class: "apps" }, b.items.map(([e, t, p]) => h("div", { class: "app-card" }, h("div", { class: "e" }, e), h("b", {}, t), h("p", {}, p)))));
      case "check": return sectionCard("✅ Cek pemahaman", "Jawab soal ini untuk dapat bintang", check(b, () => { const got = progress.mark(L.id); if (got) { confetti(); toast("⭐ Hebat! Kamu dapat 1 bintang."); } }));
      default: return null;
    }
  });
  return h("div", { class: `island-${I.key}` },
    crumbs(["🏠 Beranda", "#/"], [I.name, `#/${I.key}`], [`Pelajaran ${n}`]),
    h("div", { class: "lesson-top" }, h("div", { class: "num" }, String(n)), h("div", {}, h("h1", {}, L.title), h("div", { class: "muted", style: { fontWeight: 700 } }, L.sub))),
    h("div", { class: "stack" }, blocks,
      h("div", { class: "lesson-nav" }, h("a", { class: "btn white", href: prev }, "◀ Sebelumnya"), h("a", { class: "btn", href: next }, n < I.lessons.length ? "Pelajaran berikutnya ▶" : "Ke Kuis Akhir 🏆"))));
}

// ---------- kuis ----------
function quizPage(I) {
  let i = 0, score = 0; const res = [];
  const box = h("section", { class: "card" });
  const dots = () => h("div", { class: "dots" }, I.quiz.map((_, k) => h("i", { class: k < res.length ? (res[k] ? "ok" : "no") : k === i ? "on" : "" })));
  const show = () => {
    const Q = I.quiz[i], fb = h("div", { class: "feedback" }); let answered = false;
    const nextB = h("button", { class: "btn", style: { marginTop: "12px", display: "none" }, onclick: () => { i++; i < I.quiz.length ? show() : finish(); } }, i < I.quiz.length - 1 ? "Soal berikutnya ▶" : "Lihat hasil 🏆");
    const opts = Q.opts.map((o, k) => h("button", { class: "opt", onclick: (e) => {
      if (answered) return; answered = true; const ok = k === Q.a; if (ok) score++; res.push(ok);
      e.currentTarget.classList.add(ok ? "right" : "wrong"); if (!ok) opts[Q.a].classList.add("right"); opts.forEach((x) => (x.disabled = true));
      fb.className = "feedback show " + (ok ? "good" : "bad"); fb.textContent = (ok ? "🎉 Benar! " : "Jawaban yang benar sudah ditandai hijau. ") + Q.why; nextB.style.display = "inline-flex";
      box.querySelector(".dots").replaceWith(dots());
    } }, o));
    box.replaceChildren(h("div", { class: "quiz-head" }, h("b", {}, `Soal ${i + 1} dari ${I.quiz.length}`), dots()), h("div", { class: "check" }, h("p", { style: { fontWeight: 800, fontSize: "1.2rem" } }, Q.q), h("div", { class: "opts" }, opts), fb), nextB);
  };
  const finish = () => {
    const stars = score >= I.quiz.length - 1 ? 3 : score >= Math.ceil(I.quiz.length * .6) ? 2 : 1;
    progress.mark(I.key + "-kuis", stars); if (stars >= 2) confetti(200);
    const name = h("input", { class: "name-in", placeholder: "Tulis namamu", value: store.get("nama", ""), "aria-label": "Nama untuk sertifikat" });
    const cw = h("div", { class: "cert-wrap" });
    const makeCert = () => { store.set("nama", name.value.trim()); const cv = certificate(I, name.value.trim() || "Pelajar Hebat", score); cw.replaceChildren(cv, h("div", { class: "row", style: { justifyContent: "center" } }, h("a", { class: "btn yellow", href: cv.toDataURL("image/png"), download: `Sertifikat ${I.name} - ${name.value.trim() || "Pelajar"}.png` }, "⬇️ Simpan sertifikat"))); };
    box.replaceChildren(h("div", { class: "result" },
      h("div", { class: "stars", "aria-label": `${stars} bintang` }, "⭐".repeat(stars) + "☆".repeat(3 - stars)),
      h("h2", {}, `Skor kamu ${score} dari ${I.quiz.length}`),
      h("p", {}, stars === 3 ? "Luar biasa! Kamu benar-benar paham. 🏆" : stars === 2 ? "Bagus sekali! Sedikit lagi sempurna. 💪" : "Tidak apa-apa! Ulangi pelajarannya lalu coba lagi, pasti bisa. 🌱"),
      h("div", { class: "row", style: { justifyContent: "center" } }, h("button", { class: "btn white", onclick: () => { i = 0; score = 0; res.length = 0; show(); } }, "🔄 Ulangi kuis"), h("a", { class: "btn soft", href: `#/${I.key}` }, "Kembali ke peta")),
      h("hr", { style: { border: 0, borderTop: "2px dashed var(--line)", margin: "20px 0" } }),
      h("h3", {}, "🎓 Buat sertifikatmu"), h("div", { class: "row", style: { justifyContent: "center" } }, name, h("button", { class: "btn", onclick: makeCert }, "Buat sertifikat")), cw));
  };
  show();
  return h("div", { class: `island-${I.key}` }, crumbs(["🏠 Beranda", "#/"], [I.name, `#/${I.key}`], ["Kuis Akhir"]),
    h("div", { class: "lesson-top" }, h("div", { class: "num" }, "🏆"), h("div", {}, h("h1", {}, "Kuis Akhir " + I.name), h("div", { class: "muted", style: { fontWeight: 700 } }, "Jawab dengan tenang. Kalau salah, baca penjelasannya ya!"))), box);
}

function certificate(I, name, score) {
  const W = 1400, H = 990, cv = h("canvas", { width: W, height: H }), g = cv.getContext("2d");
  const col = I.hex || "#2ec4b6";
  g.fillStyle = "#fff8ec"; g.fillRect(0, 0, W, H); g.strokeStyle = col; g.lineWidth = 26; g.strokeRect(30, 30, W - 60, H - 60); g.strokeStyle = "#ffd23f"; g.lineWidth = 8; g.strokeRect(66, 66, W - 132, H - 132);
  const t = (s, y, size, c = "#26293d", w = 800) => { g.font = `${w} ${size}px "Baloo 2", "Nunito", sans-serif`; g.fillStyle = c; g.textAlign = "center"; g.fillText(s, W / 2, y); };
  t("SERTIFIKAT", 220, 96, col); t("Petualang Matematika Ajaib", 285, 40, "#5b5f78", 700); t("diberikan kepada", 380, 36, "#5b5f78", 600);
  t(name, 490, 92); g.strokeStyle = "#26293d"; g.lineWidth = 3; g.beginPath(); g.moveTo(W / 2 - 360, 520); g.lineTo(W / 2 + 360, 520); g.stroke();
  t(`karena telah menyelesaikan ${I.name}`, 600, 44); t(`dengan skor ${score} dari ${I.quiz.length}`, 660, 40, col);
  t(new Date().toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" }), 760, 32, "#5b5f78", 600);
  const img = new Image(); img.onload = () => { g.drawImage(img, 120, H - 330, 220, 242); g.drawImage(img, W - 340, H - 330, 220, 242); };
  img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(owlSVG("happy"));
  t("Kak Owi 🦉", 870, 34, "#26293d", 700);
  return cv;
}

// ---------- orang tua ----------
function parents() {
  return h("div", {}, crumbs(["🏠 Beranda", "#/"], ["Catatan untuk Orang Tua"]), h("h1", {}, "Catatan untuk Orang Tua"),
    h("section", { class: "card story", html: `
      <p><b>Tujuan halaman ini</b> adalah mengenalkan <b>ide dasar</b> matematika SMA (integral, matriks, turunan, peluang, dan materi lain yang menyusul) kepada anak kelas 5 SD. Kami tidak mengejar kemampuan mengerjakan soal SMA, tetapi pemahaman intuitif yang kuat.</p>
      <p><b>Materi dibuka bertahap.</b> Tahap 1: Pulau Integral dan Pulau Matriks. Tahap 2: Pulau Turunan (sebaiknya setelah Pulau Integral, karena turunan adalah kebalikan integral). Tahap 3: Pulau Peluang (boleh dimulai kapan saja). Berikutnya direncanakan: Trigonometri, Vektor, serta Pangkat & Logaritma.</p>
      <ul>
        <li><b>Integral</b> dikenalkan sebagai <i>menjumlahkan irisan-irisan tipis</i>: dari luas kotak, kolam, irisan di bawah kurva, jarak dari kecepatan, hingga air dari keran. Rumus yang diajarkan hanya tiga: garis datar (c × a), garis miring (a × a ÷ 2), dan lengkung x² (a³ ÷ 3) sebagai pengayaan.</li>
        <li><b>Matriks</b> dikenalkan sebagai <i>tabel angka yang rapi</i>: baris, kolom, ordo, alamat elemen, penjumlahan, perkalian skalar, perkalian matriks (dengan cerita belanja), transformasi gambar, dan gambar piksel.</li>
        <li><b>Turunan</b> dikenalkan sebagai <i>seberapa cepat sesuatu berubah</i>: laju tumbuh tanaman, kemiringan (naik ÷ maju), kecepatan dari grafik jarak, garis singgung lewat "kaca pembesar", puncak (turunan = 0), lalu jurus cepat y = x² → y' = 2x dan hubungannya dengan integral. Bilangan negatif hanya disinggung sebagai "turun / minus".</li>
        <li><b>Peluang</b> dikenalkan sebagai <i>seberapa besar kemungkinan sesuatu terjadi</i>: garis peluang 0 (mustahil) sampai 1 (pasti), peluang sebagai pecahan dan persen (koin, dadu, kelereng), percobaan berulang yang mendekati peluangnya, diagram pohon dua koin, tabel 36 pasangan dua dadu, dan permainan adil. Ada juga pesan bahwa undian dan judi dirancang merugikan pemain.</li>
        <li>Prasyarat: perkalian dan pembagian sederhana, serta luas persegi panjang. Pecahan setengah (½) dipakai sesekali; Pulau Peluang memakai pecahan sederhana dan persen.</li>
      </ul>
      <p><b>Cara memakai:</b> ikuti urutan pelajaran. Setiap pelajaran berisi video bersuara, alat interaktif, dan satu soal. Dampingi anak saat menonton video dan ajak ia menjelaskan kembali dengan kata-katanya sendiri, karena itu cara terbaik untuk memastikan ia paham.</p>
      <p><b>Suara narasi</b> Kak Owi adalah rekaman suara AI Gemini (Google) yang natural, jadi terdengar sama di semua perangkat. Jika suatu saat sebuah rekaman belum tersedia, pemutar memakai suara Bahasa Indonesia bawaan perangkat. Teks narasi selalu tampil di bawah video, dan suara bisa dinyalakan atau dimatikan dengan tombol 🔊 di pojok kanan atas.</p>
      <p><b>Kemajuan dan bintang</b> disimpan di perangkat ini saja (tidak ada akun, tidak ada data yang dikirim).</p>` }),
    h("div", { class: "row", style: { marginTop: "16px" } }, h("a", { class: "btn", href: "#/" }, "◀ Kembali ke beranda"),
      h("button", { class: "btn white", onclick: () => { if (confirmReset()) { store.set("done", {}); updateStars(); toast("Kemajuan sudah diatur ulang."); } } }, "Atur ulang kemajuan")));
}
let resetArmed = 0;
function confirmReset() { const now = Date.now(); if (now - resetArmed < 4000) return true; resetArmed = now; toast("Tekan sekali lagi untuk menghapus semua bintang."); return false; }
function notFound() { return h("div", { class: "card center" }, h("h2", {}, "Halaman tidak ditemukan 🦉"), h("a", { class: "btn", href: "#/" }, "Ke beranda")); }

// ---------- rute ----------
function route() {
  stopMedia();
  const parts = (location.hash.replace(/^#\/?/, "") || "").split("/").filter(Boolean);
  let view;
  if (!parts.length) view = home();
  else if (parts[0] === "orangtua") view = parents();
  else if (ISLANDS[parts[0]]) { const I = ISLANDS[parts[0]]; view = !parts[1] ? islandPage(I) : parts[1] === "kuis" ? quizPage(I) : lessonPage(I, +parts[1]); }
  else view = notFound();
  app.replaceChildren(view); window.scrollTo(0, 0); app.focus({ preventScroll: true });
  const title = $("h1", app); document.title = (title ? title.textContent + " · " : "") + "Matematika Ajaib";
}
window.addEventListener("hashchange", route);
$("#soundBtn").addEventListener("click", () => { sound.set(!sound.on); toast(sound.on ? "🔊 Suara narasi menyala" : "🔇 Suara narasi dimatikan"); });
sound.set(sound.on); updateStars();
if (!sound.available()) { const b = $("#soundBtn"); b.title = "Browser ini tidak mendukung suara narasi"; }
route();
window.__ma = { ISLANDS, progress };
