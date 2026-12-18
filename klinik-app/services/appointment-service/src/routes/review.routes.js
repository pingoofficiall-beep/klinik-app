const router = require("express").Router();
const asyncHandler = require("../utils/asyncHandler");
const { authenticate, authorize } = require("../middlewares/auth");
const c = require("../controllers/review.controller");

// Publik: siapa pun (termasuk pengunjung yang belum login) boleh MELIHAT ulasan.
router.get("/summary", asyncHandler(c.summary));
router.get("/doctor/:doctorId", asyncHandler(c.listForDoctor));

// Pasien: menulis/mengubah/menghapus ulasan sendiri. Hak menulis diperiksa di controller
// (harus pernah berobat ke dokter itu), bukan hanya login.
router.get("/doctor/:doctorId/me", authenticate, authorize("patient"), asyncHandler(c.mine));
router.put("/doctor/:doctorId/me", authenticate, authorize("patient"), asyncHandler(c.saveMine));
router.delete("/doctor/:doctorId/me", authenticate, authorize("patient"), asyncHandler(c.removeMine));

// Admin: menghapus ulasan yang tidak pantas.
router.delete("/:id", authenticate, authorize("admin"), asyncHandler(c.removeAsAdmin));

module.exports = router;
