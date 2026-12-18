const Clinic = require("../models/clinic.model");
const { savePhoto, removePhotoFile } = require("../utils/photo");
const { normalizePhone, PHONE_HELP } = require("../utils/phone");
const { generateSlots, isValidDate, dayOfWeek, toMinutes } = require("../utils/slots");

// ---------- Spesialisasi ----------
exports.listSpecializations = async (req, res) => res.json(await Clinic.listSpecializations());

exports.createSpecialization = async (req, res) => {
  const name = (req.body.name || "").trim();
  if (!name) return res.status(400).json({ message: "Nama spesialisasi wajib diisi" });
  try {
    res.status(201).json(await Clinic.createSpecialization(name));
  } catch (e) {
    if (e.code === "ER_DUP_ENTRY") return res.status(409).json({ message: "Spesialisasi sudah ada" });
    throw e;
  }
};

// ---------- Dokter ----------
// Alamat foto harus berupa path di situs ("/dokter/foto.webp") atau alamat http(s).
const validPhoto = (v) => v == null || v === "" || (typeof v === "string" && v.length <= 255 && /^(\/|https?:\/\/)/.test(v));
exports.listDoctors = async (req, res) => {
  const { specialization, q } = req.query;
  res.json(await Clinic.listDoctors({ specialization, q }));
};

exports.getDoctor = async (req, res) => {
  const doctor = await Clinic.getDoctor(req.params.id);
  if (!doctor) return res.status(404).json({ message: "Dokter tidak ditemukan" });
  res.json(doctor);
};

exports.getDoctorByUser = async (req, res) => {
  const doctor = await Clinic.getDoctorByUser(req.params.userId);
  if (!doctor) return res.status(404).json({ message: "Akun ini belum ditautkan ke data dokter" });
  res.json(doctor);
};

exports.listAllDoctorsAdmin = async (req, res) => res.json(await Clinic.listDoctors({ includeInactive: true, admin: true }));

exports.createDoctor = async (req, res) => {
  const { name, specialization_id, bio, user_id, photo_url, phone } = req.body;
  if (!name || !specialization_id) return res.status(400).json({ message: "Nama dan spesialisasi wajib diisi" });
  if (!validPhoto(photo_url)) return res.status(400).json({ message: "Alamat foto harus diawali / atau http(s)://" });
  const normPhone = phone ? normalizePhone(phone) : null;
  if (phone && !normPhone) return res.status(400).json({ message: PHONE_HELP });
  try {
    const doctor = await Clinic.createDoctor({
      name: name.trim(),
      specialization_id,
      bio: bio || null,
      photo_url: photo_url || null,
      phone: normPhone,
      user_id: user_id || null,
    });
    res.status(201).json(doctor);
  } catch (e) {
    if (e.code === "ER_DUP_ENTRY") return res.status(409).json({ message: "Akun tersebut sudah ditautkan ke dokter lain" });
    if (e.code === "ER_NO_REFERENCED_ROW_2") return res.status(400).json({ message: "Spesialisasi tidak ditemukan" });
    throw e;
  }
};

exports.updateDoctor = async (req, res) => {
  const allowed = ["name", "specialization_id", "bio", "photo_url", "is_active", "user_id", "phone"];
  const data = Object.fromEntries(Object.entries(req.body).filter(([k]) => allowed.includes(k)));
  if (!Object.keys(data).length) return res.status(400).json({ message: "Tidak ada data yang diubah" });
  if (!validPhoto(data.photo_url)) return res.status(400).json({ message: "Alamat foto harus diawali / atau http(s)://" });
  if ("photo_url" in data) data.photo_url = data.photo_url || null;
  if ("phone" in data) {
    const n = data.phone ? normalizePhone(data.phone) : null;
    if (data.phone && !n) return res.status(400).json({ message: PHONE_HELP });
    data.phone = n;
  }
  const before = await Clinic.getDoctor(req.params.id);
  if (!before) return res.status(404).json({ message: "Dokter tidak ditemukan" });
  const updated = await Clinic.updateDoctor(req.params.id, data);
  if ("photo_url" in data && before.photo_url !== data.photo_url) await removePhotoFile(before.photo_url);
  res.json(updated);
};

// POST /api/doctors/:id/photo   (admin)  multipart, kolom "photo" -> unggah / ganti foto dokter
exports.uploadPhoto = async (req, res) => {
  const doctor = await Clinic.getDoctor(req.params.id);
  if (!doctor) return res.status(404).json({ message: "Dokter tidak ditemukan" });
  if (!req.file) return res.status(400).json({ message: "Pilih file foto terlebih dahulu" });

  let url;
  try {
    url = await savePhoto(req.file.buffer);
  } catch (e) {
    if (e.status) return res.status(e.status).json({ message: e.message });
    throw e;
  }
  const updated = await Clinic.updateDoctor(doctor.id, { photo_url: url });
  await removePhotoFile(doctor.photo_url); // buang foto lama (jika hasil unggahan)
  res.json(updated);
};

// DELETE /api/doctors/:id/photo   (admin) -> hapus foto dokter
exports.deletePhoto = async (req, res) => {
  const doctor = await Clinic.getDoctor(req.params.id);
  if (!doctor) return res.status(404).json({ message: "Dokter tidak ditemukan" });
  const updated = await Clinic.updateDoctor(doctor.id, { photo_url: null });
  await removePhotoFile(doctor.photo_url);
  res.json(updated);
};

// ---------- Jadwal ----------
exports.listSchedules = async (req, res) => res.json(await Clinic.listSchedules(req.params.id));

exports.createSchedule = async (req, res) => {
  const { day_of_week, start_time, end_time, slot_minutes = 30 } = req.body;
  const dow = Number(day_of_week);
  if (!Number.isInteger(dow) || dow < 0 || dow > 6) return res.status(400).json({ message: "Hari harus 0 (Minggu) sampai 6 (Sabtu)" });
  if (!/^\d{2}:\d{2}/.test(start_time || "") || !/^\d{2}:\d{2}/.test(end_time || "")) return res.status(400).json({ message: "Format jam harus HH:MM" });
  if (toMinutes(start_time) >= toMinutes(end_time)) return res.status(400).json({ message: "Jam selesai harus setelah jam mulai" });
  if (slot_minutes < 10 || slot_minutes > 120) return res.status(400).json({ message: "Durasi slot 10 sampai 120 menit" });
  if (!(await Clinic.getDoctor(req.params.id))) return res.status(404).json({ message: "Dokter tidak ditemukan" });

  const schedule = await Clinic.createSchedule({
    doctor_id: req.params.id,
    day_of_week: dow,
    start_time,
    end_time,
    slot_minutes,
  });
  res.status(201).json(schedule);
};

exports.deleteSchedule = async (req, res) => {
  await Clinic.deleteSchedule(req.params.scheduleId);
  res.status(204).end();
};

// ---------- Cuti ----------
exports.createLeave = async (req, res) => {
  const { date, reason } = req.body;
  if (!isValidDate(date)) return res.status(400).json({ message: "Tanggal harus berformat YYYY-MM-DD" });
  try {
    await Clinic.createLeave({ doctor_id: req.params.id, date, reason: reason || null });
    res.status(201).json({ message: "Cuti dicatat" });
  } catch (e) {
    if (e.code === "ER_DUP_ENTRY") return res.status(409).json({ message: "Tanggal cuti sudah tercatat" });
    throw e;
  }
};

exports.listLeaves = async (req, res) => res.json(await Clinic.listLeaves(req.params.id));

// ---------- Daftar jam praktik pada tanggal tertentu ----------
// Dipakai appointment-service. Belum memperhitungkan jam yang sudah dibooking.
exports.slotTimes = async (req, res) => {
  const { date } = req.query;
  if (!isValidDate(date)) return res.status(400).json({ message: "Parameter date harus berformat YYYY-MM-DD" });

  const doctor = await Clinic.getDoctor(req.params.id);
  if (!doctor || !doctor.is_active) return res.status(404).json({ message: "Dokter tidak ditemukan" });

  let slots = [];
  if (!(await Clinic.isOnLeave(doctor.id, date))) {
    const schedules = await Clinic.schedulesOnDay(doctor.id, dayOfWeek(date));
    const all = schedules.flatMap((s) => generateSlots(s.start_time, s.end_time, s.slot_minutes));
    slots = [...new Set(all)].sort();
  }
  res.json({
    doctor: { id: doctor.id, name: doctor.name, specialization: doctor.specialization },
    date,
    slots,
  });
};
