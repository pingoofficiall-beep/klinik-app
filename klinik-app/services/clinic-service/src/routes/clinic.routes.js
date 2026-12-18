const { Router } = require("express");
const asyncHandler = require("../utils/asyncHandler");
const { authenticate, authorize } = require("../middlewares/auth");
const c = require("../controllers/clinic.controller");
const multer = require("multer");

// Foto ditahan di memori (maks. 5 MB, satu file) lalu diperiksa dan diproses ulang di utils/photo.js
const parser = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024, files: 1 } }).single("photo");
const receivePhoto = (req, res, next) =>
  parser(req, res, (err) => {
    if (!err) return next();
    if (err.code === "LIMIT_FILE_SIZE") return res.status(413).json({ message: "Ukuran foto maksimal 5 MB" });
    return res.status(400).json({ message: "Unggahan tidak valid. Kirim satu file gambar pada kolom 'photo'." });
  });

const specializations = Router();
specializations.get("/", asyncHandler(c.listSpecializations));
specializations.post("/", authenticate, authorize("admin"), asyncHandler(c.createSpecialization));

const doctors = Router();
doctors.get("/", asyncHandler(c.listDoctors));
doctors.get("/admin/all", authenticate, authorize("admin"), asyncHandler(c.listAllDoctorsAdmin));
doctors.get("/by-user/:userId", authenticate, asyncHandler(c.getDoctorByUser)); // harus di atas "/:id"
doctors.post("/", authenticate, authorize("admin"), asyncHandler(c.createDoctor));
doctors.get("/:id", asyncHandler(c.getDoctor));
doctors.put("/:id", authenticate, authorize("admin"), asyncHandler(c.updateDoctor));
doctors.post("/:id/photo", authenticate, authorize("admin"), receivePhoto, asyncHandler(c.uploadPhoto));
doctors.delete("/:id/photo", authenticate, authorize("admin"), asyncHandler(c.deletePhoto));
doctors.get("/:id/schedules", asyncHandler(c.listSchedules));
doctors.post("/:id/schedules", authenticate, authorize("admin"), asyncHandler(c.createSchedule));
doctors.delete("/:id/schedules/:scheduleId", authenticate, authorize("admin"), asyncHandler(c.deleteSchedule));
doctors.get("/:id/leaves", asyncHandler(c.listLeaves));
doctors.post("/:id/leaves", authenticate, authorize("admin"), asyncHandler(c.createLeave));
doctors.get("/:id/slot-times", asyncHandler(c.slotTimes));

module.exports = { specializations, doctors };
