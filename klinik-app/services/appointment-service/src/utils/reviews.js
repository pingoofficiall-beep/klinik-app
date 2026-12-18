// Fungsi murni untuk fitur ulasan (tanpa database), supaya mudah diuji.

const VISIT_TYPES = ["first", "followup", "consultation", "procedure", "other"];
const COMMENT_MAX = 1000;

// Status janji temu yang memberi hak menulis ulasan. Bawaan: hanya "completed" (kunjungan benar-benar selesai).
// Bisa diubah lewat .env: REVIEW_ELIGIBLE_STATUSES=completed,confirmed
// Hanya "confirmed" dan "completed" yang diterima; permintaan yang masih menunggu, ditolak, atau dibatalkan
// tidak boleh memberi hak ulasan (kalau tidak, siapa pun bisa membuat permintaan lalu langsung menilai).
function eligibleStatuses(env = process.env.REVIEW_ELIGIBLE_STATUSES) {
  const allowed = ["confirmed", "completed"];
  const list = String(env || "").split(",").map((s) => s.trim()).filter((s) => allowed.includes(s));
  return list.length ? list : ["completed"];
}

// "Budi Santoso" -> "Budi S."; satu kata tetap; anonim -> "Pasien anonim".
// Nama pasien tidak boleh tampil utuh di halaman publik karena menunjukkan siapa yang berobat ke dokter itu.
function displayName(fullName, anonymous) {
  if (anonymous) return "Pasien anonim";
  const parts = String(fullName || "").trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "Pasien";
  if (parts.length === 1) return parts[0];
  return `${parts[0]} ${Array.from(parts[parts.length - 1])[0].toUpperCase()}.`;
}

// Memeriksa isi formulir ulasan. Mengembalikan { error } atau { value }.
function validateReview(body = {}) {
  const num = (v) => (typeof v === "number" ? v : typeof v === "string" && v.trim() !== "" ? Number(v) : NaN);
  const ratings = { wait: num(body.wait), manner: num(body.manner), explain: num(body.explain) };
  for (const [k, v] of Object.entries(ratings)) {
    if (!Number.isInteger(v) || v < 1 || v > 5) {
      const label = { wait: "waktu tunggu", manner: "sikap dokter", explain: "kejelasan penjelasan" }[k];
      return { error: `Nilai ${label} wajib diisi (bintang 1 sampai 5)` };
    }
  }
  if (!VISIT_TYPES.includes(body.visit_type)) return { error: "Pilih jenis kunjungan" };

  const comment = typeof body.comment === "string" ? body.comment.replace(/\r\n/g, "\n").trim() : "";
  if (comment.length > COMMENT_MAX) return { error: `Komentar terlalu panjang (maksimal ${COMMENT_MAX} karakter)` };

  return {
    value: {
      rating_wait: ratings.wait,
      rating_manner: ratings.manner,
      rating_explain: ratings.explain,
      rating_avg: Math.round(((ratings.wait + ratings.manner + ratings.explain) / 3) * 100) / 100,
      visit_type: body.visit_type,
      comment: comment || null,
      is_anonymous: body.anonymous === true || body.anonymous === 1,
    },
  };
}

const round = (n, d = 2) => {
  const f = 10 ** d;
  return Math.round(Number(n) * f) / f;
};

// Menyusun statistik publik dari hasil agregasi database.
// agg: { n, wait, manner, explain, overall }  stars: [{ star, n }]  types: [{ visit_type, n }]
function shapeStats(agg, stars, types) {
  const count = Number(agg?.n || 0);
  const distribution = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
  for (const r of stars || []) if (distribution[Number(r.star)] !== undefined) distribution[Number(r.star)] = Number(r.n);
  const visit_types = Object.fromEntries(VISIT_TYPES.map((t) => [t, 0]));
  for (const r of types || []) if (visit_types[r.visit_type] !== undefined) visit_types[r.visit_type] = Number(r.n);
  return {
    count,
    average: count ? round(agg.overall) : null,
    wait: count ? round(agg.wait) : null,
    manner: count ? round(agg.manner) : null,
    explain: count ? round(agg.explain) : null,
    distribution,
    visit_types,
  };
}

module.exports = { VISIT_TYPES, COMMENT_MAX, eligibleStatuses, displayName, validateReview, shapeStats, round };
