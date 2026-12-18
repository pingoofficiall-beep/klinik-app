const jwt = require("jsonwebtoken");

// "Satpam": memeriksa token JWT di header Authorization: Bearer <token>
function authenticate(req, res, next) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;
  if (!token) return res.status(401).json({ message: "Anda belum login" });
  try {
    req.user = jwt.verify(token, process.env.JWT_SECRET);
    next();
  } catch {
    res.status(401).json({ message: "Sesi habis atau token tidak valid, silakan login lagi" });
  }
}

// Membatasi akses berdasarkan peran: authorize("admin"), authorize("admin", "doctor")
const authorize = (...roles) => (req, res, next) =>
  roles.includes(req.user?.role) ? next() : res.status(403).json({ message: "Anda tidak punya akses ke fitur ini" });

module.exports = { authenticate, authorize };
