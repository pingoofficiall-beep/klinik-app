// Ulasan pasien untuk dokter (rating 3 aspek + komentar).
// Disimpan di appointment-service karena hak memberi ulasan ditentukan oleh data janji temu di sini.
// Satu pasien hanya punya SATU ulasan per dokter (boleh diubah); dijaga oleh UNIQUE di database.
exports.up = async (knex) => {
  await knex.schema.createTable("reviews", (t) => {
    t.increments("id");
    t.integer("doctor_id").unsigned().notNullable();    // id dokter di clinic-service (tanpa foreign key lintas database)
    t.integer("patient_id").unsigned().notNullable();   // id akun pasien di auth-service
    t.integer("appointment_id").unsigned().notNullable(); // janji temu yang menjadi dasar hak memberi ulasan (yang terbaru)
    t.string("author_name", 100).notNullable();         // nama lengkap; ke publik selalu disamarkan ("Budi S.") atau "Pasien anonim"
    t.tinyint("rating_wait").unsigned().notNullable();    // waktu tunggu, 1-5
    t.tinyint("rating_manner").unsigned().notNullable();  // sikap dokter, 1-5
    t.tinyint("rating_explain").unsigned().notNullable(); // kejelasan penjelasan, 1-5
    t.decimal("rating_avg", 3, 2).notNullable();          // rata-rata ketiganya, dihitung server
    t.enu("visit_type", ["first", "followup", "consultation", "procedure", "other"]).notNullable();
    t.text("comment").nullable();
    t.boolean("is_anonymous").notNullable().defaultTo(false);
    t.timestamps(true, true);
    t.unique(["doctor_id", "patient_id"]);
    t.index(["doctor_id", "created_at"]);
  });
  // Pagar kedua di database: rating di luar 1-5 ditolak walau API terlewati. (MySQL 8+/MariaDB 10.2+; versi lama mengabaikannya.)
  await knex.raw(
    "ALTER TABLE reviews ADD CONSTRAINT chk_reviews_rating CHECK (rating_wait BETWEEN 1 AND 5 AND rating_manner BETWEEN 1 AND 5 AND rating_explain BETWEEN 1 AND 5)"
  );
};

exports.down = (knex) => knex.schema.dropTable("reviews");
