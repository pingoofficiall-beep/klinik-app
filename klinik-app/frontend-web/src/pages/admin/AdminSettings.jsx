import { useEffect, useState } from "react";
import { api } from "../../services/api";
import { DEFAULTS, useSettings } from "../../context/SettingsContext";

const GROUPS = [
  ["Nama dan tulisan", [["name", "Nama klinik", 60], ["heroTitle", "Judul beranda", 100], ["heroText", "Teks di bawah judul", 300, 3], ["aboutText", "Tentang kami", 1000, 5], ["tagline", "Slogan di bagian bawah", 150]]],
  ["Lokasi dan kontak", [["address", "Alamat", 250, 3], ["mapsUrl", "Tautan Google Maps (boleh kosong)", 500], ["phone", "Nomor telepon / WhatsApp", 20]]],
  ["Sosial media (nama akun atau tautan, kosongkan untuk menyembunyikan)", [["instagram", "Instagram", 150], ["facebook", "Facebook", 150], ["tiktok", "TikTok", 150], ["youtube", "YouTube", 150]]],
];

export default function AdminSettings() {
  const { apply } = useSettings();
  const [form, setForm] = useState(null);
  const [msg, setMsg] = useState(null);

  useEffect(() => {
    api("/settings").then((s) => setForm({ ...DEFAULTS, ...s }))
      .catch((e) => setMsg({ error: true, text: e.message }));
  }, []);

  const save = async (e) => {
    e.preventDefault();
    try {
      apply(await api("/settings", { method: "PUT", body: form }));
      setMsg({ text: "Perubahan disimpan." });
    } catch (err) { setMsg({ error: true, text: err.message }); }
  };

  const note = msg && <p className={`alert ${msg.error ? "alert-error" : "alert-success"}`} role="status">{msg.text}</p>;
  if (!form) return note || <p className="muted">Memuat…</p>;

  return (
    <form className="settings-form" onSubmit={save}>
      <h1>Pengaturan klinik</h1>
      {GROUPS.map(([title, fields]) => (
        <fieldset key={title}>
          <legend>{title}</legend>
          {fields.map(([key, label, max, rows]) => {
            const props = { value: form[key] || "", maxLength: max, onChange: (e) => { setForm({ ...form, [key]: e.target.value }); setMsg(null); } };
            return <label key={key}>{label}{rows ? <textarea rows={rows} {...props} /> : <input {...props} />}</label>;
          })}
        </fieldset>
      ))}
      {note}
      <button className="btn btn-primary">Simpan perubahan</button>
    </form>
  );
}
