import { useEffect, useState } from "react";

const MAX = 5 * 1024 * 1024;
const TYPES = ["image/jpeg", "image/png", "image/webp"];

// Pemilih foto dengan pratinjau. Pemeriksaan di sini hanya untuk kenyamanan;
// pemeriksaan yang sebenarnya (isi file, ukuran, format) dilakukan ulang di server.
export default function PhotoPicker({ file, onChange, current, label = "Foto dokter" }) {
  const [preview, setPreview] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!file) { setPreview(null); return undefined; }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  function pick(e) {
    const f = e.target.files?.[0];
    e.target.value = ""; // supaya file yang sama bisa dipilih ulang
    if (!f) return;
    if (!TYPES.includes(f.type)) return setError("Gunakan foto berformat JPG, PNG, atau WebP.");
    if (f.size > MAX) return setError("Ukuran foto maksimal 5 MB.");
    setError("");
    onChange(f);
  }

  const shown = preview || current;
  return (
    <div className="photo-picker">
      <div className="photo-preview">{shown ? <img src={shown} alt={`Pratinjau ${label.toLowerCase()}`} /> : <span>Belum ada foto</span>}</div>
      <div className="photo-actions">
        <strong>{label}</strong>
        <div className="actions">
          <label className="btn btn-quiet file-btn">
            {shown ? "Ganti foto" : "Pilih foto"}
            <input type="file" accept="image/jpeg,image/png,image/webp" onChange={pick} className="sr-only" />
          </label>
          {file && <button type="button" className="btn btn-quiet" onClick={() => { onChange(null); setError(""); }}>Batal pilih</button>}
        </div>
        <p className="field-hint">JPG, PNG, atau WebP, maksimal 5 MB. Foto potret dengan wajah di bagian atas paling pas. Latar transparan (PNG) menyatu dengan kartu.</p>
        {error && <p className="alert alert-error">{error}</p>}
      </div>
    </div>
  );
}
