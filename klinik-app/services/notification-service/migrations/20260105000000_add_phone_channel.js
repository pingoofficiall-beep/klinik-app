// Pemberitahuan kini bisa lewat dua kanal: email dan WhatsApp (nomor HP).
exports.up = async (knex) => {
  await knex.raw("ALTER TABLE notifications MODIFY COLUMN to_email VARCHAR(150) NULL");
  await knex.schema.alterTable("notifications", (t) => {
    t.string("channel", 20).notNullable().defaultTo("email"); // email | whatsapp
    t.string("to_phone", 30).nullable();
    t.string("provider", 30).nullable();                       // log | fonnte | meta
  });
};

exports.down = async (knex) => {
  await knex.schema.alterTable("notifications", (t) => {
    t.dropColumn("channel");
    t.dropColumn("to_phone");
    t.dropColumn("provider");
  });
  await knex("notifications").whereNull("to_email").del();
  await knex.raw("ALTER TABLE notifications MODIFY COLUMN to_email VARCHAR(150) NOT NULL");
};
