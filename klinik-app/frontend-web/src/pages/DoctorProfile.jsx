import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api } from "../services/api";
import { useAuth } from "../context/AuthContext";
import { initials, DAYS } from "../components/DoctorCard";
import { Stars } from "../components/Stars";
import Reveal from "../components/Reveal";
import CountUp from "../components/CountUp";
import { DonutPct, StackBar } from "../components/ReviewViz";
import BookingPanel from "../components/BookingPanel";
import ReviewSection, { useDoctorReviews } from "../components/ReviewSection";
import { CATEGORIES, VISIT_TYPES, STAR_COLORS, fmtScore, summaryText } from "../services/reviews";

// [{ day_of_week, start_time, end_time }] -> ["Senin sampai Jumat · 09:00-12:00", ...]
function scheduleLines(schedules) {
  const byRange = new Map();
  for (const s of schedules) {
    const key = `${s.start_time.slice(0, 5)}-${s.end_time.slice(0, 5)}`;
    byRange.set(key, [...(byRange.get(key) || []), s.day_of_week]);
  }
  return [...byRange].map(([range, days]) => {
    const order = DAYS.filter((d) => days.includes(d.n)); // urutan Senin ... Minggu
    const runs = [];
    for (const d of order) {
      const last = runs[runs.length - 1];
      if (last && DAYS.indexOf(d) === DAYS.indexOf(last[last.length - 1]) + 1) last.push(d); else runs.push([d]);
    }
    const label = runs.map((r) => (r.length > 2 ? `${r[0].full} sampai ${r[r.length - 1].full}` : r.map((d) => d.full).join(", "))).join(", ");
    return { label, range: range.replace("-", " - ") };
  });
}

// Kerangka yang berkilau selagi data dokter dimuat (menggantikan teks "Memuat...")
function ProfileSkeleton() {
  return (
    <div className="dp-wrap" role="status" aria-live="polite" aria-label="Memuat profil dokter">
      <div className="dp dp-skel" aria-hidden="true">
        <header className="dp-title">
          <span className="skeleton skeleton-line" style={{ width: "58%", height: 30 }} />
          <span className="skeleton skeleton-line" style={{ width: "28%" }} />
        </header>
        <div className="dp-photo skeleton" />
        <aside className="dp-info">
          <span className="skeleton skeleton-line" style={{ width: "40%" }} />
          <span className="skeleton skeleton-line" />
          <span className="skeleton skeleton-line" style={{ width: "85%" }} />
          <span className="skeleton skeleton-line" style={{ width: "70%" }} />
        </aside>
        <div className="dp-main">
          <div className="skeleton" style={{ height: 120, borderRadius: 16 }} />
          <span className="skeleton skeleton-line" style={{ width: "60%", marginTop: 20 }} />
          <span className="skeleton skeleton-line" style={{ width: "80%" }} />
        </div>
        <div className="dp-book"><div className="skeleton" style={{ height: 380, borderRadius: 22 }} /></div>
      </div>
    </div>
  );
}

export default function DoctorProfile() {
  const { id } = useParams();
  const { user } = useAuth();
  const [doctor, setDoctor] = useState(null);
  const [schedules, setSchedules] = useState([]);
  const [leaves, setLeaves] = useState(null); // null = belum dimuat
  const [error, setError] = useState("");
  const [photoFailed, setPhotoFailed] = useState(false);
  const reviews = useDoctorReviews(id);

  useEffect(() => {
    setDoctor(null); setError(""); setLeaves(null); setPhotoFailed(false);
    api(`/doctors/${id}`).then(setDoctor).catch((e) => setError(e.message));
    api(`/doctors/${id}/schedules`).then(setSchedules).catch(() => setSchedules([]));
    api(`/doctors/${id}/leaves`).then(setLeaves).catch(() => setLeaves([])); // gagal memuat cuti: kalender tetap tampil
  }, [id]);

  useEffect(() => {
    if (!doctor) return undefined;
    const before = document.title;
    document.title = `${doctor.name} - Klinik Sehat`;
    return () => { document.title = before; };
  }, [doctor]);

  if (error) {
    return (
      <div className="dp-wrap">
        <p className="alert alert-error">{error}</p>
        <Link className="btn btn-primary" to="/dokter">Kembali ke daftar dokter</Link>
      </div>
    );
  }
  if (!doctor) return <ProfileSkeleton />;

  const stats = reviews.data?.stats;
  const hasReviews = (stats?.count || 0) > 0;
  const lines = scheduleLines(schedules);
  const slotMinutes = schedules[0]?.slot_minutes;

  return (
    <div className="dp-wrap">
      <nav className="crumbs dp-crumbs" aria-label="Jejak halaman">
        <Link to="/">Beranda</Link><span aria-hidden="true">/</span><Link to="/dokter">Dokter</Link><span aria-hidden="true">/</span><span>{doctor.name}</span>
      </nav>

      <div className="dp">
        <header className="dp-title dp-anim-title">
          <h1>{doctor.name}</h1>
          <p className="dp-spec">{doctor.specialization}</p>
        </header>

        <div className="dp-photo dp-anim-photo">
          {doctor.photo_url && !photoFailed
            ? <img src={doctor.photo_url} alt={`Foto ${doctor.name}`} onError={() => setPhotoFailed(true)} />
            : <span className="dcard-initials" aria-hidden="true">{initials(doctor.name)}</span>}
        </div>

        <aside className="dp-info dp-anim-info" aria-label="Informasi dokter">
          {doctor.bio && (<><h2 className="dp-h">Tentang dokter</h2><p className="dp-bio">{doctor.bio}</p></>)}
          <h2 className="dp-h">Jadwal praktik</h2>
          {lines.length > 0 ? (
            <ul className="dp-sched">
              {lines.map((l, i) => <li key={l.label + l.range} style={{ "--i": i }}><span>{l.label}</span><strong>{l.range}</strong></li>)}
            </ul>
          ) : <p className="muted">Jadwal belum tersedia.</p>}
          {slotMinutes && <p className="muted dp-slotnote">Sekitar {slotMinutes} menit per pasien.</p>}
        </aside>

        <div className="dp-main">
          {/* Nilai keseluruhan + ringkasan */}
          <Reveal as="section" className="rate-card" aria-label="Penilaian keseluruhan">
            <div className="rate-score">
              <strong>{hasReviews ? <CountUp value={stats.average} decimals={1} /> : fmtScore(stats?.average)}</strong>
              <Stars value={stats?.average || 0} size={14} />
              <span>{hasReviews ? <><CountUp value={stats.count} /> ulasan</> : "Belum ada ulasan"}</span>
            </div>
            <div className="rate-sum">
              <span className="dp-eyebrow">Ringkasan ulasan <span className="muted">(dibuat otomatis dari nilai pasien)</span></span>
              <p>{stats ? summaryText(stats) : "Memuat..."}</p>
            </div>
          </Reveal>

          <Reveal as="ul" className="rate-cats" aria-label="Nilai per aspek" delay={120}>
            {CATEGORIES.map((c, i) => (
              <li key={c.key} style={{ "--i": i }}>
                <span className="dp-eyebrow">{c.label}</span>
                <span className="rate-cat-val"><Stars value={stats?.[c.key] || 0} size={13} /><strong>{fmtScore(stats?.[c.key])}</strong></span>
              </li>
            ))}
          </Reveal>

          {hasReviews && (
            <Reveal className="viz-grid" delay={80}>
              <section aria-labelledby="viz-visit">
                <h2 id="viz-visit" className="dp-h">Jenis kunjungan pasien</h2>
                <DonutPct title="Jenis kunjungan" segments={VISIT_TYPES.map((v) => ({ key: v.key, label: v.label, color: v.color, value: stats.visit_types[v.key] }))} />
              </section>
              <section aria-labelledby="viz-dist">
                <h2 id="viz-dist" className="dp-h">Sebaran penilaian</h2>
                <StackBar title="Sebaran penilaian" segments={[5, 4, 3, 2, 1].map((n) => ({ key: n, label: `${n} bintang`, color: STAR_COLORS[n], value: stats.distribution[n] }))} />
              </section>
            </Reveal>
          )}

          <ReviewSection doctorId={id} doctorName={doctor.name} user={user} reviews={reviews} />
        </div>

        <Reveal className="dp-book from-right" delay={150}>
          {leaves === null
            ? <section className="bk"><h2>Buat janji temu</h2><p className="muted">Memuat jadwal...</p></section>
            : <BookingPanel doctor={doctor} leaves={leaves} user={user} />}
        </Reveal>
      </div>
    </div>
  );
}
