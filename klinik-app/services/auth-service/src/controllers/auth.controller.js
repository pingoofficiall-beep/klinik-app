const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const User = require("../models/user.model");
const Profile = require("../models/profile.model");
const { parseProfile, shapeProfile } = require("../utils/profile");
const { normalizePhone, PHONE_HELP } = require("../utils/phone");

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const signToken = (u) =>
  jwt.sign({ id: u.id, name: u.name, email: u.email, role: u.role }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES || "12h",
  });

const publicUser = (u) => ({ id: u.id, name: u.name, email: u.email, phone: u.phone, role: u.role });

function validate({ name, email, password }) {
  if (!name || name.trim().length < 2) return "Nama minimal 2 karakter";
  if (!email || !EMAIL_RE.test(email)) return "Format email tidak valid";
  if (!password || password.length < 8) return "Password minimal 8 karakter";
  return null;
}

// POST /api/auth/register  (selalu menjadi pasien)
exports.register = async (req, res) => {
  const error = validate(req.body);
  if (error) return res.status(400).json({ message: error });
  const { name, email, phone, password } = req.body;
  if (!req.body.date_of_birth) return res.status(400).json({ message: "Tanggal lahir wajib diisi" });
  const normPhone = normalizePhone(phone);
  if (!normPhone) return res.status(400).json({ message: PHONE_HELP });
  const parsed = parseProfile(req.body);
  if (parsed.error) return res.status(400).json({ message: parsed.error });

  if (await User.findByEmail(email)) return res.status(409).json({ message: "Email sudah terdaftar" });

  const user = await User.create({
    name: name.trim(),
    email,
    phone: normPhone,
    password_hash: await bcrypt.hash(password, 10),
    role: "patient",
  });
  await Profile.upsert(user.id, parsed.data);
  res.status(201).json({ token: signToken(user), user: publicUser(user) });
};

// POST /api/auth/login
exports.login = async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) return res.status(400).json({ message: "Email dan password wajib diisi" });

  const user = await User.findByEmail(email);
  const ok = user && (await bcrypt.compare(password, user.password_hash));
  if (!ok) return res.status(401).json({ message: "Email atau password salah" });

  res.json({ token: signToken(user), user: publicUser(user) });
};

// GET /api/auth/me
exports.me = async (req, res) => {
  const user = await User.findById(req.user.id);
  if (!user) return res.status(404).json({ message: "Pengguna tidak ditemukan" });
  res.json({ user: publicUser(user) });
};

// POST /api/auth/users  (admin membuat akun dokter / admin lain)
exports.createUser = async (req, res) => {
  const error = validate(req.body);
  if (error) return res.status(400).json({ message: error });
  const { name, email, phone, password, role } = req.body;
  if (!["doctor", "admin", "patient"].includes(role)) return res.status(400).json({ message: "Peran tidak valid" });
  const normPhone = phone ? normalizePhone(phone) : null;
  if (phone && !normPhone) return res.status(400).json({ message: PHONE_HELP });
  if (await User.findByEmail(email)) return res.status(409).json({ message: "Email sudah terdaftar" });

  const user = await User.create({
    name: name.trim(),
    email,
    phone: normPhone,
    password_hash: await bcrypt.hash(password, 10),
    role,
  });
  res.status(201).json({ user: publicUser(user) });
};

// GET /api/auth/patients  (admin: daftar semua pasien beserta data diri dan rekam medis dasar)
exports.listPatients = async (req, res) => {
  const users = await User.listByRole("patient");
  const profiles = await Profile.getMany(users.map((u) => u.id));
  const byUser = new Map(profiles.map((p) => [p.user_id, p]));
  res.json(users.map((u) => ({ ...publicUser(u), created_at: u.created_at, profile: shapeProfile(byUser.get(u.id)) })));
};

// GET /api/auth/profile  (akun sendiri; pasien juga menerima data rekam medis dasar)
exports.getProfile = async (req, res) => {
  const user = await User.findById(req.user.id);
  if (!user) return res.status(404).json({ message: "Pengguna tidak ditemukan" });
  const profile = user.role === "patient" ? shapeProfile(await Profile.get(user.id)) : null;
  res.json({ user: publicUser(user), profile });
};

// PUT /api/auth/profile  (ubah nama, nomor HP, dan data rekam medis dasar)
exports.updateProfile = async (req, res) => {
  const user = await User.findById(req.user.id);
  if (!user) return res.status(404).json({ message: "Pengguna tidak ditemukan" });

  const patch = {};
  if ("name" in req.body) {
    if (!req.body.name || req.body.name.trim().length < 2) return res.status(400).json({ message: "Nama minimal 2 karakter" });
    patch.name = req.body.name.trim();
  }
  if ("phone" in req.body) {
    const n = normalizePhone(req.body.phone);
    if (user.role === "patient" && !n) return res.status(400).json({ message: PHONE_HELP });
    if (user.role !== "patient" && req.body.phone && !n) return res.status(400).json({ message: PHONE_HELP });
    patch.phone = n;
  }

  let profileData = null;
  if (user.role === "patient") {
    const parsed = parseProfile(req.body);
    if (parsed.error) return res.status(400).json({ message: parsed.error });
    profileData = parsed.data;
  }

  const updated = Object.keys(patch).length ? await User.update(user.id, patch) : user;
  const profile = profileData ? await Profile.upsert(user.id, profileData) : user.role === "patient" ? await Profile.get(user.id) : null;

  // Token baru agar nama di dalam token ikut diperbarui
  res.json({
    token: signToken(updated),
    user: publicUser(updated),
    profile: user.role === "patient" ? shapeProfile(profile) : null,
  });
};
