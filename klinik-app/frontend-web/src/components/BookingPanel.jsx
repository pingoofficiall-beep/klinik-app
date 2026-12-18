import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api, todayISO, formatDate } from "../services/api";
import Icon from "./icons";

const WEEKDAYS = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"]; // Senin lebih dulu
const pad = (n) => String(n).padStart(2, "0");
const iso = (y, m, d) => `${y}-${pad(m + 1)}-${pad(d)}`;
const dow = (isoDate) => new Date(`${isoDate}T00:00:00`).getDay(); // 0 = Minggu (sama dengan database)
const monthLabel = (y, m) => new Date(y, m, 1).toLocaleDateString("id-ID", { month: "long", year: "numeric" });
const MAX_MONTHS_AHEAD = 6;

// Kalender + jam praktik di halaman profil dokter. Tombol di bawah membawa tanggal dan jam yang dipilih
// ke halaman /book/:id (yang menambahkan keluhan dan mengirim permintaan).
export default function BookingPanel({ doctor, leaves, user }) {
  const navigate = useNavigate();
  const today = todayISO(0);
  const [cursor, setCursor] = useState(() => ({ y: Number(today.slice(0, 4)), m: Number(today.slice(5, 7)) - 1 }));
  const [date, setDate] = useState("");
  const [slots, setSlots] = useState([]);
  const [loading, setLoading] = useState(true);
  const [time, setTime] = useState("");
  const [error, setError] = useState("");

  const practice = useMemo(() => new Set(String(doctor.practice_days ?? "").split(",").filter(Boolean).map(Number)), [doctor.practice_days]);
  const leaveSet = useMemo(() => new Set((leaves || []).map((l) => String(l.date).slice(0, 10))), [leaves]);
  const isOpen = (d) => Boolean(doctor.is_active) && d >= today && practice.has(dow(d)) && !leaveSet.has(d);

  const fetchSlots = (d) => api(`/appointments/slots?doctor_id=${doctor.id}&date=${d}`).then((r) => r.slots);

  // Saat dibuka: pilih otomatis tanggal terdekat yang masih punya jam kosong (maksimal 8 pengecekan).
  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      setError("");
      try {
        let checked = 0;
        for (let i = 0; i < 45 && checked < 8; i++) {
          const d = new Date(`${today}T00:00:00`);
          d.setDate(d.getDate() + i);
          const ds = d.toLocaleDateString("sv-SE");
          if (!isOpen(ds)) continue;
          checked++;
          const s = await fetchSlots(ds);
          if (cancelled) return;
          if (s.some((x) => x.available)) {
            setDate(ds);
            setSlots(s);
            setCursor({ y: d.getFullYear(), m: d.getMonth() });
            setLoading(false);
            return;
          }
        }
      } catch (e) {
        if (!cancelled) setError(e.message);
      }
      if (!cancelled) setLoading(false);
    })();
    return () => { cancelled = true; };
  }, [doctor.id, doctor.practice_days, doctor.is_active, leaveSet]); // eslint-disable-line

  async function pick(d) {
    if (d === date) return;
    setDate(d);
    setTime("");
    setError("");
    setLoading(true);
    try {
      setSlots(await fetchSlots(d));
    } catch (e) {
      setSlots([]);
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  const first = (new Date(cursor.y, cursor.m, 1).getDay() + 6) % 7; // kolom hari pertama (Senin = 0)
  const daysInMonth = new Date(cursor.y, cursor.m + 1, 0).getDate();
  const nowM = Number(today.slice(5, 7)) - 1;
  const nowY = Number(today.slice(0, 4));
  const monthsFromNow = (cursor.y - nowY) * 12 + (cursor.m - nowM);
  const shift = (n) => setCursor(({ y, m }) => { const t = new Date(y, m + n, 1); return { y: t.getFullYear(), m: t.getMonth() }; });

  const groups = [
    { name: "Pagi", items: slots.filter((s) => s.time < "12:00") },
    { name: "Siang", items: slots.filter((s) => s.time >= "12:00" && s.time < "16:00") },
    { name: "Sore", items: slots.filter((s) => s.time >= "16:00") },
  ].filter((g) => g.items.length);
  const anyAvailable = slots.some((s) => s.available);

  const isPatient = user?.role === "patient";
  const go = () => navigate(`/book/${doctor.id}?tanggal=${date}&jam=${time}`);

  return (
    <section className="bk" aria-labelledby="bk-title">
      <h2 id="bk-title">Buat janji temu</h2>

      {!doctor.is_active ? (
        <p className="alert alert-warn">Dokter ini sedang tidak menerima janji temu baru.</p>
      ) : (
        <>
          <div className="bk-month">
            <strong aria-live="polite">{monthLabel(cursor.y, cursor.m)}</strong>
            <span>
              <button type="button" className="bk-nav" onClick={() => shift(-1)} disabled={monthsFromNow <= 0} aria-label="Bulan sebelumnya"><Icon name="chevL" size={18} /></button>
              <button type="button" className="bk-nav" onClick={() => shift(1)} disabled={monthsFromNow >= MAX_MONTHS_AHEAD} aria-label="Bulan berikutnya"><Icon name="chevR" size={18} /></button>
            </span>
          </div>

          <div className="bk-cal" role="group" aria-label={`Kalender ${monthLabel(cursor.y, cursor.m)}`}>
            {WEEKDAYS.map((w) => <span key={w} className="bk-wd" aria-hidden="true">{w}</span>)}
            {Array.from({ length: first }, (_, i) => <span key={`b${i}`} />)}
            {Array.from({ length: daysInMonth }, (_, i) => {
              const d = iso(cursor.y, cursor.m, i + 1);
              const open = isOpen(d);
              return (
                <button
                  key={d}
                  type="button"
                  className={`bk-day ${d === date ? "bk-day-on" : ""} ${d === today ? "bk-day-today" : ""}`}
                  disabled={!open}
                  aria-pressed={d === date}
                  aria-label={`${formatDate(d)}${open ? "" : ", tidak ada praktik"}`}
                  onClick={() => pick(d)}
                >
                  {i + 1}
                </button>
              );
            })}
          </div>
          {practice.size === 0 && <p className="muted bk-note">Jadwal praktik dokter ini belum tersedia.</p>}

          {date && (
            <div className="bk-times">
              <h3>Jam pada {formatDate(date)}</h3>
              {loading && <p className="muted">Memuat jam praktik...</p>}
              {!loading && !anyAvailable && slots.length > 0 && <p className="muted">Semua jam pada tanggal ini sudah penuh.</p>}
              {!loading && groups.map((g) => (
                <fieldset key={g.name}>
                  <legend>{g.name}</legend>
                  <div className="bk-slots">
                    {g.items.map((s) => (
                      <button key={s.time} type="button" className={`slot ${time === s.time ? "slot-selected" : ""}`} disabled={!s.available} aria-pressed={time === s.time} onClick={() => setTime(s.time)}>
                        {s.time}
                      </button>
                    ))}
                  </div>
                </fieldset>
              ))}
            </div>
          )}
          {!date && loading && <p className="muted bk-note">Mencari jadwal terdekat...</p>}
          {!date && !loading && !error && practice.size > 0 && <p className="muted bk-note">Belum ada jam kosong dalam waktu dekat. Coba pilih bulan berikutnya.</p>}
          {error && <p className="alert alert-error">{error}</p>}

          {user && !isPatient ? (
            <p className="muted bk-note">Hanya akun pasien yang dapat membuat janji temu.</p>
          ) : (
            <button type="button" className="btn btn-primary btn-block bk-go" disabled={!date || !time} onClick={go}>
              {user ? "Lanjut buat janji" : "Masuk untuk membuat janji"}
            </button>
          )}
          <p className="bk-note muted">Permintaan diperiksa admin klinik dan baru berlaku setelah disetujui.</p>
        </>
      )}
    </section>
  );
}
