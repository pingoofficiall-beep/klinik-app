import { useSettings } from "../context/SettingsContext";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../services/api";
import Reveal from "../components/Reveal";
import DoctorCard, { DoctorCardSkeleton } from "../components/DoctorCard";
import useRatings from "../components/useRatings";
import ClinicServices from "../components/ClinicServices";

export default function Home() {
  const site = useSettings();
  const [specs, setSpecs] = useState([]);
  const [doctors, setDoctors] = useState(null); // null = sedang memuat
  const [error, setError] = useState("");
  const ratings = useRatings(doctors);

  useEffect(() => {
    api("/specializations").then(setSpecs).catch((e) => setError(e.message));
    api("/doctors").then((list) => setDoctors(list.slice(0, 3))).catch((e) => { setError(e.message); setDoctors([]); });
  }, []);

  return (
    <>
      {/* ---------- Hero ---------- */}
      <section className="hero">
        <div className="hero-text">
          <h1>
            {site.heroTitle}
          </h1>
          <p>{site.heroText}</p>
          <Link to="/dokter" className="btn btn-primary btn-large">Buat janji</Link>
        </div>
      </section>

      {/* ---------- Layanan / spesialisasi ---------- */}
      <section className="section">
        <div className="section-inner">
          <Reveal as="h2" className="section-title">Kami Memberi <span className="accent">Layanan</span> Kesehatan Terbaik</Reveal>
          <ul className="service-grid">
            {specs.map((s, i) => (
              <Reveal as="li" key={s.id} delay={i * 90}>
                <Link className="service-card" to={`/dokter?spesialisasi=${s.id}`}>
                  <span className="service-icon" aria-hidden="true">{s.name[0]}</span>
                  <span className="service-name">{s.name}</span>
                  <span className="service-hint">Lihat dokter</span>
                </Link>
              </Reveal>
            ))}
          </ul>
        </div>
      </section>

      {/* ---------- Layanan klinik (sesuai banner) ---------- */}
      <ClinicServices />

      {/* ---------- Banner ---------- */}
      <section className="banner">
        <Reveal className="banner-inner">
          <div>
            <h2>Buat <span className="accent-light">Janji Temu</span> Sekarang</h2>
            <p>Pilih jam yang cocok untuk Anda. Janji yang sudah dibuat bisa dibatalkan dari halaman Janji temu saya.</p>
          </div>
          <Link to="/dokter" className="btn btn-light btn-large">Pilih dokter</Link>
        </Reveal>
      </section>

      {/* ---------- Pratinjau dokter ---------- */}
      <section className="section section-tint">
        <div className="section-inner">
          <Reveal as="h2" className="section-title">Dokter <span className="accent">Kami</span></Reveal>
          {error && <p className="alert alert-error">{error}</p>}
          <ul className="dgrid">
            {doctors === null && !error && [0, 1, 2].map((i) => <DoctorCardSkeleton key={i} />)}
            {doctors?.map((d, i) => <DoctorCard key={d.id} doctor={d} rating={ratings[d.id]} delay={i * 110} />)}
          </ul>
          <Reveal className="center more">
            <Link to="/dokter" className="btn btn-quiet btn-large">Lihat semua dokter</Link>
          </Reveal>
        </div>
      </section>

      {/* ---------- Tentang ---------- */}
      <section className="section">
        <div className="section-inner about">
          <Reveal className="from-right" delay={120}>
            <h2 className="section-title left">Tentang <span className="accent">Kami</span></h2>
            <p>{site.aboutText}</p>
            <p>Setiap janji temu mendapat nomor antrean, dan konfirmasinya dikirim lewat email.</p>
            <Link to="/register" className="btn btn-primary">Daftar sebagai pasien</Link>
          </Reveal>
        </div>
      </section>
    </>
  );
}
