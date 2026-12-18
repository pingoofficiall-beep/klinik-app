// Label dan fungsi bantu untuk ulasan dokter (tanpa JSX, supaya mudah diuji).

export const CATEGORIES = [
  { key: "wait", label: "Waktu tunggu", phrase: "waktu tunggu" },
  { key: "manner", label: "Sikap dokter", phrase: "sikap dokter" },
  { key: "explain", label: "Kejelasan penjelasan", phrase: "kejelasan penjelasan" },
];

// Urutan sama dengan VISIT_TYPES di backend (appointment-service/src/utils/reviews.js)
export const VISIT_TYPES = [
  { key: "first", label: "Kunjungan pertama", color: "#173f30" },
  { key: "followup", label: "Kontrol lanjutan", color: "#0b7a5e" },
  { key: "consultation", label: "Konsultasi", color: "#4cb08a" },
  { key: "procedure", label: "Tindakan / perawatan", color: "#a7d3bf" },
  { key: "other", label: "Lainnya", color: "#e2d3a3" },
];
export const VISIT_LABEL = Object.fromEntries(VISIT_TYPES.map((v) => [v.key, v.label]));

// Warna per bintang (5 = paling gelap)
export const STAR_COLORS = { 5: "#075c46", 4: "#0b7a5e", 3: "#4cb08a", 2: "#a7d3bf", 1: "#d9e4db" };
export const STAR_HINT = { 1: "Sangat buruk", 2: "Kurang", 3: "Cukup", 4: "Baik", 5: "Sangat baik" };

// 4.8 -> "4,8"  |  null -> "-"
export const fmtScore = (n) =>
  n === null || n === undefined || Number.isNaN(Number(n))
    ? "-"
    : Number(n).toLocaleString("id-ID", { minimumFractionDigits: 1, maximumFractionDigits: 1 });

export const pct = (part, total) => (total > 0 ? Math.round((part / total) * 100) : 0);

// "2026-12-16 10:00:00" -> "16 Desember 2026"
export const fmtReviewDate = (s) =>
  s ? new Date(`${String(s).slice(0, 10)}T00:00:00`).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" }) : "";

// "Budi S." -> "BS"
export const initialsOf = (name) =>
  String(name || "").replace(/\./g, "").split(/\s+/).filter(Boolean).slice(0, 2).map((w) => Array.from(w)[0].toUpperCase()).join("");

// Ringkasan kalimat yang DIBUAT OTOMATIS dari angka penilaian (aturan sederhana, bukan AI).
export function summaryText(stats) {
  const n = stats?.count || 0;
  if (n === 0) return "Belum ada ulasan. Ulasan hanya bisa ditulis oleh pasien yang sudah berobat ke dokter ini.";
  if (n < 3) return `Baru ${n} pasien yang memberi ulasan, belum cukup untuk dibuat ringkasan.`;

  const cats = CATEGORIES.map((c) => ({ ...c, v: stats[c.key] })).sort((a, b) => b.v - a.v);
  const best = cats[0];
  const worst = cats[cats.length - 1];
  const spread = best.v - worst.v;

  let text;
  if (worst.v >= 4.5 && spread < 0.3) {
    text = "Semua aspek dinilai sangat baik oleh pasien.";
  } else {
    text = `Pasien paling puas dengan ${best.phrase} (${fmtScore(best.v)} dari 5).`;
    if (worst.v < 4 || spread >= 0.3) text += ` Nilai terendah ada pada ${worst.phrase} (${fmtScore(worst.v)}).`;
  }
  return `${text} Berdasarkan ${n} ulasan dari pasien yang telah berobat.`;
}
