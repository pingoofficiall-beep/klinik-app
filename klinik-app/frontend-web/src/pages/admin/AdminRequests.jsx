import { useEffect, useState } from "react";
import { api, formatDate } from "../../services/api";
import StatusBadge from "../../components/StatusBadge";
import PatientInfo from "../../components/PatientInfo";
import Icon from "../../components/icons";
import WhatsAppButton from "../../components/WhatsAppButton";
import useContacts from "../../components/useContacts";

export default function AdminRequests({ onChanged }) {
  const [items, setItems] = useState(null);
  const [notes, setNotes] = useState({});
  const [busy, setBusy] = useState(null);
  const [error, setError] = useState("");
  const [done, setDone] = useState("");
  const { patientPhone, doctorPhone } = useContacts();

  const load = () => api("/appointments?status=pending").then(setItems).catch((e) => setError(e.message));
  useEffect(() => { load(); }, []);

  async function decide(a, kind) {
    setError(""); setDone("");
    const note = (notes[a.id] || "").trim();
    if (kind === "reject" && note.length < 3) {
      setError(`Isi alasan penolakan untuk ${a.patient_name} pada kolom catatan dulu.`);
      return;
    }
    setBusy(a.id);
    try {
      await api(`/appointments/${a.id}/${kind}`, { method: "PATCH", body: { note } });
      setDone(kind === "approve" ? `Permintaan ${a.patient_name} disetujui. Pasien dikabari lewat email.` : `Permintaan ${a.patient_name} ditolak. Jam dilepas dan pasien dikabari lewat email.`);
      await load();
      onChanged();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(null);
    }
  }

  const when = (ts) => new Date(String(ts).replace(" ", "T")).toLocaleString("id-ID", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

  return (
    <>
      <header className="dash-head">
        <div>
          <h1>Permintaan janji temu</h1>
          <p className="muted">Hubungi dokter yang bersangkutan terlebih dahulu. Jika dokter bisa, setujui. Jika tidak, tolak dan tulis alasannya.</p>
        </div>
      </header>
      {error && <p className="alert alert-error">{error}</p>}
      {done && <p className="alert alert-ok">{done}</p>}
      {items === null && !error && <p className="muted">Memuat...</p>}
      {items?.length === 0 && <p className="empty-note card"><Icon name="check" size={18} /> Tidak ada permintaan yang menunggu. Semua sudah diputuskan.</p>}
      <ul className="request-list">
        {items?.map((a) => (
          <li key={a.id} className="request-card">
            <div className="request-head">
              <div>
                <h2>{a.patient_name}</h2>
                <p className="muted">Diajukan {when(a.created_at)}</p>
              </div>
              <StatusBadge status={a.status} />
            </div>
            <p className="request-when"><strong>{a.doctor_name}</strong> · {formatDate(a.appointment_date)}, pukul {a.start_time.slice(0, 5)}</p>
            <div className="contact-row">
              <span className="muted">Hubungi lewat WhatsApp:</span>
              <WhatsAppButton phone={doctorPhone(a)} label={`Dokter (${doctorPhone(a) || "-"})`} title={`Chat WhatsApp ${a.doctor_name}`} text={`Selamat ${a.doctor_name}, dari admin Klinik Sehat. Ada permintaan janji temu pasien ${a.patient_name} pada ${formatDate(a.appointment_date)} pukul ${a.start_time.slice(0, 5)}. Apakah dokter bisa hadir? `} />
              <WhatsAppButton phone={patientPhone(a)} label={`Pasien (${patientPhone(a) || "-"})`} title={`Chat WhatsApp pasien ${a.patient_name}`} text={`Halo ${a.patient_name}, kami dari Klinik Sehat mengenai permintaan janji temu Anda dengan ${a.doctor_name} pada ${formatDate(a.appointment_date)} pukul ${a.start_time.slice(0, 5)}. `} />
            </div>
            <p><strong>Keluhan:</strong> {a.complaint}</p>
            <details className="med-details" open>
              <summary>Data pasien dan rekam medis</summary>
              <PatientInfo info={a.patient_snapshot} />
            </details>
            <label>Catatan untuk pasien <span className="field-hint">(wajib jika ditolak; dikirim lewat WhatsApp dan email, jadi jangan menulis data medis)</span>
              <textarea rows={2} value={notes[a.id] || ""} onChange={(e) => setNotes({ ...notes, [a.id]: e.target.value })} placeholder="Contoh: dokter hadir, atau dokter sedang ada tindakan pada jam tersebut." />
            </label>
            <div className="actions">
              <button className="btn btn-primary" disabled={busy === a.id} onClick={() => decide(a, "approve")}>Dokter bisa, setujui</button>
              <button className="btn btn-danger" disabled={busy === a.id} onClick={() => decide(a, "reject")}>Dokter tidak bisa, tolak</button>
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}
