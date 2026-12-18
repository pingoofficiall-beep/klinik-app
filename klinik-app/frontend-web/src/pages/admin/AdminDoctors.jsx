import { useEffect, useState } from "react";
import { api, apiUpload } from "../../services/api";
import PhotoPicker from "../../components/PhotoPicker";
import Icon from "../../components/icons";
import WhatsAppButton from "../../components/WhatsAppButton";

const DAYS = [
  { n: 1, s: "Sen" }, { n: 2, s: "Sel" }, { n: 3, s: "Rab" }, { n: 4, s: "Kam" }, { n: 5, s: "Jum" }, { n: 6, s: "Sab" }, { n: 0, s: "Min" },
];
const initials = (name) =>
  name.replace(/^(dr|drg)\.?\s+/i, "").split(/[\s,]+/).filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join("");

function Avatar({ doctor, big }) {
  const [failed, setFailed] = useState(false);
  return (
    <span className={`avatar-sm ${big ? "avatar-lg" : ""}`}>
      {doctor.photo_url && !failed ? <img src={doctor.photo_url} alt="" onError={() => setFailed(true)} /> : initials(doctor.name)}
    </span>
  );
}

export default function AdminDoctors() {
  const [specs, setSpecs] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [selected, setSelected] = useState(null); // id dokter, atau "new"
  const [msg, setMsg] = useState(null);
  const [newSpec, setNewSpec] = useState("");

  const flash = (type, text) => setMsg({ type, text });
  const reload = async () => {
    const [s, d] = await Promise.all([api("/specializations"), api("/doctors/admin/all")]);
    setSpecs(s); setDoctors(d);
    return d;
  };
  useEffect(() => { reload().catch((e) => flash("error", e.message)); }, []);
  useEffect(() => { if (msg?.type === "ok") { const t = setTimeout(() => setMsg(null), 4000); return () => clearTimeout(t); } }, [msg]);

  const current = doctors.find((d) => d.id === selected);

  async function addSpec(e) {
    e.preventDefault();
    try {
      await api("/specializations", { method: "POST", body: { name: newSpec } });
      setNewSpec(""); await reload(); flash("ok", "Spesialisasi ditambahkan");
    } catch (err) { flash("error", err.message); }
  }

  return (
    <>
      <header className="dash-head">
        <div>
          <h1>Dokter dan jadwal</h1>
          <p className="muted">Kelola profil, jadwal praktik, cuti, dan akun login dokter.</p>
        </div>
        <button className="btn btn-primary" onClick={() => { setSelected("new"); setMsg(null); }}><Icon name="plus" size={16} /> Tambah dokter</button>
      </header>

      {msg && <p className={`alert ${msg.type === "ok" ? "alert-ok" : "alert-error"}`} role="status">{msg.text}</p>}

      <div className="docadmin">
        <aside className="docadmin-list card">
          <ul>
            {doctors.map((d) => (
              <li key={d.id}>
                <button className={`doc-row ${selected === d.id ? "doc-row-on" : ""}`} onClick={() => { setSelected(d.id); setMsg(null); }}>
                  <Avatar doctor={d} />
                  <span className="doc-row-text">
                    <strong>{d.name}</strong>
                    <span className="muted">{d.specialization}</span>
                  </span>
                  <span className={`pill ${d.is_active ? "pill-on" : "pill-off"}`}>{d.is_active ? "Aktif" : "Nonaktif"}</span>
                </button>
              </li>
            ))}
          </ul>
          <form className="spec-form" onSubmit={addSpec}>
            <label>Spesialisasi baru
              <span className="inline-pair">
                <input value={newSpec} onChange={(e) => setNewSpec(e.target.value)} placeholder="Contoh: Mata" required />
                <button className="btn btn-quiet">Tambah</button>
              </span>
            </label>
            <p className="field-hint">Ada: {specs.map((s) => s.name).join(", ") || "belum ada"}</p>
          </form>
        </aside>

        <section className="docadmin-detail">
          {selected === "new" && (
            <NewDoctor specs={specs} onCreated={async (doc, photoError) => { await reload(); setSelected(doc.id); photoError ? flash("error", `Dokter ditambahkan, tetapi foto gagal diunggah: ${photoError}. Coba lagi di bagian Foto.`) : flash("ok", "Dokter ditambahkan. Lengkapi jadwal dan akun loginnya di bawah."); }} flash={flash} />
          )}
          {current && <DoctorEditor key={current.id} doctor={current} specs={specs} reload={reload} flash={flash} />}
          {!selected && <p className="empty-note card"><Icon name="users" size={18} /> Pilih dokter di sebelah kiri, atau tambah dokter baru.</p>}
        </section>
      </div>
    </>
  );
}

function NewDoctor({ specs, onCreated, flash }) {
  const [f, setF] = useState({ name: "", specialization_id: "", bio: "", phone: "" });
  const [file, setFile] = useState(null);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  async function submit(e) {
    e.preventDefault();
    try {
      const doc = await api("/doctors", { method: "POST", body: { ...f, specialization_id: Number(f.specialization_id) } });
      let photoError = "";
      if (file) {
        const fd = new FormData();
        fd.append("photo", file);
        try { await apiUpload(`/doctors/${doc.id}/photo`, fd); } catch (e) { photoError = e.message; }
      }
      await onCreated(doc, photoError);
    } catch (err) { flash("error", err.message); }
  }
  return (
    <form className="card form-stack" onSubmit={submit}>
      <h2>Dokter baru</h2>
      <label>Nama (beserta gelar)<input required value={f.name} onChange={set("name")} placeholder="Contoh: dr. Budi Santoso, Sp.PD" /></label>
      <label>Spesialisasi
        <select required value={f.specialization_id} onChange={set("specialization_id")}>
          <option value="">Pilih spesialisasi</option>
          {specs.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
        </select>
      </label>
      <label>Bio singkat<input value={f.bio} onChange={set("bio")} /></label>
      <label>Nomor WhatsApp dokter <span className="field-hint">(opsional; hanya terlihat oleh admin)</span><input type="tel" inputMode="tel" value={f.phone} onChange={set("phone")} placeholder="081234567890" /></label>
      <PhotoPicker file={file} onChange={setFile} />
      <button className="btn btn-primary">Simpan dokter</button>
    </form>
  );
}

function DoctorEditor({ doctor, specs, reload, flash }) {
  const [profile, setProfile] = useState({ name: doctor.name, specialization_id: String(doctor.specialization_id), bio: doctor.bio || "", phone: doctor.phone || "" });
  const [schedules, setSchedules] = useState([]);
  const [leaves, setLeaves] = useState([]);
  const [sched, setSched] = useState({ day_of_week: 1, start_time: "09:00", end_time: "12:00", slot_minutes: 30 });
  const [leave, setLeave] = useState({ date: "", reason: "" });
  const [acct, setAcct] = useState({ email: "", password: "" });

  const loadSched = () => api(`/doctors/${doctor.id}/schedules`).then(setSchedules).catch((e) => flash("error", e.message));
  const loadLeaves = () => api(`/doctors/${doctor.id}/leaves`).then(setLeaves).catch((e) => flash("error", e.message));
  useEffect(() => { loadSched(); loadLeaves(); }, [doctor.id]); // eslint-disable-line

  const run = async (fn, ok) => {
    try { await fn(); if (ok) flash("ok", ok); } catch (e) { flash("error", e.message); }
  };
  const setP = (k) => (e) => setProfile({ ...profile, [k]: e.target.value });

  return (
    <div className="editor-stack">
      <div className="card editor-head">
        <Avatar doctor={doctor} big />
        <div>
          <h2>{doctor.name}</h2>
          <p className="muted">{doctor.specialization}</p>
        </div>
        <WhatsAppButton phone={doctor.phone} text={`Selamat ${doctor.name}, dari admin Klinik Sehat. `} />
        <span className={`pill ${doctor.is_active ? "pill-on" : "pill-off"}`}>{doctor.is_active ? "Aktif" : "Nonaktif"}</span>
        <button className="btn btn-quiet" onClick={() => run(async () => { await api(`/doctors/${doctor.id}`, { method: "PUT", body: { is_active: !doctor.is_active } }); await reload(); }, doctor.is_active ? "Dokter dinonaktifkan (tidak tampil bagi pasien)" : "Dokter diaktifkan")}>
          {doctor.is_active ? "Nonaktifkan" : "Aktifkan"}
        </button>
      </div>

      <section className="card">
        <h3>Profil</h3>
        <form className="form-stack" onSubmit={(e) => { e.preventDefault(); run(async () => { await api(`/doctors/${doctor.id}`, { method: "PUT", body: { ...profile, specialization_id: Number(profile.specialization_id) } }); await reload(); }, "Profil dokter disimpan"); }}>
          <div className="form-row">
            <label>Nama<input required value={profile.name} onChange={setP("name")} /></label>
            <label>Spesialisasi
              <select value={profile.specialization_id} onChange={setP("specialization_id")}>
                {specs.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </label>
          </div>
          <label>Bio singkat<input value={profile.bio} onChange={setP("bio")} /></label>
          <label>Nomor WhatsApp dokter <span className="field-hint">(opsional; hanya terlihat oleh admin, tidak ditampilkan ke pasien)</span><input type="tel" inputMode="tel" value={profile.phone} onChange={setP("phone")} placeholder="081234567890" /></label>
          <div><button className="btn btn-primary">Simpan profil</button></div>
        </form>
      </section>

      <section className="card">
        <h3>Foto</h3>
        <DoctorPhotoEditor doctor={doctor} reload={reload} flash={flash} />
      </section>

      <section className="card">
        <h3>Jadwal praktik</h3>
        <div className="week-grid">
          {DAYS.map((d) => (
            <div key={d.n} className="week-col">
              <strong>{d.s}</strong>
              {schedules.filter((s) => s.day_of_week === d.n).map((s) => (
                <span key={s.id} className="sched-chip">
                  <b>{s.start_time.slice(0, 5)}</b><b>{s.end_time.slice(0, 5)}</b>
                  <small>{s.slot_minutes} mnt</small>
                  <button aria-label={`Hapus jadwal ${d.s} ${s.start_time.slice(0, 5)}`} onClick={() => run(async () => { await api(`/doctors/${doctor.id}/schedules/${s.id}`, { method: "DELETE" }); await loadSched(); }, "Jadwal dihapus")}><Icon name="x" size={12} /></button>
                </span>
              ))}
              {!schedules.some((s) => s.day_of_week === d.n) && <span className="week-empty">Libur</span>}
            </div>
          ))}
        </div>
        <form className="inline-form" onSubmit={(e) => { e.preventDefault(); run(async () => { await api(`/doctors/${doctor.id}/schedules`, { method: "POST", body: { ...sched, day_of_week: Number(sched.day_of_week), slot_minutes: Number(sched.slot_minutes) } }); await loadSched(); }, "Jadwal ditambahkan"); }}>
          <select value={sched.day_of_week} onChange={(e) => setSched({ ...sched, day_of_week: e.target.value })} aria-label="Hari">
            {DAYS.map((d) => <option key={d.n} value={d.n}>{d.s}</option>)}
          </select>
          <input type="time" value={sched.start_time} onChange={(e) => setSched({ ...sched, start_time: e.target.value })} aria-label="Jam mulai" required />
          <input type="time" value={sched.end_time} onChange={(e) => setSched({ ...sched, end_time: e.target.value })} aria-label="Jam selesai" required />
          <input type="number" min="10" max="120" step="5" value={sched.slot_minutes} onChange={(e) => setSched({ ...sched, slot_minutes: e.target.value })} aria-label="Menit per slot" />
          <button className="btn btn-primary">Tambah jadwal</button>
        </form>
      </section>

      <section className="card">
        <h3>Cuti dan libur</h3>
        {leaves.length === 0 ? <p className="muted">Belum ada tanggal cuti.</p> : (
          <ul className="leave-list">
            {leaves.map((l) => <li key={l.id}><strong>{new Date(`${l.date}T00:00:00`).toLocaleDateString("id-ID", { weekday: "short", day: "numeric", month: "long", year: "numeric" })}</strong>{l.reason && <span className="muted"> · {l.reason}</span>}</li>)}
          </ul>
        )}
        <form className="inline-form" onSubmit={(e) => { e.preventDefault(); run(async () => { await api(`/doctors/${doctor.id}/leaves`, { method: "POST", body: leave }); setLeave({ date: "", reason: "" }); await loadLeaves(); }, "Cuti dicatat. Pasien tidak bisa memilih jam pada tanggal itu."); }}>
          <input type="date" required value={leave.date} onChange={(e) => setLeave({ ...leave, date: e.target.value })} aria-label="Tanggal cuti" />
          <input placeholder="Alasan (opsional)" value={leave.reason} onChange={(e) => setLeave({ ...leave, reason: e.target.value })} />
          <button className="btn btn-primary">Catat cuti</button>
        </form>
      </section>

      <section className="card">
        <h3>Akun login dokter</h3>
        {doctor.user_id ? (
          <p className="acct-ok"><Icon name="check" size={18} /> Terhubung dengan akun login (id {doctor.user_id}). Dokter masuk lewat halaman <strong>/staf</strong>.</p>
        ) : (
          <>
            <p className="muted">Belum ada akun login. Buat akun agar dokter bisa melihat pasiennya di halaman <strong>/staf</strong>.</p>
            <form className="inline-form" onSubmit={(e) => { e.preventDefault(); run(async () => {
              const created = await api("/auth/users", { method: "POST", body: { name: doctor.name, email: acct.email, password: acct.password, role: "doctor" } });
              await api(`/doctors/${doctor.id}`, { method: "PUT", body: { user_id: created.user.id } });
              setAcct({ email: "", password: "" }); await reload();
            }, "Akun dokter dibuat dan dihubungkan. Berikan email dan password ini kepada dokter."); }}>
              <input type="email" required placeholder="Email dokter" value={acct.email} onChange={(e) => setAcct({ ...acct, email: e.target.value })} aria-label="Email dokter" />
              <input type="text" required minLength={8} placeholder="Password (min. 8 karakter)" value={acct.password} onChange={(e) => setAcct({ ...acct, password: e.target.value })} aria-label="Password dokter" autoComplete="off" />
              <button className="btn btn-primary">Buat akun</button>
            </form>
          </>
        )}
      </section>
    </div>
  );
}

// Unggah, ganti, atau hapus foto dokter. Pengiriman ke server baru terjadi saat tombol "Simpan foto" ditekan.
function DoctorPhotoEditor({ doctor, reload, flash }) {
  const [file, setFile] = useState(null);
  const [busy, setBusy] = useState(false);

  async function save() {
    setBusy(true);
    try {
      const fd = new FormData();
      fd.append("photo", file);
      await apiUpload(`/doctors/${doctor.id}/photo`, fd);
      setFile(null);
      await reload();
      flash("ok", "Foto dokter disimpan");
    } catch (e) {
      flash("error", e.message);
    } finally {
      setBusy(false);
    }
  }
  async function remove() {
    if (!window.confirm("Hapus foto dokter ini? Kartu dokter akan menampilkan inisial nama.")) return;
    setBusy(true);
    try {
      await api(`/doctors/${doctor.id}/photo`, { method: "DELETE" });
      await reload();
      flash("ok", "Foto dihapus");
    } catch (e) {
      flash("error", e.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <PhotoPicker file={file} onChange={setFile} current={doctor.photo_url} />
      <div className="actions" style={{ marginTop: "0.8rem" }}>
        {file && <button className="btn btn-primary" disabled={busy} onClick={save}>{busy ? "Mengunggah..." : "Simpan foto"}</button>}
        {doctor.photo_url && !file && <button className="btn btn-danger" disabled={busy} onClick={remove}>Hapus foto</button>}
      </div>
    </>
  );
}
