// Menambah kolom foto dokter (isinya alamat gambar, misalnya "/dokter/dokter-andi.webp").
exports.up = async (knex) => {
  await knex.schema.alterTable("doctors", (t) => {
    t.string("photo_url", 255).nullable();
  });

  // Data contoh dari versi awal diberi foto. Dokter yang Anda buat sendiri tidak disentuh.
  await knex("doctors").where({ name: "dr. Andi Pratama" }).whereNull("photo_url").update({ photo_url: "/dokter/dokter-andi.webp" });
  await knex("doctors").where({ name: "dr. Sari Wulandari, Sp.A" }).whereNull("photo_url").update({ photo_url: "/dokter/dokter-sari.webp" });
  // Foto ketiga adalah perempuan, jadi dokter contoh ketiga diganti namanya agar cocok.
  await knex("doctors").where({ name: "drg. Bima Santoso" }).whereNull("photo_url")
    .update({ name: "drg. Nadia Rahma", photo_url: "/dokter/dokter-nadia.webp" });
};

exports.down = (knex) =>
  knex.schema.alterTable("doctors", (t) => {
    t.dropColumn("photo_url");
  });
