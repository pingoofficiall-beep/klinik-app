import { useEffect, useState } from "react";
import { api } from "../../services/api";
import Icon from "../../components/icons";

const PROVIDER_NAME = { log: "Simulasi (log)", fonnte: "Fonnte", meta: "WhatsApp resmi (Meta)" };

function Item({ state, title, children }) {
  return (
    <li>
      <span className={`ck ck-${state}`}><Icon name={state === "ok" ? "check" : state === "warn" ? "alert" : "x"} size={15} /></span>
      <div><strong>{title}</strong>{children}</div>
    </li>
  );
}

export default function AdminWhatsApp() {
  const [st, setSt] = useState(null);
  const [error, setError] = useState("");
  const [phone, setPhone] = useState("");
  const [result, setResult] = useState(null);
  const [sending, setSending] = useState(false);

  const load = () => api("/notifications/status").then(setSt).catch((e) => setError(e.message));
  useEffect(() => { load(); }, []);

  async function sendTest(e) {
    e.preventDefault();
    setResult(null); setSending(true);
    try {
      setResult(await api("/notifications/test", { method: "POST", body: { phone } }));
      load();
    } catch (err) {
      setResult({ ok: false, error: err.message });
    } finally {
      setSending(false);
    }
  }

  if (error) return <p className="alert alert-error">{error}</p>;
  if (!st) return <p className="muted">Memeriksa...</p>;

  const dev = st.device;
  return (
    <>
      <header className="dash-head">
        <div>
          <h1>Pemberitahuan WhatsApp</h1>
          <p className="muted">Periksa apakah pesan benar-benar sampai ke nomor pasien, dan kirim pesan tes.</p>
        </div>
        <span className={`mode-badge ${st.ready ? "mode-live" : "mode-sim"}`}>{st.ready ? "Aktif" : st.simulation ? "Mode simulasi" : "Belum siap"}</span>
      </header>

      <section className="card">
        <h2>Status</h2>
        <ul className="check-list">
          <Item state={st.simulation ? "bad" : "ok"} title={`Penyedia: ${PROVIDER_NAME[st.provider] || st.provider}`}>
            {st.simulation
              ? <p className="muted">Mode simulasi: pesan <strong>hanya dicetak di terminal</strong> dan tidak dikirim ke WhatsApp. Ubah <code>WA_PROVIDER</code> di file <code>.env</code>, lalu jalankan ulang aplikasi.</p>
              : <p className="muted">Penyedia dipilih lewat <code>WA_PROVIDER</code> di file <code>.env</code>.</p>}
          </Item>
          {!st.simulation && (
            <Item state={st.missing.length ? "bad" : "ok"} title="Kelengkapan pengaturan">
              {st.missing.length
                ? <p className="muted">Belum diisi di <code>.env</code>: {st.missing.map((m) => <code key={m}> {m} </code>)}</p>
                : <p className="muted">Semua pengaturan yang dibutuhkan sudah terisi.</p>}
            </Item>
          )}
          {st.provider === "fonnte" && !st.missing.length && (
            <Item state={!dev?.ok ? "bad" : dev.connected ? "ok" : "bad"} title="Perangkat WhatsApp di Fonnte">
              {!dev?.ok
                ? <p className="muted">Gagal memeriksa: {dev?.reason}. Pastikan token benar.</p>
                : dev.connected
                  ? <p className="muted">Terhubung ({dev.device}). Paket {dev.package}, sisa kuota {dev.quota}, berlaku sampai {dev.expired}.</p>
                  : <p className="muted">Perangkat <strong>terputus</strong>. Buka dashboard Fonnte, menu Device, lalu hubungkan ulang dengan memindai kode QR.</p>}
            </Item>
          )}
          <Item state="warn" title="Persetujuan pasien">
            <p className="muted">Pesan hanya dikirim ke pasien yang mencentang persetujuan di Profil. Pasien lama harus mencentangnya dulu.</p>
          </Item>
        </ul>
      </section>

      <section className="card" style={{ marginTop: "1rem" }}>
        <h2>Kirim pesan tes</h2>
        <p className="muted card-sub">Disarankan ke nomor <strong>lain</strong>, bukan nomor yang sedang dihubungkan ke penyedia.</p>
        <form className="test-form" onSubmit={sendTest}>
          <input type="tel" required placeholder="Contoh: 081234567890" value={phone} onChange={(e) => setPhone(e.target.value)} aria-label="Nomor tujuan tes" />
          <button className="btn btn-primary" disabled={sending}>{sending ? "Mengirim..." : "Kirim pesan tes"}</button>
        </form>
        {result && (
          <p className={`alert ${result.status === "logged" ? "alert-warn" : result.ok ? "alert-ok" : "alert-error"}`} style={{ marginTop: "1rem" }}>
            {result.status === "logged" && "Mode simulasi: pesan dicetak di terminal service notifikasi, TIDAK dikirim ke WhatsApp. Ubah WA_PROVIDER agar terkirim sungguhan."}
            {result.status === "sent" && `Diserahkan ke ${PROVIDER_NAME[result.provider]}. Cek WhatsApp di nomor itu. Jika belum masuk dalam beberapa menit, periksa perangkat dan kuota di dashboard penyedia.`}
            {!result.ok && `Gagal: ${result.error}`}
          </p>
        )}
      </section>

      {st.simulation && (
        <section className="card" style={{ marginTop: "1rem" }}>
          <h2>Cara mengaktifkan lewat Fonnte</h2>
          <ol className="steps">
            <li>Daftar di fonnte.com, buka menu <strong>Device</strong>, klik <strong>Connect</strong>, lalu pindai kode QR lewat WhatsApp (Perangkat tertaut).</li>
            <li>Salin <strong>token</strong> perangkat dari dashboard Fonnte.</li>
            <li>Di file <code>.env</code> isi <code>WA_PROVIDER=fonnte</code> dan <code>FONNTE_TOKEN=tokenAnda</code>.</li>
            <li>Hentikan aplikasi dengan <code>Ctrl + C</code>, jalankan lagi, lalu muat ulang halaman ini.</li>
          </ol>
        </section>
      )}
    </>
  );
}
