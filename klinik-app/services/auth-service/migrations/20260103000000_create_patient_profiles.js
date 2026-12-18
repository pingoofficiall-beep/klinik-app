// Data diri dan rekam medis dasar pasien. Dipisah dari tabel users (yang berisi kredensial login).
exports.up = (knex) =>
  knex.schema.createTable("patient_profiles", (t) => {
    t.integer("user_id").unsigned().primary().references("id").inTable("users").onDelete("CASCADE");
    t.date("date_of_birth");
    t.enu("gender", ["L", "P"]);
    t.string("blood_type", 20);
    t.string("address", 255);
    t.text("allergies");
    t.text("medical_history");
    t.text("medications");
    t.text("notes");
    t.timestamps(true, true);
  });

exports.down = (knex) => knex.schema.dropTable("patient_profiles");
