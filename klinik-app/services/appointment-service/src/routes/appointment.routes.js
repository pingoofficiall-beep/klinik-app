const router = require("express").Router();
const asyncHandler = require("../utils/asyncHandler");
const { authenticate, authorize } = require("../middlewares/auth");
const c = require("../controllers/appointment.controller");

// Rute yang spesifik harus ditulis sebelum rute dengan parameter "/:id"
router.get("/slots", asyncHandler(c.slots));
router.get("/me", authenticate, authorize("patient"), asyncHandler(c.mine));
router.get("/doctor/today", authenticate, authorize("doctor"), asyncHandler(c.doctorToday));
router.get("/doctor/week", authenticate, authorize("doctor"), asyncHandler(c.doctorWeek));
router.get("/stats/patients", authenticate, authorize("admin"), asyncHandler(c.patientCounts));
router.get("/stats/summary", authenticate, authorize("admin"), asyncHandler(c.stats));

router.post("/", authenticate, authorize("patient"), asyncHandler(c.create));
router.get("/", authenticate, authorize("admin"), asyncHandler(c.listAll));
router.patch("/:id/cancel", authenticate, authorize("patient", "admin"), asyncHandler(c.cancel));
router.patch("/:id/approve", authenticate, authorize("admin"), asyncHandler(c.approve));
router.patch("/:id/reject", authenticate, authorize("admin"), asyncHandler(c.reject));
router.patch("/:id/status", authenticate, authorize("admin", "doctor"), asyncHandler(c.updateStatus));

module.exports = router;
