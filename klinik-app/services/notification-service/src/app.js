const express = require("express");
const cors = require("cors");
const asyncHandler = require("./utils/asyncHandler");
const internalKey = require("./middlewares/internalKey");
const { authenticate, authorize } = require("./middlewares/auth");
const errorHandler = require("./middlewares/errorHandler");
const { notify, list, status, sendTest } = require("./controllers/notify.controller");

const app = express();
app.use(cors());
app.use(express.json());

app.get("/health", (req, res) => res.json({ service: "notification", status: "ok" }));
app.post("/notify", internalKey, asyncHandler(notify)); // hanya antar service
app.get("/api/notifications/status", authenticate, authorize("admin"), asyncHandler(status));
app.post("/api/notifications/test", authenticate, authorize("admin"), asyncHandler(sendTest));
app.get("/api/notifications", authenticate, authorize("admin"), asyncHandler(list)); // admin melihat riwayat
app.use(errorHandler);

module.exports = app;
