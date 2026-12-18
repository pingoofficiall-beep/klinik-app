import { Link } from "react-router-dom";

export default function Footer() {
  return (
    <footer className="footer">
      <div className="footer-inner">
        <div>
          <p className="footer-brand">Klinik<span>Sehat</span></p>
          <p>Buat janji temu dengan dokter tanpa antre.</p>
        </div>
        <nav aria-label="Tautan footer">
          <Link to="/">Beranda</Link>
          <Link to="/dokter">Dokter</Link>
          <Link to="/login">Masuk</Link>
          <Link to="/register">Daftar</Link>
          <Link to="/staf">Masuk staf</Link>
        </nav>
      </div>
      <p className="footer-copy">© 2026 Klinik Sehat</p>
    </footer>
  );
}
