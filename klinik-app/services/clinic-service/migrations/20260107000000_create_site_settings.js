exports.up = (knex) => knex.schema.createTable("site_settings", (t) => {
  t.integer("id").primary();
  t.text("data").notNullable();
});
exports.down = (knex) => knex.schema.dropTableIfExists("site_settings");
