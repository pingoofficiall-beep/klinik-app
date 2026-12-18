import { useState } from "react";
import { Link } from "react-router-dom";
import Reveal from "./Reveal";

// "dr. Sari Wulandari, Sp.A" -> "SW"
const initials = (name) =>
  name.replace(/^(dr|drg)\.?\s+/i, "").split(/[\s,]+/).filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join("");

// Urutan Senin sampai Minggu. n = nomor hari di database (0 = Minggu).
const DAYS = [
  { n: 1, short: "S", full: "Senin" },
  { n: 2, short: "S", full: "Selasa" },
  { n: 3, short: "R", full: "Rabu" },
  { n: 4, short: "K", full: "Kamis" },
  { n: 5, short: "J", full: "Jumat" },
  { n: 6, short: "S", full: "Sabtu" },
  { n: 0, short: "M", full: "Minggu" },
];

export default function DoctorCard({ doctor, delay = 0 }) {
  const [failed, setFailed] = useState(false);
  const active = new Set(String(doctor.practice_days ?? "").split(",").filter(Boolean).map(Number));
  const activeNames = DAYS.filter((d) => active.has(d.n)).map((d) => d.full);

  return (
    <Reveal as="li" className="dcard" delay={delay}>
      <div className="dcard-photo">
        <span className="dcard-spec">{doctor.specialization}</span>
        {doctor.photo_url && !failed ? (
          <img src={doctor.photo_url} alt={`Foto ${doctor.name}`} loading="lazy" onError={() => setFailed(true)} />
        ) : (
          <span className="dcard-initials" aria-hidden="true">{initials(doctor.name)}</span>
        )}
      </div>
      <div className="dcard-body">
        <h3>{doctor.name}</h3>
        {doctor.bio && <p className="dcard-bio">{doctor.bio}</p>}
        {activeNames.length > 0 ? (
          <div className="week" role="img" aria-label={`Hari praktik: ${activeNames.join(", ")}`}>
            {DAYS.map((d) => (
              <span key={d.n} className={active.has(d.n) ? "day day-on" : "day"} title={d.full} aria-hidden="true">{d.short}</span>
            ))}
          </div>
        ) : (
          <p className="week-none">Jadwal belum tersedia</p>
        )}
        <Link className="btn btn-primary btn-block" to={`/book/${doctor.id}`}>Buat janji</Link>
      </div>
    </Reveal>
  );
}

export function DoctorCardSkeleton() {
  return (
    <li className="dcard" aria-hidden="true">
      <div className="dcard-photo skeleton" />
      <div className="dcard-body">
        <span className="skeleton skeleton-line" style={{ width: "65%" }} />
        <span className="skeleton skeleton-line" style={{ width: "90%" }} />
        <span className="skeleton skeleton-line" style={{ width: "55%" }} />
      </div>
    </li>
  );
}
