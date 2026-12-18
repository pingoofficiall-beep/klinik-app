const db = require("../config/db");

const byDoctorPatient = (doctorId, patientId) => db("reviews").where({ doctor_id: doctorId, patient_id: patientId }).first();

module.exports = {
  byDoctorPatient,

  // Janji temu terbaru milik pasien dengan dokter ini yang statusnya memberi hak ulasan (lihat utils/reviews.js).
  qualifyingAppointment: (patientId, doctorId, statuses) =>
    db("appointments")
      .where({ patient_id: patientId, doctor_id: doctorId })
      .whereIn("status", statuses)
      .orderBy([{ column: "appointment_date", order: "desc" }, { column: "start_time", order: "desc" }])
      .first(),

  // Apakah pasien punya janji yang masih berjalan (menunggu/disetujui) dengan dokter ini? Untuk pesan yang tepat di layar.
  hasOpenAppointment: async (patientId, doctorId) =>
    !!(await db("appointments").where({ patient_id: patientId, doctor_id: doctorId }).whereIn("status", ["pending", "confirmed"]).first()),

  // updated_at diisi manual: kolom ini tidak diperbarui otomatis oleh MySQL (dipakai untuk label "diubah" di layar).
  // Membuat ulasan, atau mengubah ulasan yang sudah ada (satu pasien satu ulasan per dokter).
  async upsert({ doctorId, patientId, appointmentId, authorName, fields }) {
    const existing = await byDoctorPatient(doctorId, patientId);
    if (existing) {
      await db("reviews").where({ id: existing.id }).update({ ...fields, appointment_id: appointmentId, author_name: authorName, updated_at: db.fn.now() });
      return { review: await db("reviews").where({ id: existing.id }).first(), created: false };
    }
    try {
      const [id] = await db("reviews").insert({
        ...fields, doctor_id: doctorId, patient_id: patientId, appointment_id: appointmentId, author_name: authorName,
      });
      return { review: await db("reviews").where({ id }).first(), created: true };
    } catch (e) {
      if (e.code !== "ER_DUP_ENTRY") throw e;
      // dua permintaan bersamaan: yang kedua menjadi pembaruan
      const again = await byDoctorPatient(doctorId, patientId);
      await db("reviews").where({ id: again.id }).update({ ...fields, appointment_id: appointmentId, author_name: authorName, updated_at: db.fn.now() });
      return { review: await db("reviews").where({ id: again.id }).first(), created: false };
    }
  },

  removeMine: (doctorId, patientId) => db("reviews").where({ doctor_id: doctorId, patient_id: patientId }).del(),
  removeById: (id) => db("reviews").where({ id }).del(),

  async list(doctorId, { limit, offset }) {
    const [{ n }] = await db("reviews").where({ doctor_id: doctorId }).count({ n: "*" });
    const rows = await db("reviews").where({ doctor_id: doctorId }).orderBy([{ column: "created_at", order: "desc" }, { column: "id", order: "desc" }]).limit(limit).offset(offset);
    return { total: Number(n), rows };
  },

  // Angka untuk halaman profil: rata-rata, sebaran bintang (dibulatkan dari rata-rata tiap ulasan), jenis kunjungan.
  async aggregate(doctorId) {
    const agg = await db("reviews").where({ doctor_id: doctorId })
      .count({ n: "*" }).avg({ wait: "rating_wait", manner: "rating_manner", explain: "rating_explain", overall: "rating_avg" }).first();
    const stars = await db("reviews").where({ doctor_id: doctorId }).select(db.raw("ROUND(rating_avg) as star")).count({ n: "*" }).groupByRaw("ROUND(rating_avg)");
    const types = await db("reviews").where({ doctor_id: doctorId }).select("visit_type").count({ n: "*" }).groupBy("visit_type");
    return { agg, stars, types };
  },

  // Ringkasan banyak dokter sekaligus (untuk kartu di daftar dokter).
  summary: (doctorIds) =>
    db("reviews").whereIn("doctor_id", doctorIds).select("doctor_id").count({ n: "*" }).avg({ avg: "rating_avg" }).groupBy("doctor_id"),
};
