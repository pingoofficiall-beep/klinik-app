// Persetujuan (opt-in) menerima pemberitahuan lewat nomor HP. Bawaan false: pasien lama belum pernah setuju.
exports.up = (knex) =>
  knex.schema.alterTable("patient_profiles", (t) => {
    t.boolean("notify_phone").notNullable().defaultTo(false);
  });

exports.down = (knex) =>
  knex.schema.alterTable("patient_profiles", (t) => {
    t.dropColumn("notify_phone");
  });
