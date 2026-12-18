import { useState } from "react";
import { Link } from "react-router-dom";
import Reveal from "./Reveal";
import { Stars } from "./Stars";
import { fmtScore } from "../services/reviews";

// "dr. Sari Wulandari, Sp.A" -> "SW"
export const initials = (name) =>
  name.replace(/^(dr|drg)\.?\s+/i, "").split(/[\s,]+/).filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join("");

// Urutan Senin sampai Minggu. n = nomor hari di database (0 = Minggu).
export const DAYS = [
  { n: 1, short: "S", full: "Senin" },
  { n: 2, short: "S", full: "Selasa" },
  { n: 3, short: "R", full: "Rabu" },
  { n: 4, short: "K", full: "Kamis" },
  { n: 5, short: "J", full: "Jumat" },
  { n: 6, short: "S", full: "Sabtu" },
  { n: 0, short: "M", full: "Minggu" },
];

// rating: { count, average } dari /api/reviews/summary (boleh kosong)
export default function DoctorCard({ doctor, rating, delay = 0 }) {
  const [failed, setFailed] = useState(false);
  const active = new Set(String(doctor.practice_days ?? "").split(",").filter(Boolean).map(Number));
  const activeNames = DAYS.filter((d) => active.has(d.n)).map((d) => d.full);

  return (
    <Reveal as="li" className="dcard" delay={delay}>
      <Link className="dcard-photo" to={`/dokter/${doctor.id}`} aria-label={`Lihat profil ${doctor.name}`} tabIndex={-1}>
        <span className="dcard-spec">{doctor.specialization}</span>
        {doctor.photo_url && !failed ? (
          <img src={doctor.photo_url} alt={`Foto ${doctor.name}`} loading="lazy" onError={() => setFailed(true)} />
        ) : (
          <span className="dcard-initials" aria-hidden="true">{initials(doctor.name)}</span>
        )}
      </Link>
      <div className="dcard-body">
        <h3><Link className="dcard-name" to={`/dokter/${doctor.id}`}>{doctor.name}</Link></h3>
        {rating?.count > 0 ? (
          <p className="dcard-rating">
            <Stars value={rating.average} size={14} /><strong>{fmtScore(rating.average)}</strong>
            <span className="muted">({rating.count} ulasan)</span>
          </p>
        ) : (
          <p className="dcard-rating muted">Belum ada ulasan</p>
        )}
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
        <div className="dcard-actions">
          <Link className="btn btn-quiet" to={`/dokter/${doctor.id}`}>Lihat profil</Link>
          <Link className="btn btn-primary" to={`/book/${doctor.id}`}>Buat janji</Link>
        </div>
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
