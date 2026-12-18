import { useEffect, useState } from "react";
import { api, formatDate, todayISO, GENDER_LABEL } from "../services/api";
import StatusBadge from "../components/StatusBadge";
import PatientInfo from "../components/PatientInfo";
import Icon from "../components/icons";

const addDays = (dateStr, n) => {
  const d = new Date(`${dateStr}T00:00:00`);
  d.setDate(d.getDate() + n);
  return d.toLocaleDateString("sv-SE");
};
const weekStart = (dateStr) => {
  const d = new Date(`${dateStr}T00:00:00`);
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); // mundur ke hari Senin
  return d.toLocaleDateString("sv-SE");
};
const greeting = () => {
  const h = new Date().getHours();
  return h < 11 ? "Selamat pagi" : h < 15 ? "Selamat siang" : h < 18 ? "Selamat sore" : "Selamat malam";
};
const initials = (name) =>
  name.replace(/^(dr|drg)\.?\s+/i, "").split(/[\s,]+/).filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join("");

function Avatar({ doctor }) {
  const [failed, setFailed] = useState(false);
  return (
    <span className="avatar-xl">
      {doctor.photo_url && !failed ? <img src={doctor.photo_url} alt="" onError={() => setFailed(true)} /> : initials(doctor.name)}
    </span>
  );
}

export default function DoctorToday() {
  const [date, setDate] = useState(todayISO());
  const [data, setData] = useState(null);
  const [week, setWeek] = useState([]);
  const [error, setError] = useState("");

  const start = weekStart(date);
  const loadDay = () => {
    setError("");
    api(`/appointments/doctor/today?date=${date}`).then(setData).catch((e) => { setData(null); setError(e.message); });
  };
  const loadWeek = () => api(`/appointments/doctor/week?start=${start}`).then(setWeek).catch(() => setWeek([]));
  useEffect(loadDay, [date]); // eslint-disable-line
  useEffect(() => { loadWeek(); }, [start]); // eslint-disable-line

  async function mark(id, status) {
    try {
      await api(`/appointments/${id}/status`, { method: "PATCH", body: { status } });
      loadDay(); loadWeek();
    } catch (e) {
      setError(e.message);
    }
  }

  const appts = data?.appointments ?? [];
  const done = appts.filter((a) => a.status === "completed").length;
  const waiting = appts.filter((a) => a.status === "confirmed").length;
  const noShow = appts.filter((a) => a.status === "no_show").length;
  const next = appts.find((a) => a.status === "confirmed");
  const withAllergy = appts.filter((a) => a.patient_snapshot?.allergies && a.status === "confirmed");
  const pct = appts.length ? Math.round((done / appts.length) * 100) : 0;
  const isToday = date === todayISO();

  if (error && !data) return <div className="doc-dash"><p className="alert alert-error">{error}</p></div>;
  if (!data) return <div className="doc-dash"><p className="muted">Memuat...</p></div>;

  const ageGender = (s) => [s?.age != null ? `${s.age} tahun` : null, GENDER_LABEL[s?.gender]].filter(Boolean).join(", ");

  return (
    <div className="doc-dash">
      <header className="doc-hero">
        <Avatar doctor={data.doctor} />
        <div className="doc-hero-text">
          <p className="doc-hello">{greeting()}</p>
          <h1>{data.doctor.name}</h1>
          <p>{data.doctor.specialization}</p>
        </div>
        <dl className="doc-stats">
          <div><dt>Pasien</dt><dd>{appts.length}</dd></div>
          <div><dt>Menunggu</dt><dd>{waiting}</dd></div>
          <div><dt>Selesai</dt><dd>{done}</dd></div>
          <div><dt>Tidak hadir</dt><dd>{noShow}</dd></div>
        </dl>
      </header>

      <section className="week-strip" aria-label="Pilih tanggal">
        <button className="icon-btn" onClick={() => setDate(addDays(date, -7))} aria-label="Minggu sebelumnya"><Icon name="chevL" /></button>
        <ul>
          {(week.length ? week : Array.from({ length: 7 }, (_, i) => ({ date: addDays(start, i), total: 0 }))).map((d) => {
            const dt = new Date(`${d.date}T00:00:00`);
            return (
              <li key={d.date}>
                <button className={`day-btn ${d.date === date ? "day-btn-on" : ""} ${d.date === todayISO() ? "day-btn-today" : ""}`} aria-pressed={d.date === date} onClick={() => setDate(d.date)}>
                  <span>{dt.toLocaleDateString("id-ID", { weekday: "short" })}</span>
                  <strong>{dt.getDate()}</strong>
                  <em className={d.total ? "day-count" : "day-count day-count-zero"}>{d.total ? `${d.total} pasien` : "kosong"}</em>
                </button>
              </li>
            );
          })}
        </ul>
        <button className="icon-btn" onClick={() => setDate(addDays(date, 7))} aria-label="Minggu berikutnya"><Icon name="chevR" /></button>
        {!isToday && <button className="btn btn-quiet" onClick={() => setDate(todayISO())}>Hari ini</button>}
      </section>

      {error && <p className="alert alert-error">{error}</p>}

      <div className="doc-title-row">
        <h2>{isToday ? "Jadwal hari ini" : "Jadwal"}, {formatDate(date)}</h2>
        {appts.length > 0 && (
          <div className="progress" role="progressbar" aria-valuenow={pct} aria-valuemin="0" aria-valuemax="100" aria-label="Pasien selesai">
            <span className="progress-bar" style={{ width: `${pct}%` }} />
            <small>{done} dari {appts.length} selesai</small>
          </div>
        )}
      </div>

      {appts.length === 0 ? (
        <p className="empty-note card"><Icon name="calendar" size={18} /> Tidak ada pasien yang disetujui pada tanggal ini.</p>
      ) : (
        <div className="doc-grid">
          <ol className="timeline">
            {appts.map((a) => (
              <li key={a.id} className={`tl-item tl-${a.status}`}>
                <div className="tl-time">{a.start_time.slice(0, 5)}</div>
                <div className="tl-card">
                  <div className="tl-head">
                    <div>
                      <h3>{a.patient_name}</h3>
                      <p className="muted">{ageGender(a.patient_snapshot) || "Data pasien tidak tersedia"} · Antrean No. {a.queue_no}</p>
                    </div>
                    <StatusBadge status={a.status} />
                  </div>
                  <p><strong>Keluhan:</strong> {a.complaint || "-"}</p>
                  {a.patient_snapshot?.allergies && <p className="allergy-tag"><Icon name="alert" size={15} /> Alergi: {a.patient_snapshot.allergies}</p>}
                  <details className="med-details">
                    <summary>Data pasien dan rekam medis</summary>
                    <PatientInfo info={a.patient_snapshot} />
                  </details>
                  {a.status === "confirmed" && (
                    <div className="actions">
                      <button className="btn btn-primary" onClick={() => mark(a.id, "completed")}><Icon name="check" size={16} /> Tandai selesai</button>
                      <button className="btn btn-quiet" onClick={() => mark(a.id, "no_show")}>Tidak hadir</button>
                    </div>
                  )}
                </div>
              </li>
            ))}
          </ol>

          <aside className="doc-side">
            <section className={`card next-card ${next ? "" : "next-done"}`}>
              <h2>{next ? (isToday ? "Pasien berikutnya" : "Pasien pertama") : "Semua pasien sudah ditangani"}</h2>
              {next ? (
                <>
                  <p className="next-time">{next.start_time.slice(0, 5)}</p>
                  <p className="next-name">{next.patient_name}</p>
                  <p className="muted">{ageGender(next.patient_snapshot)}</p>
                  <p className="next-complaint">{next.complaint}</p>
                  {next.patient_snapshot?.allergies && <p className="allergy-tag"><Icon name="alert" size={15} /> {next.patient_snapshot.allergies}</p>}
                  <button className="btn btn-primary btn-block" onClick={() => mark(next.id, "completed")}>Tandai selesai</button>
                </>
              ) : (
                <p className="muted"><Icon name="check" size={16} /> Tidak ada pasien yang menunggu pada tanggal ini.</p>
              )}
            </section>

            {withAllergy.length > 0 && (
              <section className="card allergy-card">
                <h2><Icon name="alert" size={18} /> Perhatian alergi</h2>
                <ul>
                  {withAllergy.map((a) => (
                    <li key={a.id}><strong>{a.patient_name}</strong><span>{a.patient_snapshot.allergies}</span></li>
                  ))}
                </ul>
              </section>
            )}
          </aside>
        </div>
      )}
    </div>
  );
}
