// Pengujian fitur ulasan dokter. Jalankan: npm test   (tanpa database; model diganti tiruan di memori)
// Yang diuji: aturan "hanya pasien yang pernah berobat boleh menulis", validasi, penyamaran nama, statistik.
// Yang TIDAK diuji di sini: query SQL asli (butuh MySQL). Lihat README bagian "Cara menguji".
const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("path");

const { eligibleStatuses, displayName, validateReview, shapeStats } = require("../src/utils/reviews");

// ---- model tiruan di memori ----
const appts = [];
let reviews = [];
let nextId = 1;
const stub = {
  qualifyingAppointment: async (pid, did, statuses) =>
    appts.filter((a) => a.patient_id === pid && a.doctor_id === did && statuses.includes(a.status)).sort((a, b) => b.id - a.id)[0],
  hasOpenAppointment: async (pid, did) => appts.some((a) => a.patient_id === pid && a.doctor_id === did && ["pending", "confirmed"].includes(a.status)),
  byDoctorPatient: async (did, pid) => reviews.find((r) => r.doctor_id === did && r.patient_id === pid),
  async upsert({ doctorId, patientId, appointmentId, authorName, fields }) {
    const ex = reviews.find((r) => r.doctor_id === doctorId && r.patient_id === patientId);
    if (ex) { Object.assign(ex, fields, { appointment_id: appointmentId, author_name: authorName, updated_at: "2026-12-17 10:00:00" }); return { review: ex, created: false }; }
    const r = { id: nextId++, doctor_id: doctorId, patient_id: patientId, appointment_id: appointmentId, author_name: authorName, ...fields, created_at: "2026-12-16 10:00:00", updated_at: "2026-12-16 10:00:00" };
    reviews.push(r);
    return { review: r, created: true };
  },
  removeMine: async (did, pid) => { const n = reviews.length; reviews = reviews.filter((r) => !(r.doctor_id === did && r.patient_id === pid)); return n - reviews.length; },
  removeById: async (id) => { const n = reviews.length; reviews = reviews.filter((r) => r.id !== id); return n - reviews.length; },
  list: async (did) => ({ total: reviews.filter((r) => r.doctor_id === did).length, rows: reviews.filter((r) => r.doctor_id === did) }),
  aggregate: async (did) => {
    const rs = reviews.filter((r) => r.doctor_id === did);
    const avg = (k) => (rs.length ? rs.reduce((s, r) => s + Number(r[k]), 0) / rs.length : null);
    const group = (f) => { const m = {}; rs.forEach((r) => { m[f(r)] = (m[f(r)] || 0) + 1; }); return m; };
    return {
      agg: { n: rs.length, wait: avg("rating_wait"), manner: avg("rating_manner"), explain: avg("rating_explain"), overall: avg("rating_avg") },
      stars: Object.entries(group((r) => Math.round(r.rating_avg))).map(([star, n]) => ({ star, n })),
      types: Object.entries(group((r) => r.visit_type)).map(([visit_type, n]) => ({ visit_type, n })),
    };
  },
  summary: async () => [],
};
const modelPath = require.resolve("../src/models/review.model");
require.cache[modelPath] = { id: modelPath, filename: modelPath, loaded: true, exports: stub };
const c = require("../src/controllers/review.controller");

const mkRes = () => ({ code: 200, body: undefined, status(x) { this.code = x; return this; }, json(b) { this.body = b; return this; }, end() { return this; } });
const call = async (fn, { user, params = {}, body = {}, query = {} }) => { const res = mkRes(); await fn({ user, params, body, query }, res); return res; };
const good = { wait: 5, manner: 4, explain: 5, visit_type: "consultation", comment: "Dokternya ramah." };
const reset = () => { appts.length = 0; reviews = []; nextId = 1; };

test("eligibleStatuses: bawaan hanya completed; status berbahaya ditolak", () => {
  assert.deepEqual(eligibleStatuses(undefined), ["completed"]);
  assert.deepEqual(eligibleStatuses(""), ["completed"]);
  assert.deepEqual(eligibleStatuses("completed,confirmed"), ["completed", "confirmed"]);
  assert.deepEqual(eligibleStatuses("pending,cancelled,rejected"), ["completed"], "pending/cancelled/rejected tidak boleh memberi hak ulasan");
});

test("displayName: nama disamarkan, anonim, satu kata, huruf non-ASCII", () => {
  assert.equal(displayName("Budi Santoso", false), "Budi S.");
  assert.equal(displayName("Siti Nur Aisyah", false), "Siti A.");
  assert.equal(displayName("Budi", false), "Budi");
  assert.equal(displayName("  ", false), "Pasien");
  assert.equal(displayName("Budi Santoso", true), "Pasien anonim");
  assert.equal(displayName("Ayu Éka", false), "Ayu É.");
});

test("validateReview: rating wajib 1-5 bulat, jenis kunjungan wajib, komentar maks 1000", () => {
  assert.ok(validateReview(good).value);
  assert.equal(validateReview(good).value.rating_avg, 4.67);
  for (const bad of [0, 6, 3.5, "x", null, undefined, -1]) assert.ok(validateReview({ ...good, wait: bad }).error, `wait=${bad}`);
  assert.ok(validateReview({ ...good, visit_type: "hack" }).error);
  assert.ok(validateReview({ ...good, comment: "x".repeat(1001) }).error);
  assert.equal(validateReview({ ...good, comment: "   " }).value.comment, null);
  assert.equal(validateReview({ ...good, wait: "4" }).value.rating_wait, 4, "angka dalam teks diterima");
  assert.equal(validateReview({ ...good, anonymous: "true" }).value.is_anonymous, false, "hanya boolean true yang dianggap anonim");
});

test("shapeStats: kosong dan terisi", () => {
  const empty = shapeStats({ n: 0 }, [], []);
  assert.equal(empty.count, 0); assert.equal(empty.average, null);
  assert.deepEqual(empty.distribution, { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 });
  const s = shapeStats({ n: "3", wait: "4.3333", manner: "4", explain: "5", overall: "4.4444" }, [{ star: "5", n: "2" }, { star: "4", n: "1" }], [{ visit_type: "first", n: "3" }]);
  assert.equal(s.count, 3); assert.equal(s.average, 4.44); assert.equal(s.wait, 4.33);
  assert.equal(s.distribution[5], 2); assert.equal(s.visit_types.first, 3); assert.equal(s.visit_types.other, 0);
});

test("ATURAN: pasien tanpa janji temu TIDAK bisa menulis ulasan", async () => {
  reset();
  const r = await call(c.saveMine, { user: { id: 1, role: "patient" }, params: { doctorId: "7" }, body: good });
  assert.equal(r.code, 403); assert.equal(r.body.reason, "no_appointment");
  assert.equal(reviews.length, 0);
  const me = await call(c.mine, { user: { id: 1 }, params: { doctorId: "7" } });
  assert.equal(me.body.can_review, false); assert.equal(me.body.reason, "no_appointment");
});

test("ATURAN: janji yang masih menunggu/disetujui belum cukup (belum berobat)", async () => {
  reset();
  appts.push({ id: 1, patient_id: 1, doctor_id: 7, status: "pending", patient_name: "Budi Santoso" });
  appts.push({ id: 2, patient_id: 1, doctor_id: 7, status: "confirmed", patient_name: "Budi Santoso" });
  const r = await call(c.saveMine, { user: { id: 1 }, params: { doctorId: "7" }, body: good });
  assert.equal(r.code, 403); assert.equal(r.body.reason, "visit_pending");
});

test("ATURAN: janji ditolak / dibatalkan / tidak hadir tidak memberi hak", async () => {
  reset();
  for (const [i, st] of ["rejected", "cancelled", "no_show"].entries()) appts.push({ id: i + 1, patient_id: 1, doctor_id: 7, status: st, patient_name: "Budi Santoso" });
  const r = await call(c.saveMine, { user: { id: 1 }, params: { doctorId: "7" }, body: good });
  assert.equal(r.code, 403); assert.equal(r.body.reason, "no_appointment");
});

test("ATURAN: janji selesai dengan dokter LAIN tidak memberi hak untuk dokter ini", async () => {
  reset();
  appts.push({ id: 1, patient_id: 1, doctor_id: 8, status: "completed", patient_name: "Budi Santoso" });
  const r = await call(c.saveMine, { user: { id: 1 }, params: { doctorId: "7" }, body: good });
  assert.equal(r.code, 403);
});

test("ATURAN: janji selesai milik pasien LAIN tidak memberi hak", async () => {
  reset();
  appts.push({ id: 1, patient_id: 2, doctor_id: 7, status: "completed", patient_name: "Ani" });
  const r = await call(c.saveMine, { user: { id: 1 }, params: { doctorId: "7" }, body: good });
  assert.equal(r.code, 403);
});

test("pasien yang pernah berobat bisa menulis, lalu mengubah (bukan menambah), lalu menghapus", async () => {
  reset();
  appts.push({ id: 5, patient_id: 1, doctor_id: 7, status: "completed", patient_name: "Budi Santoso" });
  const u = { id: 1, role: "patient" };
  const a = await call(c.saveMine, { user: u, params: { doctorId: "7" }, body: good });
  assert.equal(a.code, 201); assert.equal(a.body.author, "Budi S."); assert.equal(reviews.length, 1);
  assert.equal(a.body.edited, false);
  assert.ok(!("patient_id" in a.body) && !("author_name" in a.body), "id pasien dan nama lengkap tidak boleh bocor");

  const b = await call(c.saveMine, { user: u, params: { doctorId: "7" }, body: { ...good, wait: 2, anonymous: true } });
  assert.equal(b.code, 200); assert.equal(reviews.length, 1, "satu pasien satu ulasan per dokter");
  assert.equal(b.body.author, "Pasien anonim"); assert.equal(b.body.ratings.wait, 2); assert.equal(b.body.edited, true);

  const del = await call(c.removeMine, { user: u, params: { doctorId: "7" } });
  assert.equal(del.code, 204); assert.equal(reviews.length, 0);
  assert.equal((await call(c.removeMine, { user: u, params: { doctorId: "7" } })).code, 404);
});

test("dengan REVIEW_ELIGIBLE_STATUSES=completed,confirmed janji yang disetujui juga memberi hak", async () => {
  reset();
  appts.push({ id: 1, patient_id: 1, doctor_id: 7, status: "confirmed", patient_name: "Budi Santoso" });
  process.env.REVIEW_ELIGIBLE_STATUSES = "completed,confirmed";
  try {
    const r = await call(c.saveMine, { user: { id: 1 }, params: { doctorId: "7" }, body: good });
    assert.equal(r.code, 201);
  } finally { delete process.env.REVIEW_ELIGIBLE_STATUSES; }
});

test("daftar publik: statistik benar, nama disamarkan, tidak ada data pribadi", async () => {
  reset();
  for (const [pid, name, w] of [[1, "Budi Santoso", 5], [2, "Ani Lestari", 3]]) {
    appts.push({ id: pid, patient_id: pid, doctor_id: 7, status: "completed", patient_name: name });
    await call(c.saveMine, { user: { id: pid }, params: { doctorId: "7" }, body: { ...good, wait: w } });
  }
  const r = await call(c.listForDoctor, { params: { doctorId: "7" }, query: {} });
  assert.equal(r.body.stats.count, 2); assert.equal(r.body.stats.wait, 4);
  assert.deepEqual(r.body.reviews.map((x) => x.author).sort(), ["Ani L.", "Budi S."]);
  assert.ok(!JSON.stringify(r.body).includes("Santoso"), "nama belakang tidak boleh muncul");
  assert.ok(!JSON.stringify(r.body).includes("patient_id"));
  assert.equal((await call(c.listForDoctor, { params: { doctorId: "abc" }, query: {} })).code, 400);
});

test("admin bisa menghapus ulasan; id tidak valid ditolak", async () => {
  reset();
  appts.push({ id: 1, patient_id: 1, doctor_id: 7, status: "completed", patient_name: "Budi" });
  await call(c.saveMine, { user: { id: 1 }, params: { doctorId: "7" }, body: good });
  assert.equal((await call(c.removeAsAdmin, { params: { id: "x" } })).code, 400);
  assert.equal((await call(c.removeAsAdmin, { params: { id: "999" } })).code, 404);
  assert.equal((await call(c.removeAsAdmin, { params: { id: "1" } })).code, 204);
  assert.equal(reviews.length, 0);
});
