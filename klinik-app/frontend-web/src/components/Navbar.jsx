import { useSettings } from "../context/SettingsContext";
import { useEffect, useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import MobileMenu from "./MobileMenu";

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const { name } = useSettings();
  const [first, ...rest] = name.split(" ");
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header className={`navbar ${scrolled ? "navbar-scrolled" : ""}`}>
      <div className="navbar-inner">
        <Link to="/" className="brand">{first} <span>{rest.join(" ")}</span></Link>
        <nav aria-label="Menu utama">
          <NavLink to="/" end>Beranda</NavLink>
          <NavLink to="/dokter">Dokter</NavLink>
          {user?.role === "patient" && <NavLink to="/appointments">Janji temu saya</NavLink>}
          {user?.role === "patient" && <NavLink to="/profil">Profil</NavLink>}
          {user?.role === "doctor" && <NavLink to="/praktik">Pasien hari ini</NavLink>}
          {user?.role === "admin" && <NavLink to="/admin">Kelola klinik</NavLink>}
        </nav>
        <div className="nav-user">
          {user ? (
            <>
              <span className="nav-name">{user.name}</span>
              <button className="btn btn-quiet" onClick={() => { logout(); navigate("/"); }}>Keluar</button>
            </>
          ) : (
            <>
              <NavLink to="/login">Masuk</NavLink>
              <NavLink to="/register" className="btn btn-primary">Daftar</NavLink>
            </>
          )}
        </div>
        <MobileMenu />
      </div>
    </header>
  );
}
