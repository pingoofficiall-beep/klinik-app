const db = require("../config/db");
const { sendMail } = require("../utils/mailer");
const { sendWhatsApp, provider, configIssues, fonnteDevice } = require("../utils/whatsapp");
const { mask, normalizePhone } = require("../utils/phone");

async function record(row) {
  await db("notifications").insert(row);
}

// POST /notify  (hanya untuk service lain, dijaga X-Internal-Key)
// Body: { appointment_id, to (email), phone, type, subject, message, params }
exports.notify = async (req, res) => {
  const { appointment_id, to, phone, type, subject, message, params } = req.body;
  if (!type || (!to && !phone)) return res.status(400).json({ message: "Data notifikasi tidak lengkap" });

  const result = {};

  if (to) {
    if (!subject || !message) return res.status(400).json({ message: "Email butuh subject dan message" });
    let status = "failed", error = null;
    try { status = await sendMail({ to, subject, text: message }); } catch (e) { error = String(e.message).slice(0, 300); }
    await record({ appointment_id: appointment_id || null, channel: "email", to_email: to, type, subject, message, status, error });
    result.email = status;
  }

  if (phone) {
    let status = "failed", error = null, usedProvider = provider();
    try {
      const r = await sendWhatsApp({ phone, type, params });
      status = r.status; usedProvider = r.provider;
    } catch (e) {
      error = String(e.message).slice(0, 300);
      usedProvider = e.provider || usedProvider;
    }
    await record({ appointment_id: appointment_id || null, channel: "whatsapp", to_phone: phone, provider: usedProvider, type, subject: subject || type, message: message || "", status, error });
    result.whatsapp = status;
  }

  const anyOk = Object.values(result).some((s) => s !== "failed");
  res.status(anyOk ? 201 : 502).json(result);
};

// GET /api/notifications?appointment_id=1   (admin) -> riwayat pemberitahuan untuk satu janji temu
exports.list = async (req, res) => {
  const id = Number(req.query.appointment_id);
  if (!Number.isInteger(id) || id < 1) return res.status(400).json({ message: "appointment_id wajib diisi" });
  const rows = await db("notifications")
    .where({ appointment_id: id })
    .orderBy("id", "desc")
    .select("id", "type", "channel", "status", "error", "provider", "to_phone", "to_email", "created_at");
  res.json(rows.map((r) => ({ ...r, to_phone: mask(r.to_phone) })));
};

// GET /api/notifications/status   (admin) -> mode pengiriman, kelengkapan pengaturan, dan status perangkat
exports.status = async (req, res) => {
  const name = provider();
  const missing = configIssues();
  const out = { provider: name, simulation: name === "log", missing, clinic_name: process.env.CLINIC_NAME || "Klinik Sehat", device: null };
  if (name === "fonnte" && !missing.length) {
    try { out.device = await fonnteDevice(); } catch (e) { out.device = { ok: false, reason: `Tidak bisa menghubungi Fonnte: ${e.message}` }; }
  }
  out.ready = !out.simulation && !missing.length && (name !== "fonnte" || (out.device?.ok && out.device.connected));
  res.json(out);
};

// POST /api/notifications/test   (admin)  body: { phone } -> kirim satu pesan tes lewat penyedia yang aktif
exports.sendTest = async (req, res) => {
  const phone = normalizePhone(req.body.phone);
  if (!phone) return res.status(400).json({ message: "Nomor tidak valid. Gunakan nomor seluler Indonesia, contoh: 081234567890" });
  let status = "failed", error = null, used = provider();
  try {
    const r = await sendWhatsApp({ phone, type: "test", params: {} });
    status = r.status; used = r.provider;
  } catch (e) {
    error = String(e.message).slice(0, 300); used = e.provider || used;
  }
  await record({ appointment_id: null, channel: "whatsapp", to_phone: phone, provider: used, type: "test", subject: "Pesan tes", message: "Pesan tes dari panel admin", status, error });
  res.json({ ok: status !== "failed", status, provider: used, error });
};
