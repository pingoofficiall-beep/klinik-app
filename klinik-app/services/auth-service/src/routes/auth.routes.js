const router = require("express").Router();
const asyncHandler = require("../utils/asyncHandler");
const { authenticate, authorize } = require("../middlewares/auth");
const c = require("../controllers/auth.controller");

router.post("/register", asyncHandler(c.register));
router.post("/login", asyncHandler(c.login));
router.get("/me", authenticate, asyncHandler(c.me));
router.get("/profile", authenticate, asyncHandler(c.getProfile));
router.put("/profile", authenticate, asyncHandler(c.updateProfile));
router.get("/patients", authenticate, authorize("admin"), asyncHandler(c.listPatients));
router.post("/users", authenticate, authorize("admin"), asyncHandler(c.createUser));

module.exports = router;
