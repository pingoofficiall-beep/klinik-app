const base = () => process.env.AUTH_URL || "http://localhost:4001";

// Mengambil data diri + rekam medis dasar milik pasien yang sedang login.
// Mengembalikan null jika ditolak; melempar error jika auth-service tidak bisa dihubungi.
async function getProfile(authHeader) {
  const res = await fetch(`${base()}/api/auth/profile`, { headers: { Authorization: authHeader } });
  return res.ok ? res.json() : null;
}

// Nomor HP dan persetujuan notifikasi TERKINI milik pasien (antar service, dijaga INTERNAL_KEY).
async function getContact(userId) {
  const res = await fetch(`${base()}/internal/patients/${userId}/contact`, {
    headers: { "X-Internal-Key": process.env.INTERNAL_KEY },
  });
  return res.ok ? res.json() : null;
}

module.exports = { getProfile, getContact };
