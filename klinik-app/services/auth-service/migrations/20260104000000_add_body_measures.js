// Berat badan (kg) dan tinggi badan (cm) pasien.
exports.up = (knex) =>
  knex.schema.alterTable("patient_profiles", (t) => {
    t.decimal("weight_kg", 5, 1).nullable();
    t.decimal("height_cm", 5, 1).nullable();
  });

exports.down = (knex) =>
  knex.schema.alterTable("patient_profiles", (t) => {
    t.dropColumn("weight_kg");
    t.dropColumn("height_cm");
  });
