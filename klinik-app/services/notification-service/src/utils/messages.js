const clinic = () => process.env.CLINIC_NAME || "Klinik Sehat";

// Teks WhatsApp sengaja singkat dan TIDAK memuat keluhan atau data medis.
// params: { patient_name, doctor_name, date_label, time, queue_no, note }
function waText(type, p) {
  const when = `${p.date_label} pukul ${p.time}`;
  const head = `${clinic()}: Halo ${p.patient_name}, `;
  switch (type) {
    case "requested":
      return `${head}permintaan janji temu Anda dengan ${p.doctor_name} pada ${when} sudah kami terima. Admin akan menghubungi dokter terlebih dahulu. Kami kabari lagi setelah ada keputusan.`;
    case "confirmed":
      return `${head}janji temu Anda dengan ${p.doctor_name} pada ${when} DISETUJUI. Nomor antrean ${p.queue_no}. Mohon datang 10-15 menit lebih awal.${p.note ? ` Catatan: ${p.note}` : ""}`;
    case "rejected":
      return `${head}mohon maaf, permintaan janji temu Anda dengan ${p.doctor_name} pada ${when} belum bisa dipenuhi.${p.note ? ` Alasan: ${p.note}.` : ""} Silakan buat permintaan di jadwal lain.`;
    case "cancelled":
      return `${head}janji temu Anda dengan ${p.doctor_name} pada ${when} telah dibatalkan.`;
    case "test":
      return `${clinic()}: ini pesan tes. Jika Anda menerima pesan ini, pemberitahuan WhatsApp sudah aktif.`;
    default:
      return null;
  }
}

// Urutan variabel {{1}}, {{2}}, ... untuk template WhatsApp resmi (Meta). Buat template dengan urutan yang sama.
function templateParams(type, p) {
  const base = [p.patient_name, p.doctor_name, p.date_label, p.time];
  if (type === "confirmed") return [...base, String(p.queue_no ?? "-")];
  if (type === "rejected") return [...base, p.note || "-"];
  if (["requested", "cancelled"].includes(type)) return base;
  return null;
}

module.exports = { waText, templateParams };
