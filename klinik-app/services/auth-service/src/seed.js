const bcrypt = require("bcryptjs");
const User = require("./models/user.model");

// Membuat akun admin pertama jika belum ada admin sama sekali.
async function seedAdmin() {
  if ((await User.countByRole("admin")) > 0) return;
  const email = process.env.ADMIN_EMAIL || "admin@klinik.local";
  const password = process.env.ADMIN_PASSWORD || "Admin12345";
  await User.create({
    name: "Administrator",
    email,
    password_hash: await bcrypt.hash(password, 10),
    role: "admin",
  });
  console.log(`[auth] akun admin dibuat: ${email}`);
}
module.exports = { seedAdmin };
