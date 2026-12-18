exports.up = (knex) =>
  knex.schema.createTable("appointments", (t) => {
    t.increments("id");
    t.integer("patient_id").unsigned().notNullable();
    t.string("patient_name", 100).notNullable();
    t.string("patient_email", 150).notNullable();
    t.integer("doctor_id").unsigned().notNullable();
    t.string("doctor_name", 100).notNullable();
    t.date("appointment_date").notNullable();
    t.time("start_time").notNullable();
    t.integer("queue_no").unsigned().notNullable();
    t.text("complaint");
    t.enu("status", ["pending", "confirmed", "completed", "cancelled", "no_show"]).notNullable().defaultTo("pending");
    // Kunci anti double booking: berisi "dokter|tanggal|jam" selama janji aktif, NULL jika dibatalkan.
    // UNIQUE di database menjamin dua orang tidak bisa memegang slot yang sama,
    // sedangkan beberapa nilai NULL (janji batal) tetap diperbolehkan.
    t.string("slot_key", 60).nullable().unique();
    t.timestamps(true, true);
    t.index(["patient_id"]);
    t.index(["doctor_id", "appointment_date"]);
  });

exports.down = (knex) => knex.schema.dropTable("appointments");
