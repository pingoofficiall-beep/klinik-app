const { FIELDS } = require("../models/profile.model");

// Menghitung umur (tahun penuh) dari tanggal lahir "YYYY-MM-DD".
function calcAge(dob) {
  if (!dob) return null;
  const [y, m, d] = dob.split("-").map(Number);
  const now = new Date();
  let age = now.getFullYear() - y;
  if (now.getMonth() + 1 < m || (now.getMonth() + 1 === m && now.getDate() < d)) age--;
  return age;
}

const BLOOD = ["A", "B", "AB", "O", "Tidak tahu"];

// Mengubah isian angka ("65", "65,5", 65) menjadi angka 1 desimal. Kosong = null.
function parseNumber(v, { min, max, label }) {
  if (v === "" || v == null) return { value: null };
  const n = Number(String(v).trim().replace(",", "."));
  if (!Number.isFinite(n) || n < min || n > max) return { error: `${label} harus berupa angka antara ${min} dan ${max}` };
  return { value: Math.round(n * 10) / 10 };
}
const TEXT_LIMIT = { address: 255, allergies: 2000, medical_history: 2000, medications: 2000, notes: 2000 };

// Memvalidasi isian profil. Hanya kolom yang dikirim yang diproses.
// Hasil: { error } atau { data } berisi kolom yang siap disimpan.
function parseProfile(body) {
  const data = {};

  if ("date_of_birth" in body) {
    const v = body.date_of_birth;
    if (v === "" || v == null) data.date_of_birth = null;
    else {
      const valid = /^\d{4}-\d{2}-\d{2}$/.test(v) && new Date(`${v}T00:00:00Z`).toISOString().slice(0, 10) === v;
      if (!valid) return { error: "Tanggal lahir tidak valid" };
      const age = calcAge(v);
      if (age < 0) return { error: "Tanggal lahir tidak boleh di masa depan" };
      if (age > 120) return { error: "Tanggal lahir tidak masuk akal" };
      data.date_of_birth = v;
    }
  }
  if ("gender" in body) {
    if (!body.gender) data.gender = null;
    else if (["L", "P"].includes(body.gender)) data.gender = body.gender;
    else return { error: "Jenis kelamin harus L atau P" };
  }
  if ("blood_type" in body) {
    if (!body.blood_type) data.blood_type = null;
    else if (BLOOD.includes(body.blood_type)) data.blood_type = body.blood_type;
    else return { error: "Golongan darah tidak valid" };
  }
  if ("notify_phone" in body) {
    data.notify_phone = body.notify_phone === true || body.notify_phone === "true" || body.notify_phone === 1;
  }
  const numbers = [
    ["weight_kg", { min: 1, max: 500, label: "Berat badan (kg)" }],
    ["height_cm", { min: 30, max: 260, label: "Tinggi badan (cm)" }],
  ];
  for (const [key, rule] of numbers) {
    if (!(key in body)) continue;
    const r = parseNumber(body[key], rule);
    if (r.error) return { error: r.error };
    data[key] = r.value;
  }
  for (const key of Object.keys(TEXT_LIMIT)) {
    if (!(key in body)) continue;
    const v = body[key] == null ? "" : String(body[key]).trim();
    if (v.length > TEXT_LIMIT[key]) return { error: `Isian ${key} terlalu panjang (maksimal ${TEXT_LIMIT[key]} karakter)` };
    data[key] = v || null;
  }
  return { data };
}

// Bentuk profil lengkap (semua kolom ada, nilai kosong = null) beserta umur.
function shapeProfile(row) {
  const out = Object.fromEntries(FIELDS.map((f) => [f, row?.[f] ?? null]));
  // DECIMAL dari MySQL berupa teks; ubah menjadi angka
  for (const k of ["weight_kg", "height_cm"]) out[k] = out[k] == null ? null : Number(out[k]);
  out.notify_phone = row ? Boolean(row.notify_phone) : false; // harus setuju secara eksplisit
  out.age = calcAge(out.date_of_birth);
  out.bmi = bmi(out.weight_kg, out.height_cm);
  return out;
}

// Indeks massa tubuh (IMT) = berat (kg) / tinggi (m) kuadrat, 1 desimal.
function bmi(weightKg, heightCm) {
  if (!weightKg || !heightCm) return null;
  const m = heightCm / 100;
  return Math.round((weightKg / (m * m)) * 10) / 10;
}

module.exports = { calcAge, parseProfile, shapeProfile, bmi };
