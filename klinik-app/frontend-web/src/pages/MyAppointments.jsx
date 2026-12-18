import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { api, formatDate } from "../services/api";
import StatusBadge from "../components/StatusBadge";

export default function MyAppointments() {
  const location = useLocation();
  const [items, setItems] = useState(null);
  const [error, setError] = useState("");

  const load = () => api("/appointments/me").then(setItems).catch((e) => setError(e.message));
  useEffect(() => { load(); }, []);

  async function cancel(a) {
    const msg = a.status === "pending" ? "Batalkan permintaan janji temu ini?" : "Batalkan janji temu ini?";
    if (!window.confirm(msg)) return;
    setError("");
    try {
      await api(`/appointments/${a.id}/cancel`, { method: "PATCH" });
      load();
    } catch (e) {
      setError(e.message);
    }
  }

  return (
    <>
      <h1>Janji temu saya</h1>
      {location.state?.justRequested && (
        <p className="alert alert-ok">
          Permintaan terkirim. Admin akan menghubungi dokter.{" "}
          {location.state.notifyTo
            ? <>Hasilnya kami kabari lewat WhatsApp ke {location.state.notifyTo.slice(0, 4)}****{location.state.notifyTo.slice(-3)} dan email.</>
            : <>Hasilnya kami kabari lewat email, dan bisa Anda cek di halaman ini.</>}
        </p>
      )}
      {error && <p className="alert alert-error">{error}</p>}
      {items === null && !error && <p className="muted">Memuat...</p>}
      {items?.length === 0 && <p className="muted">Anda belum punya janji temu. Pilih dokter di halaman Dokter.</p>}
      <ul className="appt-list">
        {items?.map((a) => (
          <li key={a.id}>
            <div>
              <h2>{a.doctor_name}</h2>
              <p>{formatDate(a.appointment_date)}, pukul {a.start_time.slice(0, 5)}</p>
              <p className="muted">
                {a.status === "confirmed" || a.status === "completed" ? `Antrean No. ${a.queue_no} · ` : ""}
                Keluhan: {a.complaint || "-"}
              </p>
              {a.status === "pending" && <p className="note">Menunggu admin menghubungi dokter. Jam ini sudah ditahan untuk Anda.</p>}
              {a.status === "rejected" && <p className="note note-bad">Alasan: {a.admin_note}</p>}
              {a.status === "confirmed" && a.admin_note && <p className="note">Catatan admin: {a.admin_note}</p>}
            </div>
            <div className="appt-side">
              <StatusBadge status={a.status} />
              {a.status === "completed" && <Link className="btn btn-quiet" to={`/dokter/${a.doctor_id}#ulasan`}>Beri ulasan</Link>}
              {["pending", "confirmed"].includes(a.status) && (
                <button className="btn btn-quiet" onClick={() => cancel(a)}>
                  {a.status === "pending" ? "Batalkan permintaan" : "Batalkan"}
                </button>
              )}
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}
