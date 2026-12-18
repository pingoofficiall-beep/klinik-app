import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { todayISO } from "../services/api";

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: "", email: "", phone: "", date_of_birth: "", gender: "", weight_kg: "", height_cm: "", notify_phone: true, password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  async function onSubmit(e) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await register(form);
      navigate("/profil", { replace: true, state: { welcome: true } });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <form className="panel narrow" onSubmit={onSubmit}>
      <h1>Buat akun pasien</h1>
      {error && <p className="alert alert-error">{error}</p>}
      <label>Nama lengkap<input required value={form.name} onChange={set("name")} /></label>
      <label>Email<input type="email" required value={form.email} onChange={set("email")} /></label>
      <label>Nomor WhatsApp
        <input type="tel" inputMode="tel" required value={form.phone} onChange={set("phone")} placeholder="Contoh: 081234567890" />
        <span className="field-hint">Nomor seluler Indonesia yang aktif. Admin menghubungi Anda lewat nomor ini.</span>
      </label>
      <label className="consent">
        <input type="checkbox" checked={form.notify_phone} onChange={(e) => setForm({ ...form, notify_phone: e.target.checked })} />
        <span>Kirim pemberitahuan (disetujui atau ditolaknya janji temu) ke nomor ini lewat WhatsApp. Anda bisa mematikannya kapan saja di Profil.</span>
      </label>
      <div className="form-row">
        <label>Tanggal lahir<input type="date" required max={todayISO(0)} value={form.date_of_birth} onChange={set("date_of_birth")} /></label>
        <label>Jenis kelamin
          <select required value={form.gender} onChange={set("gender")}>
            <option value="">Pilih</option>
            <option value="L">Laki-laki</option>
            <option value="P">Perempuan</option>
          </select>
        </label>
      </div>
      <div className="form-row">
        <label>Berat badan (kg) <span className="field-hint">(opsional)</span>
          <input type="number" inputMode="decimal" min="1" max="500" step="0.1" value={form.weight_kg} onChange={set("weight_kg")} placeholder="Contoh: 65" />
        </label>
        <label>Tinggi badan (cm) <span className="field-hint">(opsional)</span>
          <input type="number" inputMode="decimal" min="30" max="260" step="0.1" value={form.height_cm} onChange={set("height_cm")} placeholder="Contoh: 165" />
        </label>
      </div>
      <label>Password (minimal 8 karakter)<input type="password" required minLength={8} value={form.password} onChange={set("password")} /></label>
      <button className="btn btn-primary" disabled={loading}>{loading ? "Menyimpan..." : "Daftar"}</button>
      <p className="muted">Sudah punya akun? <Link to="/login">Masuk</Link></p>
    </form>
  );
}
