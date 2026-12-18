const path = require("path");
// Membaca file .env di folder paling luar (klinik-app/.env) saat dijalankan tanpa Docker.
require("dotenv").config({ path: path.join(__dirname, "../../../../.env") });
process.env.JWT_SECRET = process.env.JWT_SECRET || "dev-secret-ubah-ini";
process.env.INTERNAL_KEY = process.env.INTERNAL_KEY || "dev-internal-key";
