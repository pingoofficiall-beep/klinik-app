// Nomor WhatsApp dokter, dipakai admin untuk menghubungi dokter sebelum menyetujui permintaan janji temu.
// Tidak ditampilkan ke publik (hanya dikirim ke admin).
exports.up = (knex) =>
  knex.schema.alterTable("doctors", (t) => {
    t.string("phone", 30).nullable();
  });

exports.down = (knex) =>
  knex.schema.alterTable("doctors", (t) => {
    t.dropColumn("phone");
  });
