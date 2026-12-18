const db = require("../config/db");

const FIELDS = ["date_of_birth", "gender", "blood_type", "weight_kg", "height_cm", "notify_phone", "address", "allergies", "medical_history", "medications", "notes"];

module.exports = {
  FIELDS,
  getMany: (userIds) => (userIds.length ? db("patient_profiles").whereIn("user_id", userIds) : []),
  get: (userId) => db("patient_profiles").where({ user_id: userId }).first(),
  async upsert(userId, data) {
    await db("patient_profiles")
      .insert({ user_id: userId, ...data })
      .onConflict("user_id")
      .merge({ ...data, updated_at: db.fn.now() });
    return db("patient_profiles").where({ user_id: userId }).first();
  },
};
