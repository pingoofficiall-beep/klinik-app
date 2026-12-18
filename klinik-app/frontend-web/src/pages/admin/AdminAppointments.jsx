import { Fragment, useEffect, useMemo, useState } from "react";
import { api, formatDate, todayISO, STATUS_LABEL } from "../../services/api";
import StatusBadge from "../../components/StatusBadge";
import PatientInfo from "../../components/PatientInfo";
import NotificationLog from "../../components/NotificationLog";
import Icon from "../../components/icons";
import WhatsAppButton from "../../components/WhatsAppButton";
import useContacts from "../../components/useContacts";

export default function AdminAppointments({ onReview }) {
  const [filters, setFilters] = useState({ date: "", status: "" });
  const [q, setQ] = useState("");
  const [items, setItems] = useState(null);
  const [open, setOpen] = useState(null);
  const [error, setError] = useState("");
  const { patientPhone, doctorPhone } = useContacts();

  const load = () => {
    const p = new URLSearchParams();
    Object.entries(filters).forEach(([k, v]) => v && p.set(k, v));
    setError("");
    api(`/appointments?${p}`).then(setItems).catch((e) => setError(e.message));
  };
  useEffect(load, [filters]); // eslint-disable-line

  const shown = useMemo(() => {
    const term = q.trim().toLowerCase();
    if (!items) return null;
    return term ? items.filter((a) => `${a.patient_name} ${a.doctor_name}`.toLowerCase().includes(term)) : items;
  }, [items, q]);

  async function cancel(id) {
    if (!window.confirm("Batalkan janji temu ini?")) return;
    try {
      await api(`/appointments/${id}/cancel`, { method: "PATCH" });
      load();
    } catch (e) {
      setError(e.message);
    }
  }

  return (
    <>
      <header className="dash-head">
        <div>
          <h1>Semua janji temu</h1>
          <p className="muted">Menampilkan sampai 200 janji temu terbaru sesuai filter.</p>
        </div>
      </header>

      <div className="toolbar">
        <div className="chips" role="group" aria-label="Filter status">
          <button className={`chip ${filters.status === "" ? "chip-on" : ""}`} aria-pressed={filters.status === ""} onClick={() => setFilters({ ...filters, status: "" })}>Semua</button>
          {Object.entries(STATUS_LABEL).map(([k, v]) => (
            <button key={k} className={`chip ${filters.status === k ? "chip-on" : ""}`} aria-pressed={filters.status === k} onClick={() => setFilters({ ...filters, status: k })}>{v}</button>
          ))}
        </div>
        <div className="toolbar-row">
          <div className="search search-small">
            <Icon name="search" size={18} />
            <input type="search" placeholder="Cari pasien atau dokter" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Cari pasien atau dokter" />
          </div>
          <input type="date" value={filters.date} onChange={(e) => setFilters({ ...filters, date: e.target.value })} aria-label="Filter tanggal" />
          <button className="btn btn-quiet" onClick={() => setFilters({ ...filters, date: todayISO() })}>Hari ini</button>
          {filters.date && <button className="btn btn-quiet" onClick={() => setFilters({ ...filters, date: "" })}>Semua tanggal</button>}
        </div>
      </div>

      {error && <p className="alert alert-error">{error}</p>}
      {shown?.length === 0 && <p className="empty-note card"><Icon name="search" size={18} /> Tidak ada janji temu yang cocok dengan filter.</p>}
      {shown?.length > 0 && (
        <div className="table-wrap">
          <table className="table-modern">
            <thead><tr><th>Tanggal</th><th>Jam</th><th>Pasien</th><th>Dokter</th><th>Status</th><th>Hubungi</th><th><span className="sr-only">Aksi</span></th></tr></thead>
            <tbody>
              {shown.map((a) => (
                <Fragment key={a.id}>
                  <tr className={open === a.id ? "row-open" : ""}>
                    <td>{formatDate(a.appointment_date)}</td>
                    <td className="tnum">{a.start_time.slice(0, 5)}</td>
                    <td>{a.patient_name}</td>
                    <td>{a.doctor_name}</td>
                    <td><StatusBadge status={a.status} /></td>
                    <td>
                      <div className="contact-btns">
                        <WhatsAppButton phone={patientPhone(a)} label="Pasien" title={`Chat WhatsApp pasien ${a.patient_name}`} text={`Halo ${a.patient_name}, kami dari Klinik Sehat mengenai janji temu Anda dengan ${a.doctor_name} pada ${formatDate(a.appointment_date)} pukul ${a.start_time.slice(0, 5)}. `} />
                        <WhatsAppButton phone={doctorPhone(a)} label="Dokter" title={`Chat WhatsApp ${a.doctor_name}`} text={`Selamat ${a.doctor_name}, dari admin Klinik Sehat mengenai janji temu pasien ${a.patient_name} pada ${formatDate(a.appointment_date)} pukul ${a.start_time.slice(0, 5)}. `} />
                      </div>
                    </td>
                    <td className="row-actions">
                      {a.status === "pending" && <button className="btn btn-small btn-primary" onClick={onReview}>Tinjau</button>}
                      {a.status === "confirmed" && <button className="btn btn-small btn-quiet" onClick={() => cancel(a.id)}>Batalkan</button>}
                      <button className="btn btn-small btn-quiet" aria-expanded={open === a.id} onClick={() => setOpen(open === a.id ? null : a.id)}>{open === a.id ? "Tutup" : "Detail"}</button>
                    </td>
                  </tr>
                  {open === a.id && (
                    <tr className="detail-row">
                      <td colSpan={7}>
                        <div className="detail-box">
                          <p><strong>Keluhan:</strong> {a.complaint || "-"}</p>
                          {a.admin_note && <p><strong>Catatan admin:</strong> {a.admin_note}</p>}
                          <p className="muted">Antrean No. {a.queue_no}</p>
                          <PatientInfo info={a.patient_snapshot} />
                          <NotificationLog appointmentId={a.id} />
                        </div>
                      </td>
                    </tr>
                  )}
                </Fragment>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
