// Kirim notifikasi tanpa menunggu hasilnya; kegagalan email tidak boleh membatalkan janji temu.
async function notify(payload) {
  try {
    const res = await fetch(`${process.env.NOTIFICATION_URL || "http://localhost:4004"}/notify`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Internal-Key": process.env.INTERNAL_KEY },
      body: JSON.stringify(payload),
    });
    if (!res.ok) console.error("[appointment] notifikasi gagal, status", res.status);
  } catch (e) {
    console.error("[appointment] notifikasi gagal:", e.message);
  }
}
module.exports = { notify };
