// Semua pemanggilan ke backend lewat satu fungsi ini.
const TOKEN_KEY = "klinik_token";
const USER_KEY = "klinik_user";

export const session = {
  token: () => localStorage.getItem(TOKEN_KEY),
  user: () => {
    try { return JSON.parse(localStorage.getItem(USER_KEY)); } catch { return null; }
  },
  save(token, user) {
    localStorage.setItem(TOKEN_KEY, token);
    localStorage.setItem(USER_KEY, JSON.stringify(user));
  },
  clear() {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
  },
};

export async function api(path, { method = "GET", body } = {}) {
  const headers = { "Content-Type": "application/json" };
  const token = session.token();
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`/api${path}`, { method, headers, body: body ? JSON.stringify(body) : undefined });
  if (res.status === 204) return null;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401 && token) { // sesi habis -> keluar otomatis
      session.clear();
      window.location.href = "/login";
    }
    throw new Error(data.message || "Terjadi kesalahan, coba lagi");
  }
  return data;
}

// Mengunggah berkas (multipart). Content-Type TIDAK diatur manual: browser mengisinya lengkap dengan boundary.
export async function apiUpload(path, formData, { method = "POST" } = {}) {
  const headers = {};
  const token = session.token();
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(`/api${path}`, { method, headers, body: formData });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401 && token) {
      session.clear();
      window.location.href = "/login";
    }
    throw new Error(data.message || "Unggahan gagal, coba lagi");
  }
  return data;
}

export const formatDate = (d) =>
  new Date(`${d}T00:00:00`).toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric" });

export const todayISO = (plusDays = 0) => {
  const d = new Date();
  d.setDate(d.getDate() + plusDays);
  return d.toLocaleDateString("sv-SE");
};

export const STATUS_LABEL = {
  pending: "Menunggu konfirmasi admin",
  confirmed: "Disetujui",
  completed: "Selesai",
  cancelled: "Dibatalkan",
  rejected: "Ditolak",
  no_show: "Tidak hadir",
};

// Tautan WhatsApp (wa.me) dari nomor lokal "0812..." atau "+62812...". Mengembalikan null jika nomor kosong/tidak valid.
export function waLink(phone, text) {
  let d = String(phone || "").replace(/[\s\-().+]/g, "");
  if (!/^\d+$/.test(d)) return null;
  if (d.startsWith("0")) d = "62" + d.slice(1);
  else if (d.startsWith("8")) d = "62" + d;
  if (!/^628\d{7,12}$/.test(d)) return null;
  return `https://wa.me/${d}${text ? `?text=${encodeURIComponent(text)}` : ""}`;
}

export const GENDER_LABEL = { L: "Laki-laki", P: "Perempuan" };

// Indeks massa tubuh (IMT) = berat (kg) / tinggi (m) kuadrat
export function bmiFrom(weightKg, heightCm) {
  const w = Number(String(weightKg).replace(",", "."));
  const h = Number(String(heightCm).replace(",", "."));
  if (!w || !h) return null;
  return Math.round((w / ((h / 100) ** 2)) * 10) / 10;
}

// Umur (tahun penuh) dari tanggal lahir "YYYY-MM-DD"
export function ageFrom(dob) {
  if (!dob) return null;
  const [y, m, d] = dob.split("-").map(Number);
  const now = new Date();
  let age = now.getFullYear() - y;
  if (now.getMonth() + 1 < m || (now.getMonth() + 1 === m && now.getDate() < d)) age--;
  return age >= 0 ? age : null;
}
