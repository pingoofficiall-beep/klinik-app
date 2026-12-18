import { useEffect, useState } from "react";
import { api, formatDate, todayISO, STATUS_LABEL } from "../../services/api";
import { useAuth } from "../../context/AuthContext";
import Icon from "../../components/icons";
import { BarChart, Donut } from "../../components/charts";
import StatusBadge from "../../components/StatusBadge";

const STATUS_COLOR = { pending: "#d9822b", confirmed: "#0b7a5e", completed: "#8bb33f", cancelled: "#9aa8ab", rejected: "#b42318", no_show: "#6b7c80" };
const ORDER = ["pending", "confirmed", "completed", "no_show", "cancelled", "rejected"];

const greeting = () => {
  const h = new Date().getHours();
  return h < 11 ? "Selamat pagi" : h < 15 ? "Selamat siang" : h < 18 ? "Selamat sore" : "Selamat malam";
};

function Kpi({ icon, label, value, tone = "teal", onClick }) {
  const body = (
    <>
      <span className={`kpi-icon kpi-${tone}`}><Icon name={icon} size={22} /></span>
      <span className="kpi-text"><span className="kpi-label">{label}</span><span className="kpi-value">{value}</span></span>
    </>
  );
  return onClick ? <button className="kpi kpi-click" onClick={onClick}>{body}</button> : <div className="kpi">{body}</div>;
}

export default function AdminSummary({ onNavigate }) {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [pending, setPending] = useState([]);
  const [today, setToday] = useState([]);
  const [error, setError] = useState("");
  const [wa, setWa] = useState(null);

  useEffect(() => { api("/notifications/status").then(setWa).catch(() => {}); }, []);
  useEffect(() => {
    Promise.all([
      api("/appointments/stats/summary"),
      api("/appointments?status=pending"),
      api(`/appointments?date=${todayISO()}`),
    ])
      .then(([s, p, t]) => {
        setStats(s);
        setPending(p.slice(0, 3));
        setToday(t.filter((a) => !["cancelled", "rejected"].includes(a.status)).sort((a, b) => a.start_time.localeCompare(b.start_time)));
      })
      .catch((e) => setError(e.message));
  }, []);

  if (error) return <p className="alert alert-error">{error}</p>;
  if (!stats) return <p className="muted">Memuat dashboard...</p>;

  const bs = stats.by_status;
  const pendingCount = bs.pending || 0;
  const todayKey = todayISO();
  const bars = stats.daily.map((d) => {
    const dt = new Date(`${d.date}T00:00:00`);
    return { key: d.date, value: d.total, label: dt.toLocaleDateString("id-ID", { weekday: "short" }), sub: dt.getDate(), title: formatDate(d.date) };
  });
  const segments = ORDER.map((k) => ({ label: STATUS_LABEL[k], value: bs[k] || 0, color: STATUS_COLOR[k] }));
  const topMax = Math.max(1, ...stats.top_doctors.map((d) => d.total));

  return (
    <>
      <header className="dash-head">
        <div>
          <h1>{greeting()}, {user?.name?.split(" ")[0]}</h1>
          <p className="muted">{new Date().toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}</p>
        </div>
        {pendingCount > 0 && (
          <button className="btn btn-primary" onClick={() => onNavigate("permintaan")}>
            Tinjau {pendingCount} permintaan
          </button>
        )}
      </header>

      {wa && !wa.ready && (
        <p className="alert alert-warn">
          <strong>Pemberitahuan WhatsApp belum aktif.</strong>{" "}
          {wa.simulation ? "Sistem masih dalam mode simulasi, jadi pesan tidak terkirim ke pasien." : "Pengaturan penyedia belum lengkap atau perangkat belum terhubung."}{" "}
          <button className="link-btn" onClick={() => onNavigate("whatsapp")}>Periksa di menu WhatsApp</button>
        </p>
      )}

      <div className="kpi-grid">
        <Kpi icon="inbox" tone="amber" label="Menunggu keputusan" value={pendingCount} onClick={() => onNavigate("permintaan")} />
        <Kpi icon="calendar" tone="teal" label="Janji temu hari ini" value={stats.today} />
        <Kpi icon="pulse" tone="navy" label="Total janji temu" value={stats.total} />
        <Kpi icon="users" tone="green" label="Pasien yang pernah booking" value={stats.patients} />
      </div>

      <div className="dash-grid">
        <section className="card card-wide">
          <h2>Janji temu 14 hari</h2>
          <p className="muted card-sub">6 hari terakhir sampai 7 hari ke depan, tidak termasuk yang dibatalkan atau ditolak.</p>
          <BarChart data={bars} highlight={todayKey} />
        </section>

        <section className="card">
          <h2>Komposisi status</h2>
          <Donut segments={segments} centerLabel="janji" />
        </section>

        <section className="card">
          <div className="card-head">
            <h2>Perlu keputusan</h2>
            {pendingCount > 3 && <button className="link-btn" onClick={() => onNavigate("permintaan")}>Lihat semua</button>}
          </div>
          {pending.length === 0 ? (
            <p className="empty-note"><Icon name="check" size={18} /> Semua permintaan sudah diputuskan.</p>
          ) : (
            <ul className="mini-list">
              {pending.map((a) => (
                <li key={a.id}>
                  <div>
                    <strong>{a.patient_name}</strong>
                    <span className="muted">{a.doctor_name} · {new Date(`${a.appointment_date}T00:00:00`).toLocaleDateString("id-ID", { day: "numeric", month: "short" })}, {a.start_time.slice(0, 5)}</span>
                  </div>
                  <button className="btn btn-small btn-primary" onClick={() => onNavigate("permintaan")}>Tinjau</button>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="card">
          <h2>Jadwal hari ini</h2>
          {today.length === 0 ? (
            <p className="empty-note"><Icon name="calendar" size={18} /> Tidak ada janji temu hari ini.</p>
          ) : (
            <ul className="mini-list">
              {today.map((a) => (
                <li key={a.id}>
                  <div>
                    <strong><span className="time-pill">{a.start_time.slice(0, 5)}</span> {a.patient_name}</strong>
                    <span className="muted">{a.doctor_name}</span>
                  </div>
                  <StatusBadge status={a.status} />
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="card">
          <h2>Dokter dengan janji terbanyak</h2>
          {stats.top_doctors.length === 0 ? (
            <p className="empty-note">Belum ada data.</p>
          ) : (
            <ul className="hbars">
              {stats.top_doctors.map((d) => (
                <li key={d.doctor_id}>
                  <span className="hbar-name">{d.name}</span>
                  <span className="hbar-track"><span className="hbar" style={{ width: `${(d.total / topMax) * 100}%` }} /></span>
                  <strong>{d.total}</strong>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </>
  );
}
