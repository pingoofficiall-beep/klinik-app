// Menunggu MySQL siap, lalu menjalankan migration (membuat/mengubah tabel).
async function prepareDatabase(db, migrationsDir, name) {
  for (let i = 1; i <= 30; i++) {
    try {
      await db.raw("select 1");
      break;
    } catch (err) {
      if (i === 30) throw err;
      console.log(`[${name}] menunggu database... (${i}/30)`);
      await new Promise((r) => setTimeout(r, 2000));
    }
  }
  await db.migrate.latest({ directory: migrationsDir });
  console.log(`[${name}] migration selesai`);
}
module.exports = { prepareDatabase };
