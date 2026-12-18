const path = require("path");
const express = require("express");
const cors = require("cors");
const errorHandler = require("./middlewares/errorHandler");
const routes = require("./routes/clinic.routes");

const app = express();
app.use(cors());
app.use(express.json());

// Foto unggahan dilayani sebagai berkas statis. Header di bawah mencegah browser "menebak" tipe isinya.
app.use("/uploads", express.static(path.join(__dirname, "../uploads"), {
  index: false,
  dotfiles: "deny",
  maxAge: "30d",
  immutable: true, // nama berkas acak dan selalu baru saat foto diganti, jadi aman di-cache lama
  setHeaders: (res) => {
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Content-Security-Policy", "default-src 'none'");
  },
}));

app.get("/health", (req, res) => res.json({ service: "clinic", status: "ok" }));
app.use("/api/specializations", routes.specializations);
app.use("/api/doctors", routes.doctors);
app.use("/api/settings", require("./routes/settings.routes"));
app.use(errorHandler);

module.exports = app;
