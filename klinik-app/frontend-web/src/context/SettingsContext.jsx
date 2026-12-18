import { createContext, useContext, useEffect, useState } from "react";
import { api } from "../services/api";

// Nilai bawaan, dipakai selama admin belum mengisi
export const DEFAULTS = {
  name: "Klinik Sehat",
  heroTitle: "Layanan Terbaik untuk Kesehatan Anda",
  heroText: "Pilih dokter, lihat jam praktik yang masih kosong, dan buat janji temu dalam beberapa menit. Tanpa telepon, tanpa antre panjang.",
  aboutText: "Kami memudahkan pasien membuat janji temu dengan dokter. Anda cukup memilih dokter, melihat jam praktik yang tersedia, lalu mengonfirmasi. Satu jam hanya bisa dipegang satu pasien, jadi jadwal Anda tidak akan bentrok.",
  tagline: "Buat janji temu dengan dokter tanpa antre.",
  address: "Jl. Raya Blitar, Dusun Umbut Sewu,\nDesa Kaliwungu, Kec. Ngunut,\nKab. Tulungagung",
  mapsUrl: "",
  phone: "0857 3502 9702",
  instagram: "namaklinik",
  facebook: "",
  tiktok: "",
  youtube: "",
};

const Ctx = createContext(null);
export const useSettings = () => useContext(Ctx);

export function SettingsProvider({ children }) {
  const [settings, setSettings] = useState(DEFAULTS);
  // Kolom yang sudah disimpan menimpa bawaan; sosial media kosong berarti disembunyikan
  const apply = (saved) => {
    const next = { ...DEFAULTS, ...saved };
    for (const k of ["name", "heroTitle", "heroText", "aboutText", "tagline", "address", "phone"]) next[k] ||= DEFAULTS[k];
    setSettings(next);
    document.title = `${next.name} - Janji Temu Dokter`;
  };
  useEffect(() => { api("/settings").then(apply).catch(() => {}); }, []);
  return <Ctx.Provider value={{ ...settings, apply }}>{children}</Ctx.Provider>;
}
