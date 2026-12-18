import { useSettings } from "../context/SettingsContext";
import { Link } from "react-router-dom";
import Icon from "./icons";
import { waLink } from "../services/api";

const SOCIALS = [["instagram", "Instagram", "https://www.instagram.com/"], ["facebook", "Facebook", "https://www.facebook.com/"], ["tiktok", "TikTok", "https://www.tiktok.com/@"], ["youtube", "YouTube", "https://www.youtube.com/@"]];

export default function Footer() {
  const s = useSettings();
  const lines = s.address.split("\n");
  const mapsUrl = s.mapsUrl || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(lines.join(" "))}`;
  const [first, ...rest] = s.name.split(" ");
  return (
    <footer className="footer">
      <div className="footer-inner">
        <div>
          <p className="footer-brand">{first} <span>{rest.join(" ")}</span></p>
          <p>{s.tagline}</p>
        </div>

        <div className="footer-col">
          <h2 className="footer-h">Alamat dan kontak</h2>
          <a className="footer-addr" href={mapsUrl} target="_blank" rel="noopener noreferrer" aria-label={`Buka alamat klinik di Google Maps: ${lines.join(" ")}`}>
            <Icon name="pin" size={18} />
            <address>{lines.map((l, i) => <span key={i}>{l}</span>)}</address>
          </a>
          <a className="footer-addr" href={waLink(s.phone) || `tel:${s.phone}`}>
            <Icon name="phone" size={18} />
            <span>{s.phone}</span>
          </a>
        </div>

        <div className="footer-col">
          <h2 className="footer-h">Ikuti kami</h2>
          {SOCIALS.filter(([key]) => s[key]).map(([key, label, base]) => {
            const value = s[key];
            const href = /^https?:\/\//i.test(value) ? value : base + encodeURIComponent(value.replace(/^@/, ""));
            return (
              <a key={key} className="footer-social" href={href} target="_blank" rel="noopener noreferrer">
                {key === "instagram" && <span className="footer-social-ico"><Icon name="instagram" size={20} /></span>}
                <span>{label}</span>
              </a>
            );
          })}
        </div>

        <nav aria-label="Tautan footer">
          <Link to="/">Beranda</Link>
          <Link to="/dokter">Dokter</Link>
          <Link to="/login">Masuk</Link>
          <Link to="/register">Daftar</Link>
          <Link to="/staf">Masuk staf</Link>
        </nav>
      </div>
      <p className="footer-copy">© 2026 {s.name}</p>
    </footer>
  );
}
