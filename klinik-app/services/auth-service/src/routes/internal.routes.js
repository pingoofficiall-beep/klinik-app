const router = require("express").Router();
const asyncHandler = require("../utils/asyncHandler");
const internalKey = require("../middlewares/internalKey");
const User = require("../models/user.model");
const Profile = require("../models/profile.model");

// GET /internal/patients/:id/contact  -> nomor HP dan persetujuan notifikasi TERKINI milik pasien.
// Dipakai appointment-service tepat sebelum mengirim WhatsApp, agar pilihan berhenti langsung berlaku.
// Alamat /internal tidak diteruskan oleh gateway, jadi tidak bisa diakses dari internet.
router.get("/patients/:id/contact", internalKey, asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user || user.role !== "patient") return res.status(404).json({ message: "Pasien tidak ditemukan" });
  const profile = await Profile.get(user.id);
  res.json({ phone: user.phone || null, notify_phone: Boolean(profile?.notify_phone) });
}));

module.exports = router;
