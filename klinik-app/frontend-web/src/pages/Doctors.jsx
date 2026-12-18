import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { api } from "../services/api";
import Reveal from "../components/Reveal";
import DoctorCard, { DoctorCardSkeleton } from "../components/DoctorCard";

export default function Doctors() {
  const [params, setParams] = useSearchParams();
  const spec = params.get("spesialisasi") || "";
  const [q, setQ] = useState("");
  const [specs, setSpecs] = useState([]);
  const [doctors, setDoctors] = useState(null); // null = sedang memuat
  const [error, setError] = useState("");

  const pickSpec = (id) => {
    const next = new URLSearchParams(params);
    if (id) next.set("spesialisasi", id); else next.delete("spesialisasi");
    setParams(next, { replace: true });
  };

  useEffect(() => { api("/specializations").then(setSpecs).catch((e) => setError(e.message)); }, []);

  useEffect(() => {
    const query = new URLSearchParams();
    if (spec) query.set("specialization", spec);
    if (q.trim()) query.set("q", q.trim());
    const timer = setTimeout(() => {
      setError("");
      api(`/doctors?${query}`).then(setDoctors).catch((e) => { setError(e.message); setDoctors([]); });
    }, 250);
    return () => clearTimeout(timer);
  }, [spec, q]);

  const resetFilters = () => { setQ(""); pickSpec(""); };
  const filtered = Boolean(spec || q.trim());

  return (
    <>
      <header className="page-hero">
        <div className="section-inner">
          <nav className="crumbs" aria-label="Jejak halaman"><Link to="/">Beranda</Link><span aria-hidden="true">/</span><span>Dokter</span></nav>
          <h1>Temui <span className="accent">Dokter Kami</span></h1>
          <p className="page-hero-sub">Pilih dokter yang sesuai, lihat hari praktiknya, lalu buat janji temu dalam beberapa menit.</p>

          <div className="search">
            <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" strokeWidth="2" /><path d="m20 20-3.5-3.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
            <input type="search" placeholder="Cari nama dokter" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Cari nama dokter" />
          </div>

          <div className="chips" role="group" aria-label="Filter spesialisasi">
            <button className={`chip ${spec === "" ? "chip-on" : ""}`} aria-pressed={spec === ""} onClick={() => pickSpec("")}>Semua</button>
            {specs.map((s) => (
              <button key={s.id} className={`chip ${String(s.id) === spec ? "chip-on" : ""}`} aria-pressed={String(s.id) === spec} onClick={() => pickSpec(s.id)}>
                {s.name}
              </button>
            ))}
          </div>
        </div>
      </header>

      <section className="section doctors-section">
        <div className="section-inner">
          {error && <p className="alert alert-error">{error}</p>}
          {doctors && !error && doctors.length > 0 && (
            <p className="result-meta" aria-live="polite">{doctors.length} dokter {filtered ? "ditemukan" : "tersedia"}</p>
          )}

          <ul className="dgrid">
            {doctors === null && [0, 1, 2].map((i) => <DoctorCardSkeleton key={i} />)}
            {doctors?.map((d, i) => <DoctorCard key={d.id} doctor={d} delay={i * 90} />)}
          </ul>

          {doctors && doctors.length === 0 && !error && (
            <Reveal className="empty">
              <span className="empty-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24" width="30" height="30"><circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" strokeWidth="2" /><path d="m20 20-3.5-3.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
              </span>
              <h2>Dokter tidak ditemukan</h2>
              <p className="muted">Coba kata kunci lain atau pilih spesialisasi yang berbeda.</p>
              <button className="btn btn-primary" onClick={resetFilters}>Tampilkan semua dokter</button>
            </Reveal>
          )}
        </div>
      </section>
    </>
  );
}
