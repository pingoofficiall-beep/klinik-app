// Alur baru: permintaan janji temu menunggu keputusan admin (disetujui / ditolak).
exports.up = async (knex) => {
  await knex.raw(
    "ALTER TABLE appointments MODIFY COLUMN status ENUM('pending','confirmed','completed','cancelled','no_show','rejected') NOT NULL DEFAULT 'pending'"
  );
  await knex.schema.alterTable("appointments", (t) => {
    t.text("patient_snapshot", "mediumtext").nullable(); // salinan data diri & rekam medis saat permintaan dibuat (JSON)
    t.text("admin_note").nullable();                      // catatan admin, wajib diisi saat menolak
    t.timestamp("decided_at").nullable();
    t.integer("decided_by").unsigned().nullable();        // id admin yang memutuskan
  });
};

exports.down = async (knex) => {
  await knex("appointments").where({ status: "rejected" }).update({ status: "cancelled" });
  await knex.schema.alterTable("appointments", (t) => {
    t.dropColumn("patient_snapshot");
    t.dropColumn("admin_note");
    t.dropColumn("decided_at");
    t.dropColumn("decided_by");
  });
  await knex.raw(
    "ALTER TABLE appointments MODIFY COLUMN status ENUM('pending','confirmed','completed','cancelled','no_show') NOT NULL DEFAULT 'pending'"
  );
};
