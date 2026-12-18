const db = require("../config/db");

// patient_snapshot disimpan sebagai teks JSON; di sini diubah kembali menjadi objek.
const hydrate = (row) => {
  if (!row) return row;
  let snap = null;
  try { snap = row.patient_snapshot ? JSON.parse(row.patient_snapshot) : null; } catch { snap = null; }
  return { ...row, patient_snapshot: snap };
};
const byId = async (id) => hydrate(await db("appointments").where({ id }).first());

module.exports = {
  byId,
  hydrate,

  // Membuat janji di dalam transaksi. Jika slot sudah diambil, MySQL melempar ER_DUP_ENTRY (lihat controller).
  create: (data) =>
    db.transaction(async (trx) => {
      const row = await trx("appointments")
        .where({ doctor_id: data.doctor_id, appointment_date: data.appointment_date })
        .max({ last: "queue_no" })
        .first();
      const [id] = await trx("appointments").insert({ ...data, queue_no: (row?.last || 0) + 1 });
      return hydrate(await trx("appointments").where({ id }).first());
    }),

  bookedTimes: (doctorId, date) =>
    db("appointments").where({ doctor_id: doctorId, appointment_date: date }).whereNotNull("slot_key").pluck("start_time"),

  listByPatient: (patientId) =>
    db("appointments").where({ patient_id: patientId }).orderBy([{ column: "appointment_date", order: "desc" }, "start_time"]),

  // Dokter hanya melihat janji yang sudah disetujui admin (atau sudah selesai / tidak hadir).
  listByDoctorDate: async (doctorId, date) =>
    (await db("appointments")
      .where({ doctor_id: doctorId, appointment_date: date })
      .whereIn("status", ["confirmed", "completed", "no_show"])
      .orderBy("start_time")).map(hydrate),

  async listAll({ date, doctor_id, status }) {
    // Permintaan yang menunggu diurutkan dari yang paling lama (didahulukan); lainnya dari yang terbaru.
    const q = db("appointments").limit(200);
    if (status === "pending") q.orderBy("created_at", "asc");
    else q.orderBy([{ column: "appointment_date", order: "desc" }, "start_time"]);
    if (date) q.where({ appointment_date: date });
    if (doctor_id) q.where({ doctor_id });
    if (status) q.where({ status });
    return (await q).map(hydrate);
  },

  async setStatus(id, status, { releaseSlot = false } = {}) {
    const patch = { status };
    if (releaseSlot) patch.slot_key = null;
    await db("appointments").where({ id }).update(patch);
    return byId(id);
  },

  // Keputusan admin atas permintaan: disetujui (confirmed) atau ditolak (rejected, jam dilepas).
  async decide(id, status, { adminId, note }) {
    const patch = { status, admin_note: note || null, decided_by: adminId, decided_at: db.fn.now() };
    if (status === "rejected") patch.slot_key = null;
    await db("appointments").where({ id }).update(patch);
    return byId(id);
  },

  // Jumlah janji (yang sudah disetujui / selesai / tidak hadir) milik satu dokter per tanggal.
  async countsByDate(doctorId, from, to) {
    const rows = await db("appointments")
      .select("appointment_date as d")
      .count({ n: "*" })
      .where({ doctor_id: doctorId })
      .whereBetween("appointment_date", [from, to])
      .whereIn("status", ["confirmed", "completed", "no_show"])
      .groupBy("appointment_date");
    return Object.fromEntries(rows.map((r) => [r.d, Number(r.n)]));
  },

  // Rekap janji temu per pasien (untuk halaman Data pasien di panel admin).
  async patientCounts() {
    const rows = await db("appointments")
      .select("patient_id")
      .count({ total: "*" })
      .sum({ completed: db.raw("status = 'completed'") })
      .max({ last_date: "appointment_date" })
      .groupBy("patient_id");
    return rows.map((r) => ({ patient_id: r.patient_id, total: Number(r.total), completed: Number(r.completed || 0), last_date: r.last_date }));
  },

  async stats(today) {
    const byStatus = await db("appointments").select("status").count({ total: "*" }).groupBy("status");
    const [{ total: todayTotal }] = await db("appointments")
      .where({ appointment_date: today })
      .whereNotIn("status", ["cancelled", "rejected"])
      .count({ total: "*" });
    const [{ total: patients }] = await db("appointments").countDistinct({ total: "patient_id" });
    const counts = Object.fromEntries(byStatus.map((r) => [r.status, Number(r.total)]));
    const all = Object.values(counts).reduce((a, b) => a + b, 0);

    // Grafik 14 hari: 6 hari ke belakang sampai 7 hari ke depan (tidak menghitung yang dibatalkan/ditolak)
    const base = new Date(`${today}T00:00:00`);
    const days = [];
    for (let i = -6; i <= 7; i++) {
      const d = new Date(base);
      d.setDate(d.getDate() + i);
      days.push(d.toLocaleDateString("sv-SE"));
    }
    const perDay = await db("appointments")
      .select("appointment_date as d")
      .count({ n: "*" })
      .whereBetween("appointment_date", [days[0], days[days.length - 1]])
      .whereNotIn("status", ["cancelled", "rejected"])
      .groupBy("appointment_date");
    const byDay = Object.fromEntries(perDay.map((r) => [r.d, Number(r.n)]));

    const top = await db("appointments")
      .select("doctor_id", "doctor_name")
      .count({ n: "*" })
      .whereIn("status", ["pending", "confirmed", "completed"])
      .groupBy("doctor_id", "doctor_name")
      .orderBy("n", "desc")
      .limit(5);

    return {
      today: Number(todayTotal),
      total: all,
      patients: Number(patients),
      by_status: counts,
      daily: days.map((date) => ({ date, total: byDay[date] || 0 })),
      top_doctors: top.map((t) => ({ doctor_id: t.doctor_id, name: t.doctor_name, total: Number(t.n) })),
    };
  },
};
