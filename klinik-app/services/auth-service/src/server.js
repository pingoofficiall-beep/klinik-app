require("./config/env");
const path = require("path");
const app = require("./app");
const db = require("./config/db");
const { prepareDatabase } = require("./config/bootstrap");
const { seedAdmin } = require("./seed");

const PORT = process.env.PORT || 4001;

(async () => {
  try {
    await prepareDatabase(db, path.join(__dirname, "../migrations"), "auth");
    await seedAdmin();
    app.listen(PORT, () => console.log(`[auth] berjalan di port ${PORT}`));
  } catch (err) {
    console.error("[auth] gagal start:", err);
    process.exit(1);
  }
})();
