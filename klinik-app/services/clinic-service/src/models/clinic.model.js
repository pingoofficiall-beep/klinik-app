const db = require("../config/db");

// admin = true menambahkan nomor WhatsApp dokter. Endpoint publik TIDAK boleh memakainya.
const doctorQuery = (admin = false) =>
  db("doctors as d")
    .join("specializations as s", "s.id", "d.specialization_id")
    .select(
      "d.id", "d.user_id", "d.name", "d.bio", "d.photo_url", "d.is_active", "d.specialization_id", "s.name as specialization",
      ...(admin ? ["d.phone"] : []),
      // hari praktik, contoh hasil: "1,2,3,4,5" (1 = Senin ... 6 = Sabtu, 0 = Minggu)
      db.raw("(select group_concat(distinct sc.day_of_week order by sc.day_of_week) from doctor_schedules sc where sc.doctor_id = d.id) as practice_days")
    );

module.exports = {
  // --- spesialisasi ---
  listSpecializations: () => db("specializations").orderBy("name"),
  async createSpecialization(name) {
    const [id] = await db("specializations").insert({ name });
    return db("specializations").where({ id }).first();
  },

  // --- dokter ---
  listDoctors({ specialization, q, includeInactive, admin = false }) {
    const query = doctorQuery(admin).orderBy("d.name");
    if (!includeInactive) query.where("d.is_active", true);
    if (specialization) query.where("d.specialization_id", specialization);
    if (q) {
      // pencarian nama (tidak membedakan huruf besar/kecil); tanda % dan _ dari pengguna di-escape
      const safe = String(q).replace(/[\\%_]/g, "\\$&");
      query.where("d.name", "like", `%${safe}%`);
    }
    return query;
  },
  getDoctor: (id, admin = false) => doctorQuery(admin).where("d.id", id).first(),
  getDoctorByUser: (userId) => doctorQuery().where("d.user_id", userId).first(),
  async createDoctor(data) {
    const [id] = await db("doctors").insert(data);
    return module.exports.getDoctor(id, true); // hanya dipanggil dari rute admin
  },
  async updateDoctor(id, data) {
    await db("doctors").where({ id }).update(data);
    return module.exports.getDoctor(id, true); // hanya dipanggil dari rute admin
  },

  // --- jadwal ---
  listSchedules: (doctorId) => db("doctor_schedules").where({ doctor_id: doctorId }).orderBy(["day_of_week", "start_time"]),
  async createSchedule(data) {
    const [id] = await db("doctor_schedules").insert(data);
    return db("doctor_schedules").where({ id }).first();
  },
  deleteSchedule: (id) => db("doctor_schedules").where({ id }).del(),
  schedulesOnDay: (doctorId, dow) => db("doctor_schedules").where({ doctor_id: doctorId, day_of_week: dow }),

  // --- cuti ---
  isOnLeave: async (doctorId, date) => !!(await db("doctor_leaves").where({ doctor_id: doctorId, date }).first()),
  createLeave: (data) => db("doctor_leaves").insert(data),
  listLeaves: (doctorId) => db("doctor_leaves").where({ doctor_id: doctorId }).orderBy("date"),
};
