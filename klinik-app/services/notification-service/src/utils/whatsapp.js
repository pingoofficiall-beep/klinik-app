const { toInternational, toNational } = require("./phone");
const { waText, templateParams } = require("./messages");

const provider = () => (process.env.WA_PROVIDER || "log").toLowerCase();

async function post(url, { headers, body }) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 10000);
  try {
    return await fetch(url, { method: "POST", headers, body, signal: ctrl.signal });
  } finally {
    clearTimeout(timer);
  }
}

// --- Fonnte (gateway tidak resmi; paling mudah dipasang) ---
async function viaFonnte({ phone, type, params }) {
  const text = waText(type, params);
  if (!text) throw new Error(`Jenis pemberitahuan '${type}' tidak punya teks WhatsApp`);
  if (!process.env.FONNTE_TOKEN) throw new Error("FONNTE_TOKEN belum diisi");
  const res = await post(process.env.FONNTE_URL || "https://api.fonnte.com/send", {
    headers: { Authorization: process.env.FONNTE_TOKEN, "Content-Type": "application/json" },
    body: JSON.stringify({ target: toNational(phone), message: text, countryCode: "62" }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || data.status === false) throw new Error(data.reason || `Fonnte membalas ${res.status}`);
}

// --- WhatsApp Business Platform resmi (Meta Cloud API): wajib memakai template yang sudah disetujui ---
const oneLine = (v) => String(v ?? "").replace(/\s+/g, " ").trim().slice(0, 500) || "-"; // parameter template tidak boleh berisi baris baru
const SAMPLE = { patient_name: "Pasien Tes", doctor_name: "dr. Contoh", date_label: "Senin, 1 Januari 2027", time: "09:00", queue_no: 1, note: "tes" };
async function viaMeta({ phone, type, params }) {
  // Pesan tes memakai template "requested" dengan data contoh (Meta tidak mengizinkan teks bebas di luar jendela 24 jam)
  if (type === "test") { type = "requested"; params = SAMPLE; }
  const template = process.env[`WA_TEMPLATE_${type.toUpperCase()}`];
  const vars = templateParams(type, params);
  if (!template || !vars) throw new Error(`Template untuk '${type}' belum diatur (WA_TEMPLATE_${type.toUpperCase()})`);
  if (!process.env.META_WA_TOKEN || !process.env.META_WA_PHONE_ID) throw new Error("META_WA_TOKEN atau META_WA_PHONE_ID belum diisi");
  const base = process.env.META_WA_BASE || "https://graph.facebook.com";
  const version = process.env.META_WA_API_VERSION || "v21.0";
  const res = await post(`${base}/${version}/${process.env.META_WA_PHONE_ID}/messages`, {
    headers: { Authorization: `Bearer ${process.env.META_WA_TOKEN}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      messaging_product: "whatsapp",
      to: toInternational(phone),
      type: "template",
      template: {
        name: template,
        language: { code: process.env.WA_TEMPLATE_LANG || "id" },
        components: [{ type: "body", parameters: vars.map((text) => ({ type: "text", text: oneLine(text) })) }],
      },
    }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error?.message || `Meta membalas ${res.status}`);
}

// --- Simulasi: hanya dicetak di log ---
async function viaLog({ phone, type, params }) {
  console.log(`\n[WA SIMULASI] ke ${phone} (${type})\n  ${waText(type, params) || "(tidak ada teks)"}\n`);
}

const PROVIDERS = { log: viaLog, fonnte: viaFonnte, meta: viaMeta };

// Mengirim pesan; mencoba sekali lagi jika gagal. Hasil: { status: "sent" | "logged", provider }
async function sendWhatsApp({ phone, type, params }) {
  const name = provider();
  const fn = PROVIDERS[name];
  if (!fn) throw new Error(`WA_PROVIDER '${name}' tidak dikenal (pilih: log, fonnte, meta)`);
  if (!toNational(phone)) throw new Error("Nomor HP tidak valid");

  let lastError;
  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      await fn({ phone, type, params: params || {} });
      return { status: name === "log" ? "logged" : "sent", provider: name };
    } catch (e) {
      lastError = e;
      if (/belum diisi|belum diatur|tidak dikenal|tidak valid/.test(e.message)) break; // salah konfigurasi: percuma diulang
      if (attempt < 2) await new Promise((r) => setTimeout(r, 1500));
    }
  }
  const err = new Error(lastError.message);
  err.provider = name;
  throw err;
}

// Daftar pengaturan .env yang masih kurang untuk penyedia terpilih (tanpa mengirim apa pun).
function configIssues() {
  const name = provider();
  if (!PROVIDERS[name]) return [`WA_PROVIDER "${name}" tidak dikenal (pilih: log, fonnte, meta)`];
  const missing = [];
  if (name === "fonnte" && !process.env.FONNTE_TOKEN) missing.push("FONNTE_TOKEN");
  if (name === "meta") {
    for (const k of ["META_WA_TOKEN", "META_WA_PHONE_ID"]) if (!process.env[k]) missing.push(k);
    for (const t of ["REQUESTED", "CONFIRMED", "REJECTED", "CANCELLED"]) if (!process.env[`WA_TEMPLATE_${t}`]) missing.push(`WA_TEMPLATE_${t}`);
  }
  return missing;
}

// Menanyakan ke Fonnte apakah perangkat (nomor WhatsApp klinik) masih terhubung, serta sisa kuota.
async function fonnteDevice() {
  const res = await post(process.env.FONNTE_DEVICE_URL || "https://api.fonnte.com/device", {
    headers: { Authorization: process.env.FONNTE_TOKEN },
    body: null,
  });
  const data = await res.json().catch(() => ({}));
  if (data.status === false) return { ok: false, reason: data.reason || `Fonnte membalas ${res.status}` };
  return { ok: true, connected: data.device_status === "connect", device: data.device, name: data.name, quota: data.quota, expired: data.expired, package: data.package };
}

module.exports = { sendWhatsApp, provider, configIssues, fonnteDevice };
