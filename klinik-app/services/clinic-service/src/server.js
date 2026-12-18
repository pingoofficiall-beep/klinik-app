require("./config/env");
const path = require("path");
const app = require("./app");
const db = require("./config/db");
const { prepareDatabase } = require("./config/bootstrap");
const { seedClinic } = require("./seed");

const PORT = process.env.PORT || 4002;

(async () => {
  try {
    await prepareDatabase(db, path.join(__dirname, "../migrations"), "clinic");
    await seedClinic();
    app.listen(PORT, () => console.log(`[clinic] berjalan di port ${PORT}`));
  } catch (err) {
    console.error("[clinic] gagal start:", err);
    process.exit(1);
  }
})();
