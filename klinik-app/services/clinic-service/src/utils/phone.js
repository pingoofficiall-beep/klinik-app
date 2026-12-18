// Mengubah "+62 812-3456-7890", "62812..." atau "0812..." menjadi "081234567890".
// Mengembalikan null jika bukan nomor seluler Indonesia yang masuk akal.
function normalizePhone(input) {
  if (input == null) return null;
  let d = String(input).replace(/[\s\-().]/g, "");
  if (d.startsWith("+")) d = d.slice(1);
  if (!/^\d+$/.test(d)) return null;
  if (d.startsWith("62")) d = "0" + d.slice(2);
  else if (d.startsWith("8")) d = "0" + d;
  return /^08[1-9]\d{7,11}$/.test(d) ? d : null;
}

const PHONE_HELP = "Nomor WhatsApp tidak valid. Gunakan nomor seluler Indonesia, contoh: 081234567890";

module.exports = { normalizePhone, PHONE_HELP };
