require("./config/env");
const path = require("path");
const app = require("./app");
const db = require("./config/db");
const { prepareDatabase } = require("./config/bootstrap");

const PORT = process.env.PORT || 4004;

(async () => {
  try {
    await prepareDatabase(db, path.join(__dirname, "../migrations"), "notification");
    app.listen(PORT, () => console.log(`[notification] berjalan di port ${PORT}`));
  } catch (err) {
    console.error("[notification] gagal start:", err);
    process.exit(1);
  }
})();
