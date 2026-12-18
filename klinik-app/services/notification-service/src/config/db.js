require("./env");
const knex = require("knex");

module.exports = knex({
  client: "mysql2",
  connection: {
    host: process.env.DB_HOST || "localhost",
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || "root",
    password: process.env.DB_PASSWORD ?? process.env.MYSQL_ROOT_PASSWORD ?? "",
    database: process.env.DB_NAME || "notification_db",
    allowPublicKeyRetrieval: true,
    dateStrings: true, // tanggal dikembalikan sebagai teks "2026-12-08", bukan objek Date
  },
  pool: { min: 0, max: 10 },
});
