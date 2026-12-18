const Appointment = require("../models/appointment.model");
const clinic = require("../clients/clinic.client");
const auth = require("../clients/auth.client");
const { notify } = require("../clients/notification.client");
const { isValidDate, isValidTime, toDateTime, todayString } = require("../utils/dates");

const CANCEL_MIN_HOURS = Number(process.env.CANCEL_MIN_HOURS || 24);
const ADMIN_NOTIFY_EMAIL = process.env.ADMIN_NOTIFY_EMAIL || "";

const fmtDate = (d) =>
  new Date(`${d}T00:00:00`).toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric" });

// Mengirim pemberitahuan ke email pasien, dan ke nomor HP/WhatsApp HANYA jika pasien menyetujui (opt-in).
// Persetujuan dan nomor dibaca TERKINI dari auth-service, sehingga pasien yang berhenti atau mengganti nomor
// langsung dihormati. Jika tidak bisa diverifikasi, WhatsApp tidak dikirim (email tetap).
async function notifyAppointment(a, type, subject, text, extra = {}) {
  let phone = null;
  try {
    const contact = await auth.getContact(a.patient_id);
    if (contact?.notify_phone && contact.phone) phone = contact.phone;
  } catch (e) {
    console.error("[appointment] gagal memeriksa persetujuan notifikasi:", e.message);
  }
  await notify({
    appointment_id: a.id,
    to: a.patient_email,
    phone,
    type,
    subject,
    message: text,
    params: {
      patient_name: a.patient_name,
      doctor_name: a.doctor_name,
      date_label: fmtDate(a.appointment_date),
      time: a.start_time.slice(0, 5),
      queue_no: a.queue_no,
      note: extra.note || "",
    },
  });
}
// Memberi tahu admin ada permintaan baru (hanya jika ADMIN_NOTIFY_EMAIL diisi).
function notifyAdmin(a, text) {
  if (ADMIN_NOTIFY_EMAIL) notify({ appointment_id: a.id, to: ADMIN_NOTIFY_EMAIL, type: "admin_new_request", subject: "Permintaan janji temu baru", message: text });
}
const detail = (a) => `${a.doctor_name}, ${fmtDate(a.appointment_date)} pukul ${a.start_time.slice(0, 5)} (antrean No. ${a.queue_no})`;

// GET /api/appointments/slots?doctor_id=1&date=2026-12-10
exports.slots = async (req, res) => {
  const { doctor_id, date } = req.query;
  if (!doctor_id || !isValidDate(date)) return res.status(400).json({ message: "doctor_id dan date (YYYY-MM-DD) wajib diisi" });

  const data = await clinic.getSlotTimes(doctor_id, date);
  if (!data) return res.status(404).json({ message: "Dokter tidak ditemukan" });

  const booked = new Set((await Appointment.bookedTimes(doctor_id, date)).map((t) => t.slice(0, 5)));
  const now = new Date();
  res.json({
    doctor: data.doctor,
    date,
    slots: data.slots.map((time) => ({ time, available: !booked.has(time) && toDateTime(date, time) > now })),
  });
};

// POST /api/appointments   (pasien) -> membuat PERMINTAAN yang menunggu keputusan admin
exports.create = async (req, res) => {
  const { doctor_id, date, time } = req.body;
  const complaint = (req.body.complaint || "").trim();
  if (!doctor_id || !isValidDate(date) || !isValidTime(time)) {
    return res.status(400).json({ message: "doctor_id, date (YYYY-MM-DD), dan time (HH:MM) wajib diisi" });
  }
  if (complaint.length < 5) return res.status(400).json({ message: "Keluhan wajib diisi (minimal 5 karakter) agar admin dan dokter bisa mempersiapkan" });
  if (complaint.length > 1000) return res.status(400).json({ message: "Keluhan terlalu panjang (maksimal 1000 karakter)" });
  if (toDateTime(date, time) <= new Date()) return res.status(400).json({ message: "Waktu janji sudah lewat" });

  // Data diri & rekam medis dasar diambil dari auth-service dan disalin ke permintaan ini
  let me;
  try {
    me = await auth.getProfile(req.headers.authorization);
  } catch {
    return res.status(503).json({ message: "Layanan akun sedang tidak tersedia, coba beberapa saat lagi" });
  }
  if (!me?.profile?.date_of_birth) {
    return res.status(400).json({ code: "PROFILE_INCOMPLETE", message: "Lengkapi tanggal lahir di halaman Profil sebelum membuat permintaan janji temu" });
  }
  if (!me.user.phone) {
    return res.status(400).json({ code: "PROFILE_INCOMPLETE", message: "Lengkapi nomor HP/WhatsApp di halaman Profil sebelum membuat permintaan janji temu" });
  }
  const p = me.profile;
  const snapshot = {
    age: p.age,
    gender: p.gender,
    blood_type: p.blood_type,
    weight_kg: p.weight_kg,
    height_cm: p.height_cm,
    bmi: p.bmi,
    phone: me.user.phone || null,
    allergies: p.allergies,
    medical_history: p.medical_history,
    medications: p.medications,
    notes: p.notes,
  };

  const data = await clinic.getSlotTimes(doctor_id, date);
  if (!data) return res.status(404).json({ message: "Dokter tidak ditemukan" });
  if (!data.slots.includes(time)) return res.status(400).json({ message: "Jam tersebut tidak ada dalam jadwal praktik dokter" });

  let appointment;
  try {
    appointment = await Appointment.create({
      patient_id: req.user.id,
      patient_name: me.user.name,
      patient_email: req.user.email,
      doctor_id: data.doctor.id,
      doctor_name: data.doctor.name,
      appointment_date: date,
      start_time: time,
      complaint,
      status: "pending",
      slot_key: `${data.doctor.id}|${date}|${time}`, // jam langsung ditahan selama menunggu keputusan
      patient_snapshot: JSON.stringify(snapshot),
    });
  } catch (e) {
    if (e.code === "ER_DUP_ENTRY") return res.status(409).json({ message: "Maaf, jam tersebut baru saja diambil orang lain. Pilih jam lain." });
    throw e;
  }

  notifyAppointment(appointment, "requested", "Permintaan janji temu diterima",
    `Halo ${appointment.patient_name}, permintaan janji temu Anda dengan ${detail(appointment)} sudah kami terima. Admin akan menghubungi dokter terlebih dahulu. Anda akan mendapat email setelah permintaan disetujui atau ditolak.`);
  notifyAdmin(appointment, `Ada permintaan baru dari ${appointment.patient_name} untuk ${detail(appointment)}. Keluhan: ${complaint}. Silakan tinjau di panel admin.`);

  const { patient_snapshot, ...forPatient } = appointment;
  res.status(201).json(forPatient);
};

// GET /api/appointments/me   (pasien)
exports.mine = async (req, res) => {
  const rows = await Appointment.listByPatient(req.user.id);
  res.json(rows.map(({ patient_snapshot, ...row }) => row)); // eslint-disable-line no-unused-vars
};

// PATCH /api/appointments/:id/cancel   (pemilik janji atau admin)
exports.cancel = async (req, res) => {
  const appt = await Appointment.byId(req.params.id);
  if (!appt) return res.status(404).json({ message: "Janji temu tidak ditemukan" });

  const isAdmin = req.user.role === "admin";
  if (!isAdmin && appt.patient_id !== req.user.id) return res.status(403).json({ message: "Ini bukan janji temu Anda" });
  if (!["pending", "confirmed"].includes(appt.status)) return res.status(400).json({ message: "Janji temu ini tidak bisa dibatalkan lagi" });

  if (!isAdmin && appt.status === "confirmed") {
    const hoursLeft = (toDateTime(appt.appointment_date, appt.start_time) - new Date()) / 36e5;
    if (hoursLeft < CANCEL_MIN_HOURS) {
      return res.status(400).json({ message: `Pembatalan hanya bisa dilakukan minimal ${CANCEL_MIN_HOURS} jam sebelum jadwal` });
    }
  }

  const updated = await Appointment.setStatus(appt.id, "cancelled", { releaseSlot: true });
  notifyAppointment(updated, "cancelled", "Janji temu dibatalkan", `Janji temu Anda dengan ${detail(updated)} telah dibatalkan.`);
  res.json(updated);
};

// GET /api/appointments   (admin)  ?date=&doctor_id=&status=
exports.listAll = async (req, res) => res.json(await Appointment.listAll(req.query));

// GET /api/appointments/doctor/today   (dokter)  ?date=
exports.doctorToday = async (req, res) => {
  const doctor = await clinic.getDoctorByUser(req.user.id, req.headers.authorization);
  if (!doctor) return res.status(404).json({ message: "Akun Anda belum ditautkan ke data dokter. Hubungi admin." });
  const date = isValidDate(req.query.date) ? req.query.date : todayString();
  res.json({ doctor, date, appointments: await Appointment.listByDoctorDate(doctor.id, date) });
};

// PATCH /api/appointments/:id/approve   (admin) -> dokter bersedia, permintaan disetujui
exports.approve = async (req, res) => {
  const appt = await Appointment.byId(req.params.id);
  if (!appt) return res.status(404).json({ message: "Janji temu tidak ditemukan" });
  if (appt.status !== "pending") return res.status(400).json({ message: "Hanya permintaan yang berstatus menunggu yang bisa disetujui" });

  const note = (req.body.note || "").trim() || null;
  const updated = await Appointment.decide(appt.id, "confirmed", { adminId: req.user.id, note });
  notifyAppointment(updated, "confirmed", "Janji temu disetujui",
    `Kabar baik, ${updated.patient_name}. Janji temu Anda dengan ${detail(updated)} telah disetujui.${note ? ` Catatan: ${note}` : ""}`, { note });
  res.json(updated);
};

// PATCH /api/appointments/:id/reject   (admin) -> dokter tidak bisa, permintaan ditolak (alasan wajib)
exports.reject = async (req, res) => {
  const appt = await Appointment.byId(req.params.id);
  if (!appt) return res.status(404).json({ message: "Janji temu tidak ditemukan" });
  if (appt.status !== "pending") return res.status(400).json({ message: "Hanya permintaan yang berstatus menunggu yang bisa ditolak" });

  const note = (req.body.note || "").trim();
  if (note.length < 3) return res.status(400).json({ message: "Alasan penolakan wajib diisi agar pasien tahu apa yang bisa dilakukan" });

  const updated = await Appointment.decide(appt.id, "rejected", { adminId: req.user.id, note });
  notifyAppointment(updated, "rejected", "Permintaan janji temu belum bisa dipenuhi",
    `Mohon maaf ${updated.patient_name}, permintaan janji temu Anda dengan ${detail(updated)} belum bisa dipenuhi. Alasan: ${note}. Silakan pilih jadwal atau dokter lain.`, { note });
  res.json(updated);
};

// PATCH /api/appointments/:id/status   (admin atau dokter yang bersangkutan) -> selesai / tidak hadir
exports.updateStatus = async (req, res) => {
  const { status } = req.body;
  if (!["completed", "no_show"].includes(status)) {
    return res.status(400).json({ message: "Status harus completed atau no_show (untuk menyetujui/menolak gunakan approve/reject)" });
  }
  const appt = await Appointment.byId(req.params.id);
  if (!appt) return res.status(404).json({ message: "Janji temu tidak ditemukan" });
  if (appt.status !== "confirmed") return res.status(400).json({ message: "Hanya janji temu yang sudah disetujui yang bisa ditandai selesai atau tidak hadir" });

  if (req.user.role === "doctor") {
    const doctor = await clinic.getDoctorByUser(req.user.id, req.headers.authorization);
    if (!doctor || doctor.id !== appt.doctor_id) return res.status(403).json({ message: "Ini bukan pasien Anda" });
  }
  res.json(await Appointment.setStatus(appt.id, status));
};

// GET /api/appointments/doctor/week?start=YYYY-MM-DD   (dokter) -> jumlah pasien per hari selama 7 hari
exports.doctorWeek = async (req, res) => {
  const doctor = await clinic.getDoctorByUser(req.user.id, req.headers.authorization);
  if (!doctor) return res.status(404).json({ message: "Akun Anda belum ditautkan ke data dokter. Hubungi admin." });
  const start = isValidDate(req.query.start) ? req.query.start : todayString();
  const base = new Date(`${start}T00:00:00`);
  const days = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date(base);
    d.setDate(d.getDate() + i);
    days.push(d.toLocaleDateString("sv-SE"));
  }
  const counts = await Appointment.countsByDate(doctor.id, days[0], days[6]);
  res.json(days.map((date) => ({ date, total: counts[date] || 0 })));
};

// GET /api/appointments/stats/summary   (admin)
exports.patientCounts = async (req, res) => res.json(await Appointment.patientCounts());
exports.stats = async (req, res) => res.json(await Appointment.stats(todayString()));
