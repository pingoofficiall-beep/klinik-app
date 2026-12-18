exports.up = (knex) =>
  knex.schema.createTable("notifications", (t) => {
    t.increments("id");
    t.integer("appointment_id").unsigned();
    t.string("to_email", 150).notNullable();
    t.string("type", 50).notNullable(); // created, cancelled, confirmed, reminder
    t.string("subject", 200).notNullable();
    t.text("message").notNullable();
    t.enu("status", ["sent", "logged", "failed"]).notNullable();
    t.string("error", 300);
    t.timestamp("created_at").defaultTo(knex.fn.now());
  });

exports.down = (knex) => knex.schema.dropTable("notifications");
