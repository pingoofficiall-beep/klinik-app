const { Router } = require("express");
const db = require("../config/db");
const asyncHandler = require("../utils/asyncHandler");
const { authenticate, authorize } = require("../middlewares/auth");

// Kolom yang boleh diubah admin, beserta panjang maksimalnya
const FIELDS = { name: 60, heroTitle: 100, heroText: 300, aboutText: 1000, tagline: 150, address: 250, mapsUrl: 500, phone: 20, instagram: 150, facebook: 150, tiktok: 150, youtube: 150 };

const read = async () => {
  const row = await db("site_settings").where({ id: 1 }).first();
  return row ? JSON.parse(row.data) : {};
};

const router = Router();
router.get("/", asyncHandler(async (req, res) => res.json(await read())));
router.put("/", authenticate, authorize("admin"), asyncHandler(async (req, res) => {
  const data = {};
  for (const [key, max] of Object.entries(FIELDS)) {
    const value = String(req.body?.[key] ?? "").trim();
    if (value.length > max) return res.status(400).json({ message: `Isian ${key} maksimal ${max} karakter` });
    data[key] = value;
  }
  if (data.mapsUrl && !/^https?:\/\//i.test(data.mapsUrl)) return res.status(400).json({ message: "Tautan peta harus diawali https://" });
  const row = { id: 1, data: JSON.stringify(data) };
  if (await db("site_settings").where({ id: 1 }).first()) await db("site_settings").where({ id: 1 }).update(row);
  else await db("site_settings").insert(row);
  res.json(data);
}));

module.exports = router;
