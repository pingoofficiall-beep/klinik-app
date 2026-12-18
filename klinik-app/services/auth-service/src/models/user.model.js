const db = require("../config/db");

module.exports = {
  findByEmail: (email) => db("users").where({ email: email.toLowerCase() }).first(),
  findById: (id) => db("users").where({ id }).first(),
  async create(data) {
    const [id] = await db("users").insert({ ...data, email: data.email.toLowerCase() });
    return db("users").where({ id }).first();
  },
  async update(id, patch) {
    await db("users").where({ id }).update(patch);
    return db("users").where({ id }).first();
  },
  listByRole: (role) => db("users").where({ role }).orderBy("created_at", "desc"),
  async countByRole(role) {
    const row = await db("users").where({ role }).count({ total: "*" }).first();
    return Number(row.total);
  },
};
