import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { api, formatDate, todayISO, GENDER_LABEL } from "../services/api";

export default function Book() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [doctor, setDoctor] = useState(null);
  const [me, setMe] = useState(null); // { user, profile }
  // Dari halaman profil dokter: ?tanggal=YYYY-MM-DD&jam=HH:MM mengisi pilihan awal (divalidasi, bukan dipercaya begitu saja)
  const [params] = useSearchParams();
  const presetDate = /^\d{4}-\d{2}-\d{2}$/.test(params.get("tanggal") || "") && params.get("tanggal") >= todayISO(0) ? params.get("tanggal") : null;
  const presetTime = useRef(/^\d{2}:\d{2}$/.test(params.get("jam") || "") ? params.get("jam") : null);
  const [date, setDate] = useState(presetDate || todayISO(1));
  const [slots, setSlots] = useState([]);
  const [time, setTime] = useState("");
  const [complaint, setComplaint] = useState("");
  const [error, setError] = useState("");
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => { api(`/doctors/${id}`).then(setDoctor).catch((e) => setError(e.message)); }, [id]);
  useEffect(() => { api("/auth/profile").then(setMe).catch((e) => setError(e.message)); }, []);

  async function loadSlots() {
    setLoadingSlots(true);
    try {
      const data = await api(`/appointments/slots?doctor_id=${id}&date=${date}`);
      setSlots(data.slots);
      const want = presetTime.current;
      presetTime.current = null; // hanya dipakai sekali
      if (want && data.slots.some((s) => s.time === want && s.available)) setTime(want);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoadingSlots(false);
    }
  }
  useEffect(() => { setTime(""); setError(""); if (date) loadSlots(); }, [id, date]); // eslint-disable-line

  async function onSubmit(e) {
    e.preventDefault();
    setError("");
    setSaving(true);
    try {
      await api("/appointments", { method: "POST", body: { doctor_id: Number(id), date, time, complaint } });
      const notifyTo = profile?.notify_phone ? me.user.phone : null;
      navigate("/appointments", { state: { justRequested: true, notifyTo } });
    } catch (err) {
      setError(err.message);
      setTime("");
      loadSlots(); // jam mungkin baru saja diambil orang lain
    } finally {
      setSaving(false);
    }
  }

  if (!doctor) return error ? <p className="alert alert-error">{error}</p> : <p className="muted">Memuat...</p>;

  const profile = me?.profile;
  const profileReady = Boolean(profile?.date_of_birth && me?.user?.phone);
  const maskPhone = (p) => (p && p.length > 7 ? `${p.slice(0, 4)}****${p.slice(-3)}` : p);
  const anyAvailable = slots.some((s) => s.available);

  return (
    <form className="panel" onSubmit={onSubmit}>
      <h1>Permintaan janji dengan {doctor.name}</h1>
      <p className="spec">{doctor.specialization}</p>

      <p className="flow-note">
        Permintaan Anda diperiksa admin klinik, yang akan menghubungi dokter terlebih dahulu.
        Anda mendapat email saat permintaan <strong>disetujui</strong> atau <strong>ditolak</strong>. Jam yang Anda pilih ditahan selama menunggu.
      </p>

      {me && !profileReady && (
        <p className="alert alert-error">
          Data diri Anda belum lengkap (tanggal lahir dan nomor WhatsApp). <Link to="/profil">Lengkapi profil</Link> dulu sebelum mengirim permintaan.
        </p>
      )}
      {profileReady && (
        <div className="profile-summary">
          <strong>Data yang dikirim bersama permintaan ini</strong>
          <p>
            {me.user.name}, {profile.age} tahun{profile.gender ? `, ${GENDER_LABEL[profile.gender]}` : ""}
            {profile.allergies ? ` · Alergi: ${profile.allergies}` : " · Alergi: tidak dicatat"}
          </p>
          <p>
            {profile.notify_phone
              ? <>Kabar persetujuan dikirim ke WhatsApp <strong>{maskPhone(me.user.phone)}</strong>.</>
              : <>Pemberitahuan WhatsApp <strong>tidak aktif</strong>. Cek status di halaman Janji temu saya.</>}
          </p>
          <Link to="/profil">Ubah data diri, nomor, dan rekam medis</Link>
        </div>
      )}

      <label className="date-field">Tanggal kunjungan
        <input type="date" min={todayISO(0)} value={date} onChange={(e) => setDate(e.target.value)} required />
      </label>

      <fieldset>
        <legend>Pilih jam pada {date && formatDate(date)}</legend>
        {loadingSlots && <p className="muted">Memuat jam praktik...</p>}
        {!loadingSlots && slots.length === 0 && <p className="muted">Dokter tidak praktik pada tanggal ini. Pilih tanggal lain.</p>}
        {!loadingSlots && slots.length > 0 && !anyAvailable && <p className="muted">Semua jam pada tanggal ini sudah penuh.</p>}
        <div className="slot-grid">
          {slots.map((s) => (
            <button
              type="button"
              key={s.time}
              className={`slot ${time === s.time ? "slot-selected" : ""}`}
              disabled={!s.available}
              aria-pressed={time === s.time}
              onClick={() => setTime(s.time)}
            >
              {s.time}
            </button>
          ))}
        </div>
      </fieldset>

      <label>Keluhan (wajib diisi)
        <textarea
          rows={4}
          required
          minLength={5}
          maxLength={1000}
          value={complaint}
          onChange={(e) => setComplaint(e.target.value)}
          placeholder="Ceritakan keluhan Anda: apa yang dirasakan, sejak kapan, dan seberapa parah."
        />
      </label>

      {error && <p className="alert alert-error">{error}</p>}
      <button className="btn btn-primary" disabled={!time || saving || !profileReady}>
        {saving ? "Mengirim..." : "Kirim permintaan janji temu"}
      </button>
    </form>
  );
}
