import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../services/api";
import Reveal from "../components/Reveal";
import DoctorCard, { DoctorCardSkeleton } from "../components/DoctorCard";

export default function Home() {
  const [specs, setSpecs] = useState([]);
  const [doctors, setDoctors] = useState(null); // null = sedang memuat
  const [error, setError] = useState("");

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
            <span className="accent">Layanan Terbaik</span> untuk Kesehatan Anda
          </h1>
          <p>
            Pilih dokter, lihat jam praktik yang masih kosong, dan buat janji temu dalam beberapa menit.
            Tanpa telepon, tanpa antre panjang.
          </p>
          <Link to="/dokter" className="btn btn-primary btn-large">Buat janji</Link>
        </div>
        <div className="hero-art" aria-hidden="true">
          <svg viewBox="0 0 100 100" className="hero-cross"><path d="M38 10h24v28h28v24H62v28H38V62H10V38h28z" /></svg>
          <div className="hero-card">
            <strong>Pilih dokter, pilih jam, selesai.</strong>
            <span>Konfirmasi dikirim ke email Anda.</span>
          </div>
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
            {doctors?.map((d, i) => <DoctorCard key={d.id} doctor={d} delay={i * 110} />)}
          </ul>
          <Reveal className="center more">
            <Link to="/dokter" className="btn btn-quiet btn-large">Lihat semua dokter</Link>
          </Reveal>
        </div>
      </section>

      {/* ---------- Tentang ---------- */}
      <section className="section">
        <div className="section-inner about">
          <Reveal className="about-art from-left" aria-hidden="true" />
          <Reveal className="from-right" delay={120}>
            <h2 className="section-title left">Tentang <span className="accent">Kami</span></h2>
            <p>
              Klinik Sehat memudahkan pasien membuat janji temu dengan dokter. Anda cukup memilih dokter,
              melihat jam praktik yang tersedia, lalu mengonfirmasi. Satu jam hanya bisa dipegang satu pasien,
              jadi jadwal Anda tidak akan bentrok.
            </p>
            <p>Setiap janji temu mendapat nomor antrean, dan konfirmasinya dikirim lewat email.</p>
            <Link to="/register" className="btn btn-primary">Daftar sebagai pasien</Link>
          </Reveal>
        </div>
      </section>
    </>
  );
}
