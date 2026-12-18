const Review = require("../models/review.model");
const { eligibleStatuses, displayName, validateReview, shapeStats, round } = require("../utils/reviews");

const doctorIdOf = (req) => {
  const id = Number(req.params.doctorId);
  return Number.isInteger(id) && id > 0 ? id : null;
};

// ATURAN UTAMA: hanya pasien yang pernah berobat (janji temu berstatus "selesai", lihat utils/reviews.js)
// ke dokter ini yang boleh menulis ulasan. Selain itu hanya bisa melihat.
// Mengembalikan { allowed, reason, appointment }. reason: null | "no_appointment" | "visit_pending"
async function checkEligibility(patientId, doctorId) {
  const appointment = await Review.qualifyingAppointment(patientId, doctorId, eligibleStatuses());
  if (appointment) return { allowed: true, reason: null, appointment };
  const open = await Review.hasOpenAppointment(patientId, doctorId);
  return { allowed: false, reason: open ? "visit_pending" : "no_appointment", appointment: null };
}

const REASON_TEXT = {
  no_appointment: "Ulasan hanya bisa ditulis pasien yang pernah berobat ke dokter ini. Anda belum memiliki janji temu yang selesai dengan dokter ini.",
  visit_pending: "Janji temu Anda dengan dokter ini belum selesai. Anda bisa menulis ulasan setelah kunjungan selesai.",
};

// Bentuk ulasan untuk publik: tanpa id pasien, nama disamarkan.
const publicShape = (r) => ({
  id: r.id,
  author: displayName(r.author_name, !!r.is_anonymous),
  anonymous: !!r.is_anonymous,
  visit_type: r.visit_type,
  ratings: { wait: r.rating_wait, manner: r.rating_manner, explain: r.rating_explain, average: Number(r.rating_avg) },
  comment: r.comment,
  created_at: r.created_at,
  edited: String(r.updated_at) !== String(r.created_at),
});

// GET /api/reviews/summary?doctor_ids=1,2,3   (publik) -> { "1": { count, average }, ... }
exports.summary = async (req, res) => {
  const ids = String(req.query.doctor_ids || "").split(",").map(Number).filter((n) => Number.isInteger(n) && n > 0).slice(0, 100);
  if (!ids.length) return res.json({});
  const rows = await Review.summary(ids);
  res.json(Object.fromEntries(rows.map((r) => [r.doctor_id, { count: Number(r.n), average: round(r.avg) }])));
};

// GET /api/reviews/doctor/:doctorId?page=1&limit=10   (publik)
exports.listForDoctor = async (req, res) => {
  const doctorId = doctorIdOf(req);
  if (!doctorId) return res.status(400).json({ message: "ID dokter tidak valid" });
  const limit = Math.min(30, Math.max(1, Number(req.query.limit) || 10));
  const page = Math.max(1, Number(req.query.page) || 1);

  const [{ total, rows }, { agg, stars, types }] = await Promise.all([
    Review.list(doctorId, { limit, offset: (page - 1) * limit }),
    Review.aggregate(doctorId),
  ]);
  res.json({ stats: shapeStats(agg, stars, types), reviews: rows.map(publicShape), page, pages: Math.max(1, Math.ceil(total / limit)), total });
};

// GET /api/reviews/doctor/:doctorId/me   (pasien) -> boleh menulis atau tidak, dan ulasan milik sendiri (jika ada)
exports.mine = async (req, res) => {
  const doctorId = doctorIdOf(req);
  if (!doctorId) return res.status(400).json({ message: "ID dokter tidak valid" });
  const [elig, own] = await Promise.all([checkEligibility(req.user.id, doctorId), Review.byDoctorPatient(doctorId, req.user.id)]);
  res.json({
    can_review: elig.allowed,
    reason: elig.reason,
    message: elig.reason ? REASON_TEXT[elig.reason] : null,
    review: own ? publicShape(own) : null,
  });
};

// PUT /api/reviews/doctor/:doctorId/me   (pasien) -> membuat atau mengubah ulasan sendiri
exports.saveMine = async (req, res) => {
  const doctorId = doctorIdOf(req);
  if (!doctorId) return res.status(400).json({ message: "ID dokter tidak valid" });

  const { error, value } = validateReview(req.body);
  if (error) return res.status(400).json({ message: error });

  const elig = await checkEligibility(req.user.id, doctorId);
  if (!elig.allowed) return res.status(403).json({ code: "REVIEW_NOT_ALLOWED", reason: elig.reason, message: REASON_TEXT[elig.reason] });

  const { review, created } = await Review.upsert({
    doctorId,
    patientId: req.user.id,
    appointmentId: elig.appointment.id,
    authorName: elig.appointment.patient_name,
    fields: value,
  });
  res.status(created ? 201 : 200).json(publicShape(review));
};

// DELETE /api/reviews/doctor/:doctorId/me   (pasien) -> menghapus ulasan sendiri
exports.removeMine = async (req, res) => {
  const doctorId = doctorIdOf(req);
  if (!doctorId) return res.status(400).json({ message: "ID dokter tidak valid" });
  const n = await Review.removeMine(doctorId, req.user.id);
  if (!n) return res.status(404).json({ message: "Anda belum menulis ulasan untuk dokter ini" });
  res.status(204).end();
};

// DELETE /api/reviews/:id   (admin) -> moderasi, misalnya komentar yang tidak pantas
exports.removeAsAdmin = async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ message: "ID ulasan tidak valid" });
  const n = await Review.removeById(id);
  if (!n) return res.status(404).json({ message: "Ulasan tidak ditemukan" });
  res.status(204).end();
};

exports.checkEligibility = checkEligibility; // diekspor untuk pengujian
