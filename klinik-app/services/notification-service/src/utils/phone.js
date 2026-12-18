// Nomor disimpan dalam format nasional ("081234567890"). Penyedia berbeda minta format berbeda.
const toNational = (p) => (/^08[1-9]\d{7,11}$/.test(String(p || "")) ? String(p) : null);
const toInternational = (p) => (toNational(p) ? "62" + String(p).slice(1) : null); // "6281234567890", tanpa "+"
const mask = (p) => (p && p.length > 7 ? `${p.slice(0, 4)}****${p.slice(-3)}` : p);

// Mengubah "+62 812-3456-7890" / "62812..." / "0812..." menjadi "081234567890" (null jika tidak valid).
function normalizePhone(input) {
  if (input == null) return null;
  let d = String(input).replace(/[\s\-().]/g, "");
  if (d.startsWith("+")) d = d.slice(1);
  if (!/^\d+$/.test(d)) return null;
  if (d.startsWith("62")) d = "0" + d.slice(2);
  else if (d.startsWith("8")) d = "0" + d;
  return toNational(d);
}

module.exports = { toNational, toInternational, normalizePhone, mask };
