import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function Login({ staff = false }) {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ email: "", password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function onSubmit(e) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const user = await login(form.email, form.password);
      const home = { admin: "/admin", doctor: "/praktik" }[user.role];
      navigate(home || location.state?.from || "/", { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <form className="panel narrow" onSubmit={onSubmit}>
      <h1>{staff ? "Masuk staf klinik" : "Masuk"}</h1>
      {staff && <p className="flow-note">Halaman ini untuk <strong>admin</strong> dan <strong>dokter</strong>. Setelah masuk, Anda langsung diarahkan ke panel yang sesuai.</p>}
      {error && <p className="alert alert-error">{error}</p>}
      <label>Email
        <input type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
      </label>
      <label>Password
        <input type="password" required value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
      </label>
      <button className="btn btn-primary" disabled={loading}>{loading ? "Memeriksa..." : "Masuk"}</button>
      {staff ? (
        <p className="muted">Anda pasien? <Link to="/login">Masuk di sini</Link></p>
      ) : (
        <>
          <p className="muted">Belum punya akun? <Link to="/register">Daftar sebagai pasien</Link></p>
          <p className="muted staff-link">Admin atau dokter? <Link to="/staf">Masuk sebagai staf</Link></p>
        </>
      )}
    </form>
  );
}
