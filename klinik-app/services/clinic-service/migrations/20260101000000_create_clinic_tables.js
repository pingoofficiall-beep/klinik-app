exports.up = async (knex) => {
  await knex.schema.createTable("specializations", (t) => {
    t.increments("id");
    t.string("name", 100).notNullable().unique();
  });

  await knex.schema.createTable("doctors", (t) => {
    t.increments("id");
    t.integer("user_id").unsigned().nullable().unique(); // id akun di auth-service (tanpa foreign key lintas database)
    t.string("name", 100).notNullable();
    t.integer("specialization_id").unsigned().notNullable().references("id").inTable("specializations");
    t.text("bio");
    t.boolean("is_active").notNullable().defaultTo(true);
    t.timestamps(true, true);
  });

  await knex.schema.createTable("doctor_schedules", (t) => {
    t.increments("id");
    t.integer("doctor_id").unsigned().notNullable().references("id").inTable("doctors").onDelete("CASCADE");
    t.tinyint("day_of_week").notNullable(); // 0 = Minggu ... 6 = Sabtu
    t.time("start_time").notNullable();
    t.time("end_time").notNullable();
    t.integer("slot_minutes").notNullable().defaultTo(30);
  });

  await knex.schema.createTable("doctor_leaves", (t) => {
    t.increments("id");
    t.integer("doctor_id").unsigned().notNullable().references("id").inTable("doctors").onDelete("CASCADE");
    t.date("date").notNullable();
    t.string("reason", 200);
    t.unique(["doctor_id", "date"]);
  });
};

exports.down = async (knex) => {
  await knex.schema.dropTable("doctor_leaves");
  await knex.schema.dropTable("doctor_schedules");
  await knex.schema.dropTable("doctors");
  await knex.schema.dropTable("specializations");
};
