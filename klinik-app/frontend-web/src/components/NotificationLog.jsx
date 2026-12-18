import { useEffect, useState } from "react";
import { api } from "../services/api";

const TYPE = { requested: "Permintaan diterima", confirmed: "Disetujui", rejected: "Ditolak", cancelled: "Dibatalkan", admin_new_request: "Untuk admin" };
const STATUS = {
  sent: { text: "Diserahkan ke penyedia", cls: "nl-ok" },
  logged: { text: "Simulasi (tidak terkirim sungguhan)", cls: "nl-sim" },
  failed: { text: "Gagal", cls: "nl-bad" },
};

// Riwayat pemberitahuan (email dan WhatsApp) untuk satu janji temu. Hanya admin yang boleh melihat.
export default function NotificationLog({ appointmentId }) {
  const [rows, setRows] = useState(null);
  const [error, setError] = useState("");
  useEffect(() => {
    api(`/notifications?appointment_id=${appointmentId}`).then(setRows).catch((e) => setError(e.message));
  }, [appointmentId]);

  return (
    <div className="notif-log">
      <h4>Riwayat pemberitahuan</h4>
      {error && <p className="muted">Tidak dapat dimuat: {error}</p>}
      {rows === null && !error && <p className="muted">Memuat...</p>}
      {rows?.length === 0 && <p className="muted">Belum ada pemberitahuan tercatat.</p>}
      <ul>
        {rows?.map((r) => {
          const st = STATUS[r.status] || { text: r.status, cls: "" };
          return (
            <li key={r.id}>
              <span className="nl-ch">{r.channel === "whatsapp" ? "WhatsApp" : "Email"}</span>
              <span>{TYPE[r.type] || r.type}</span>
              <span className={st.cls}>{st.text}</span>
              {r.status === "failed" && r.error && <span className="muted">({r.error})</span>}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
