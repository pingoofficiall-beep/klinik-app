import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { api, ageFrom, bmiFrom, todayISO } from "../services/api";
import { useAuth } from "../context/AuthContext";

const EMPTY = { name: "", phone: "", notify_phone: false, date_of_birth: "", gender: "", blood_type: "", weight_kg: "", height_cm: "", address: "", allergies: "", medical_history: "", medications: "", notes: "" };
const BLOOD = ["A", "B", "AB", "O", "Tidak tahu"];

export default function Profile() {
  const { applySession } = useAuth();
  const location = useLocation();
  const [form, setForm] = useState(EMPTY);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api("/auth/profile")
      .then(({ user, profile }) => {
        setForm({
          ...EMPTY,
          name: user.name,
          phone: user.phone || "",
          ...Object.fromEntries(Object.entries(profile || {}).filter(([k]) => k in EMPTY).map(([k, v]) => [k, v ?? ""])),
        });
        setLoaded(true);
      })
      .catch((e) => setError(e.message));
  }, []);

  const set = (k) => (e) => { setSaved(false); setForm({ ...form, [k]: e.target.value }); };
  const age = ageFrom(form.date_of_birth);
  const bmi = age != null && age >= 18 ? bmiFrom(form.weight_kg, form.height_cm) : null;

  async function onSubmit(e) {
    e.preventDefault();
    setError("");
    setSaved(false);
    setSaving(true);
    try {
      const data = await api("/auth/profile", { method: "PUT", body: form });
      applySession(data.token, data.user);
      setSaved(true);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  if (!loaded) return error ? <p className="alert alert-error">{error}</p> : <p className="muted">Memuat...</p>;

  return (
    <form onSubmit={onSubmit} className="profile">
      <h1>Profil dan rekam medis</h1>
      {location.state?.welcome && (
        <p className="alert alert-ok">Akun berhasil dibuat. Lengkapi rekam medis dasar di bawah agar dokter bisa mempersiapkan kunjungan Anda. Bagian ini boleh diisi nanti.</p>
      )}
      <p className="muted">Data ini hanya dilihat oleh admin klinik dan dokter yang menangani janji temu Anda.</p>

      <section className="panel">
        <h2>Data diri</h2>
        <label>Nama lengkap<input required value={form.name} onChange={set("name")} /></label>
        <div className="form-row">
          <label>Nomor WhatsApp
            <input type="tel" inputMode="tel" required value={form.phone} onChange={set("phone")} placeholder="Contoh: 081234567890" />
          </label>
          <label>Jenis kelamin
            <select value={form.gender} onChange={set("gender")}>
              <option value="">Belum diisi</option>
              <option value="L">Laki-laki</option>
              <option value="P">Perempuan</option>
            </select>
          </label>
        </div>
        <div className="form-row">
          <label>Tanggal lahir
            <input type="date" required max={todayISO(0)} value={form.date_of_birth} onChange={set("date_of_birth")} />
            {age != null && <span className="field-hint">Umur Anda: {age} tahun</span>}
          </label>
          <label>Golongan darah
            <select value={form.blood_type} onChange={set("blood_type")}>
              <option value="">Belum diisi</option>
              {BLOOD.map((b) => <option key={b} value={b}>{b}</option>)}
            </select>
          </label>
        </div>
        <div className="form-row">
          <label>Berat badan (kg)
            <input type="number" inputMode="decimal" min="1" max="500" step="0.1" value={form.weight_kg} onChange={set("weight_kg")} placeholder="Contoh: 65" />
          </label>
          <label>Tinggi badan (cm)
            <input type="number" inputMode="decimal" min="30" max="260" step="0.1" value={form.height_cm} onChange={set("height_cm")} placeholder="Contoh: 165" />
            {bmi != null && <span className="field-hint">Indeks massa tubuh (IMT): {bmi}</span>}
          </label>
        </div>
        <label>Alamat<input value={form.address} onChange={set("address")} /></label>
        <label className="consent">
          <input type="checkbox" checked={Boolean(form.notify_phone)} onChange={(e) => { setSaved(false); setForm({ ...form, notify_phone: e.target.checked }); }} />
          <span>Kirim pemberitahuan janji temu (disetujui, ditolak, atau dibatalkan) ke nomor WhatsApp di atas. Pesan tidak memuat keluhan atau data medis.</span>
        </label>
      </section>

      <section className="panel">
        <h2>Rekam medis dasar</h2>
        <label>Alergi (obat, makanan, dll.)
          <textarea rows={2} value={form.allergies} onChange={set("allergies")} placeholder="Contoh: alergi penisilin, alergi udang. Kosongkan jika tidak ada." />
        </label>
        <label>Riwayat penyakit
          <textarea rows={3} value={form.medical_history} onChange={set("medical_history")} placeholder="Contoh: asma sejak kecil, hipertensi, pernah operasi usus buntu tahun 2019." />
        </label>
        <label>Obat yang sedang rutin dikonsumsi
          <textarea rows={2} value={form.medications} onChange={set("medications")} placeholder="Contoh: amlodipine 5 mg setiap pagi." />
        </label>
        <label>Catatan lain
          <textarea rows={2} value={form.notes} onChange={set("notes")} placeholder="Contoh: sedang hamil 5 bulan, atau riwayat penyakit keluarga." />
        </label>
      </section>

      {error && <p className="alert alert-error">{error}</p>}
      {saved && <p className="alert alert-ok">Profil tersimpan.</p>}
      <div className="actions">
        <button className="btn btn-primary" disabled={saving}>{saving ? "Menyimpan..." : "Simpan profil"}</button>
        <Link className="btn btn-quiet" to="/dokter">Cari dokter</Link>
      </div>
    </form>
  );
}
