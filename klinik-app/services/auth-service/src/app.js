const express = require("express");
const cors = require("cors");
const errorHandler = require("./middlewares/errorHandler");

const app = express();
app.use(cors());
app.use(express.json());

app.get("/health", (req, res) => res.json({ service: "auth", status: "ok" }));
app.use("/api/auth", require("./routes/auth.routes"));
app.use("/internal", require("./routes/internal.routes")); // hanya antar service
app.use(errorHandler);

module.exports = app;
