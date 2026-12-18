exports.up = (knex) =>
  knex.schema.createTable("users", (t) => {
    t.increments("id");
    t.string("name", 100).notNullable();
    t.string("email", 150).notNullable().unique();
    t.string("phone", 30);
    t.string("password_hash", 255).notNullable();
    t.enu("role", ["patient", "doctor", "admin"]).notNullable().defaultTo("patient");
    t.timestamps(true, true);
  });

exports.down = (knex) => knex.schema.dropTable("users");
