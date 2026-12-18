require("./config/env");
const path = require("path");
const app = require("./app");
const db = require("./config/db");
const { prepareDatabase } = require("./config/bootstrap");

const PORT = process.env.PORT || 4003;

(async () => {
  try {
    await prepareDatabase(db, path.join(__dirname, "../migrations"), "appointment");
    app.listen(PORT, () => console.log(`[appointment] berjalan di port ${PORT}`));
  } catch (err) {
    console.error("[appointment] gagal start:", err);
    process.exit(1);
  }
})();
