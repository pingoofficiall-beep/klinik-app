import { Fragment, useEffect, useMemo, useState } from "react";
import { api, GENDER_LABEL } from "../../services/api";
import PatientInfo from "../../components/PatientInfo";
import Icon from "../../components/icons";
import WhatsAppButton from "../../components/WhatsAppButton";

const PAGE = 15;
const initials = (name) => name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join("");
const fmtDate = (d) => (d ? new Date(`${String(d).slice(0, 10)}T00:00:00`).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" }) : "-");
const daysAgo = (n) => Date.now() - n * 24 * 60 * 60 * 1000;

function Kpi({ icon, label, value, tone = "teal" }) {
  return (
    <div className="kpi">
      <span className={`kpi-icon kpi-${tone}`}><Icon name={icon} size={22} /></span>
      <span className="kpi-text"><span className="kpi-label">{label}</span><span className="kpi-value">{value}</span></span>
    </div>
  );
}

export default function AdminPatients() {
  const [patients, setPatients] = useState(null);
  const [counts, setCounts] = useState({});
  const [q, setQ] = useState("");
  const [gender, setGender] = useState("");
  const [open, setOpen] = useState(null);
  const [limit, setLimit] = useState(PAGE);
  const [error, setError] = useState("");

  useEffect(() => {
    api("/auth/patients").then(setPatients).catch((e) => setError(e.message));
    // Rekap janji hanya pelengkap; jika gagal, tabel tetap tampil tanpa angka janji.
    api("/appointments/stats/patients")
      .then((rows) => setCounts(Object.fromEntries(rows.map((r) => [r.patient_id, r]))))
      .catch(() => {});
  }, []);

  useEffect(() => { setLimit(PAGE); }, [q, gender]);

  const shown = useMemo(() => {
    if (!patients) return null;
    const term = q.trim().toLowerCase();
    return patients.filter((p) => {
      if (gender && p.profile.gender !== gender) return false;
      return !term || `${p.name} ${p.email} ${p.phone || ""}`.toLowerCase().includes(term);
    });
  }, [patients, q, gender]);

  const kpi = useMemo(() => {
    if (!patients) return null;
    const since = daysAgo(30);
    return {
      total: patients.length,
      fresh: patients.filter((p) => new Date(String(p.created_at).replace(" ", "T")).getTime() >= since).length,
      booked: patients.filter((p) => counts[p.id]).length,
      allergy: patients.filter((p) => p.profile.allergies).length,
    };
  }, [patients, counts]);

  // info dalam bentuk yang dipakai komponen PatientInfo
  const infoOf = (p) => ({ ...p.profile, phone: p.phone });

  if (error) return <p className="alert alert-error">{error}</p>;
  if (!patients) return <p className="muted">Memuat data pasien...</p>;

  return (
    <>
      <header className="dash-head">
        <div>
          <h1>Data pasien</h1>
          <p className="muted">Pasien yang terdaftar di Klinik Sehat beserta data diri dan rekam medis dasar. Data ini bersifat rahasia, hanya untuk keperluan pelayanan.</p>
        </div>
      </header>

      <div className="kpi-grid">
        <Kpi icon="users" tone="teal" label="Total pasien" value={kpi.total} />
        <Kpi icon="plus" tone="green" label="Baru 30 hari terakhir" value={kpi.fresh} />
        <Kpi icon="calendar" tone="navy" label="Pernah booking" value={kpi.booked} />
        <Kpi icon="alert" tone="amber" label="Mencatat alergi" value={kpi.allergy} />
      </div>

      <div className="toolbar">
        <div className="toolbar-row">
          <div className="search search-small">
            <Icon name="search" size={18} />
            <input type="search" placeholder="Cari nama, email, atau nomor HP" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Cari pasien" />
          </div>
          <div className="chips chips-inline" role="group" aria-label="Filter jenis kelamin">
            {[["", "Semua"], ["L", GENDER_LABEL.L], ["P", GENDER_LABEL.P]].map(([k, v]) => (
              <button key={k || "all"} className={`chip ${gender === k ? "chip-on" : ""}`} aria-pressed={gender === k} onClick={() => setGender(k)}>{v}</button>
            ))}
          </div>
        </div>
      </div>

      {shown.length === 0 && (
        <p className="empty-note card">
          <Icon name="search" size={18} /> {patients.length === 0 ? "Belum ada pasien yang mendaftar." : "Tidak ada pasien yang cocok dengan pencarian."}
        </p>
      )}

      {shown.length > 0 && (
        <>
          <div className="table-wrap">
            <table className="table-modern">
              <thead>
                <tr><th>Pasien</th><th>Umur / JK</th><th>Gol. darah</th><th>No. HP</th><th>Janji temu</th><th>Terdaftar</th><th><span className="sr-only">Aksi</span></th></tr>
              </thead>
              <tbody>
                {shown.slice(0, limit).map((p) => {
                  const c = counts[p.id];
                  const isOpen = open === p.id;
                  return (
                    <Fragment key={p.id}>
                      <tr className={isOpen ? "row-open" : ""}>
                        <td>
                          <div className="pt-cell">
                            <span className="avatar-sm">{initials(p.name)}</span>
                            <div>
                              <strong>{p.name}</strong>
                              <span className="muted">{p.email}</span>
                            </div>
                          </div>
                        </td>
                        <td>
                          {p.profile.age != null ? `${p.profile.age} th` : "-"}
                          {p.profile.gender ? ` · ${p.profile.gender}` : ""}
                          {p.profile.allergies && <span className="pill pill-warn" title="Pasien mencatat alergi">Alergi</span>}
                        </td>
                        <td className="tnum">{p.profile.blood_type || "-"}</td>
                        <td><WhatsAppButton phone={p.phone} text={`Halo ${p.name}, kami dari Klinik Sehat. `} /></td>
                        <td>{c ? <><strong className="tnum">{c.total}</strong> <span className="muted">· terakhir {fmtDate(c.last_date)}</span></> : <span className="muted">Belum ada</span>}</td>
                        <td>{fmtDate(p.created_at)}</td>
                        <td className="row-actions">
                          <button className="btn btn-small btn-quiet" aria-expanded={isOpen} onClick={() => setOpen(isOpen ? null : p.id)}>{isOpen ? "Tutup" : "Detail"}</button>
                        </td>
                      </tr>
                      {isOpen && (
                        <tr className="detail-row">
                          <td colSpan={7}>
                            <div className="detail-box">
                              <PatientInfo info={infoOf(p)} />
                              <p><strong>Alamat:</strong> {p.profile.address || "-"}</p>
                              <p className="muted">
                                {c ? `${c.total} janji temu, ${c.completed} selesai. ` : "Belum pernah membuat janji temu. "}
                                Pemberitahuan lewat nomor HP: {p.profile.notify_phone ? "disetujui pasien" : "belum disetujui"}.
                              </p>
                            </div>
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="pager">
            <span className="muted">Menampilkan {Math.min(limit, shown.length)} dari {shown.length} pasien</span>
            {shown.length > limit && <button className="btn btn-quiet" onClick={() => setLimit(limit + PAGE)}>Tampilkan lebih banyak</button>}
          </div>
        </>
      )}
    </>
  );
}
