import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../services/api";
import { CATEGORIES, VISIT_TYPES, VISIT_LABEL, fmtScore, fmtReviewDate, initialsOf } from "../services/reviews";
import { Stars, StarInput } from "./Stars";
import Icon from "./icons";

const PAGE = 10;

// Memuat statistik dan ulasan satu dokter (publik, tanpa login). more() menambah halaman berikutnya.
export function useDoctorReviews(doctorId) {
  const [data, setData] = useState(null); // { stats, reviews, page, pages, total }
  const [error, setError] = useState("");
  const [loadingMore, setLoadingMore] = useState(false);

  const load = useCallback(() => {
    setError("");
    return api(`/reviews/doctor/${doctorId}?page=1&limit=${PAGE}`).then(setData).catch((e) => setError(e.message));
  }, [doctorId]);
  useEffect(() => { setData(null); load(); }, [load]);

  async function more() {
    if (!data || data.page >= data.pages) return;
    setLoadingMore(true);
    try {
      const next = await api(`/reviews/doctor/${doctorId}?page=${data.page + 1}&limit=${PAGE}`);
      setData((d) => ({ ...next, reviews: [...d.reviews, ...next.reviews.filter((r) => !d.reviews.some((x) => x.id === r.id))] }));
    } catch (e) {
      setError(e.message);
    } finally {
      setLoadingMore(false);
    }
  }
  return { data, error, reload: load, more, loadingMore };
}

function ReviewForm({ doctorId, initial, onSaved, onCancel }) {
  const [form, setForm] = useState({
    wait: initial?.ratings.wait || 0,
    manner: initial?.ratings.manner || 0,
    explain: initial?.ratings.explain || 0,
    visit_type: initial?.visit_type || "",
    comment: initial?.comment || "",
    anonymous: initial?.anonymous || false,
  });
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));
  const ready = form.wait && form.manner && form.explain && form.visit_type;

  async function submit(e) {
    e.preventDefault();
    setError("");
    setSaving(true);
    try {
      await api(`/reviews/doctor/${doctorId}/me`, { method: "PUT", body: form });
      onSaved();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <form className="rv-form" onSubmit={submit} aria-labelledby="rv-form-title">
      <h3 id="rv-form-title">{initial ? "Ubah ulasan Anda" : "Tulis ulasan Anda"}</h3>
      <div className="rv-form-cats">
        {CATEGORIES.map((c) => (
          <div key={c.key} className="rv-form-cat">
            <span className="rv-cat-label">{c.label}</span>
            <StarInput value={form[c.key]} onChange={(v) => set(c.key, v)} label={c.label} />
          </div>
        ))}
      </div>
      <label>Jenis kunjungan
        <select value={form.visit_type} onChange={(e) => set("visit_type", e.target.value)} required>
          <option value="" disabled>Pilih jenis kunjungan</option>
          {VISIT_TYPES.map((v) => <option key={v.key} value={v.key}>{v.label}</option>)}
        </select>
      </label>
      <label>Komentar <span className="field-hint">(opsional)</span>
        <textarea rows={4} maxLength={1000} value={form.comment} onChange={(e) => set("comment", e.target.value)}
          placeholder="Ceritakan pengalaman Anda. Hindari menulis data pribadi atau rincian penyakit." />
        <span className="field-hint">{form.comment.length}/1000</span>
      </label>
      <label className="consent">
        <input type="checkbox" checked={form.anonymous} onChange={(e) => set("anonymous", e.target.checked)} />
        <span>Tampilkan sebagai <strong>Pasien anonim</strong>. Jika tidak dicentang, tampil dengan nama singkat (misalnya "Budi S.").</span>
      </label>
      {error && <p className="alert alert-error" role="alert">{error}</p>}
      <div className="rv-form-actions">
        <button className="btn btn-primary" disabled={!ready || saving}>{saving ? "Menyimpan..." : initial ? "Simpan perubahan" : "Kirim ulasan"}</button>
        {onCancel && <button type="button" className="btn btn-quiet" onClick={onCancel}>Batal</button>}
      </div>
    </form>
  );
}

function ReviewItem({ r, mine, canModerate, onDelete, onEdit }) {
  return (
    <li className={`rv ${mine ? "rv-mine" : ""}`}>
      <div className="rv-avatar" aria-hidden="true">{r.anonymous ? <Icon name="user" size={18} /> : initialsOf(r.author)}</div>
      <div className="rv-body">
        <div className="rv-head">
          <strong>{r.author}</strong>
          {mine && <span className="pill pill-me">Ulasan Anda</span>}
          <span className="rv-verified" title="Pasien ini sudah berobat ke dokter ini (janji temu selesai)"><Icon name="check" size={13} /> Pasien terverifikasi</span>
          <span className="rv-date">{fmtReviewDate(r.created_at)}{r.edited ? " · diubah" : ""}</span>
        </div>
        <div className="rv-score">
          <Stars value={r.ratings.average} size={15} />
          <strong>{fmtScore(r.ratings.average)}</strong>
          <span className="rv-tag">{VISIT_LABEL[r.visit_type]}</span>
        </div>
        <p className="rv-sub">{CATEGORIES.map((c) => `${c.label} ${r.ratings[c.key]}`).join(" · ")}</p>
        {r.comment && <p className="rv-comment">{r.comment}</p>}
        {(mine || canModerate) && (
          <div className="rv-actions">
            {mine && onEdit && <button type="button" className="link-btn" onClick={onEdit}>Ubah</button>}
            <button type="button" className="link-btn rv-del" onClick={onDelete}>{canModerate && !mine ? "Hapus (admin)" : "Hapus"}</button>
          </div>
        )}
      </div>
    </li>
  );
}

// Daftar ulasan + formulir. ATURAN: pengunjung dan pasien yang belum pernah berobat hanya bisa MELIHAT.
// Keputusan boleh/tidaknya ada di server (GET /api/reviews/doctor/:id/me); tampilan ini hanya mengikuti.
export default function ReviewSection({ doctorId, doctorName, user, reviews }) {
  const { data, error, reload, more, loadingMore } = reviews;
  const isPatient = user?.role === "patient";
  const isAdmin = user?.role === "admin";
  const [me, setMe] = useState(null); // { can_review, reason, message, review }
  const [meError, setMeError] = useState("");
  const [editing, setEditing] = useState(false);
  const [notice, setNotice] = useState("");
  const [actionError, setActionError] = useState("");

  const loadMe = useCallback(() => {
    if (!isPatient) { setMe(null); return Promise.resolve(); }
    setMeError("");
    return api(`/reviews/doctor/${doctorId}/me`).then(setMe).catch((e) => setMeError(e.message));
  }, [doctorId, isPatient]);
  useEffect(() => { loadMe(); }, [loadMe]);

  const refresh = () => Promise.all([reload(), loadMe()]);

  async function removeMine() {
    if (!window.confirm("Hapus ulasan Anda untuk dokter ini?")) return;
    setActionError("");
    try {
      await api(`/reviews/doctor/${doctorId}/me`, { method: "DELETE" });
      setNotice("Ulasan Anda sudah dihapus.");
      await refresh();
    } catch (e) { setActionError(e.message); }
  }
  async function removeAsAdmin(id) {
    if (!window.confirm("Hapus ulasan ini dari halaman dokter? Tindakan ini tidak bisa dibatalkan.")) return;
    setActionError("");
    try {
      await api(`/reviews/${id}`, { method: "DELETE" });
      await reload();
    } catch (e) { setActionError(e.message); }
  }

  const mineId = me?.review?.id;
  const list = (data?.reviews || []).filter((r) => r.id !== mineId); // ulasan sendiri ditampilkan terpisah di atas

  let gate = null;
  if (!user) {
    gate = (
      <div className="rv-gate">
        <Icon name="message" size={20} />
        <div>
          <strong>Hanya pasien yang pernah berobat yang bisa menulis ulasan.</strong>
          <p>Siapa pun boleh membaca ulasan. <Link to="/login" state={{ from: `/dokter/${doctorId}` }}>Masuk</Link> atau <Link to="/register">daftar</Link> untuk membuat janji temu dengan {doctorName}.</p>
        </div>
      </div>
    );
  } else if (isPatient && meError) {
    gate = <p className="alert alert-error">{meError}</p>;
  } else if (isPatient && me && !me.can_review && !me.review) {
    gate = (
      <div className="rv-gate">
        <Icon name="message" size={20} />
        <div>
          <strong>Anda belum bisa menulis ulasan.</strong>
          <p>{me.message}</p>
          {me.reason === "no_appointment" && <p><a href="#bk-title">Buat janji temu</a> dengan dokter ini, lalu kembali setelah kunjungan selesai.</p>}
          {me.reason === "visit_pending" && <p><Link to="/appointments">Lihat janji temu saya</Link></p>}
        </div>
      </div>
    );
  }

  return (
    <section className="rvs" id="ulasan" aria-labelledby="rvs-title">
      <h2 id="rvs-title" className="dp-h">Ulasan pasien {data && <span className="muted rvs-count">({data.stats.count})</span>}</h2>

      {notice && <p className="alert alert-ok" role="status">{notice}</p>}
      {actionError && <p className="alert alert-error" role="alert">{actionError}</p>}
      {gate}

      {isPatient && me?.can_review && (editing || !me.review) && (
        <ReviewForm
          doctorId={doctorId}
          initial={me.review}
          onCancel={me.review ? () => setEditing(false) : null}
          onSaved={async () => { setEditing(false); setNotice(me.review ? "Ulasan Anda diperbarui." : "Terima kasih, ulasan Anda sudah tampil."); await refresh(); }}
        />
      )}

      {error && <p className="alert alert-error">{error}</p>}
      {!data && !error && <p className="muted">Memuat ulasan...</p>}

      <ul className="rv-list">
        {me?.review && !editing && (
          <ReviewItem r={me.review} mine onEdit={me.can_review ? () => { setNotice(""); setEditing(true); } : null} onDelete={removeMine} />
        )}
        {list.map((r) => <ReviewItem key={r.id} r={r} canModerate={isAdmin} onDelete={() => removeAsAdmin(r.id)} />)}
      </ul>

      {data && data.stats.count === 0 && !me?.review && <p className="muted">Belum ada ulasan untuk dokter ini.</p>}
      {data && data.page < data.pages && (
        <button type="button" className="btn btn-quiet" onClick={more} disabled={loadingMore}>{loadingMore ? "Memuat..." : "Tampilkan ulasan lainnya"}</button>
      )}
    </section>
  );
}
