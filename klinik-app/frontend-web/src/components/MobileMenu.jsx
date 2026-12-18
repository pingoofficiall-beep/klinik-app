import { useEffect, useRef, useState } from "react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

// Menu titik tiga, hanya tampil di HP (lihat styles.css).
export default function MobileMenu() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  const box = useRef(null);
  const button = useRef(null);

  useEffect(() => { setOpen(false); }, [pathname]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e) => { if (!box.current.contains(e.target)) setOpen(false); };
    const onKey = (e) => { if (e.key === "Escape") { setOpen(false); button.current.focus(); } };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const links = [
    ["/", "Beranda"],
    ["/dokter", "Dokter"],
    ...(user?.role === "patient" ? [["/appointments", "Janji temu saya"], ["/profil", "Profil"]] : []),
    ...(user?.role === "doctor" ? [["/praktik", "Pasien hari ini"]] : []),
    ...(user?.role === "admin" ? [["/admin", "Kelola klinik"]] : []),
    ...(user ? [] : [["/login", "Masuk"], ["/register", "Daftar"]]),
  ];

  return (
    <div className="mob-menu" ref={box}>
      <button ref={button} type="button" className="mob-toggle" aria-label="Menu halaman"
        aria-expanded={open} aria-controls="mob-panel" onClick={() => setOpen(!open)}>
        <svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden="true">
          <circle cx="12" cy="5" r="2" /><circle cx="12" cy="12" r="2" /><circle cx="12" cy="19" r="2" />
        </svg>
      </button>
      {open && (
        <nav className="mob-panel" id="mob-panel" aria-label="Menu halaman">
          {user && <strong>{user.name}</strong>}
          {links.map(([to, label]) => (
            <NavLink key={to} to={to} end={to === "/"} onClick={() => setOpen(false)}>{label}</NavLink>
          ))}
          {user && <button type="button" onClick={() => { setOpen(false); logout(); navigate("/"); }}>Keluar</button>}
        </nav>
      )}
    </div>
  );
}
