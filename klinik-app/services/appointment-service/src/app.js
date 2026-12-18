const express = require("express");
const cors = require("cors");
const errorHandler = require("./middlewares/errorHandler");

const app = express();
app.use(cors());
app.use(express.json());

app.get("/health", (req, res) => res.json({ service: "appointment", status: "ok" }));
app.use("/api/appointments", require("./routes/appointment.routes"));
app.use("/api/reviews", require("./routes/review.routes")); // ulasan dokter (lihat README: Profil dokter dan ulasan)
app.use(errorHandler);

module.exports = app;
