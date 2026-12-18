const db = require("./config/db");

// Data contoh agar aplikasi langsung bisa dicoba. Hanya jalan jika tabel masih kosong.
async function seedClinic() {
  const [{ total }] = await db("doctors").count({ total: "*" });
  if (Number(total) > 0) return;

  const names = ["Umum", "Anak", "Gigi", "Penyakit Dalam"];
  for (const name of names) await db("specializations").insert({ name }).onConflict("name").ignore();
  const spec = Object.fromEntries((await db("specializations")).map((s) => [s.name, s.id]));

  const doctors = [
    { name: "dr. Andi Pratama", specialization_id: spec["Umum"], bio: "Dokter umum, pengalaman 8 tahun.", photo_url: "/dokter/dokter-andi.webp", from: "09:00", to: "12:00" },
    { name: "dr. Sari Wulandari, Sp.A", specialization_id: spec["Anak"], bio: "Spesialis anak dan tumbuh kembang.", photo_url: "/dokter/dokter-sari.webp", from: "13:00", to: "16:00" },
    { name: "drg. Nadia Rahma", specialization_id: spec["Gigi"], bio: "Dokter gigi, perawatan umum dan estetik.", photo_url: "/dokter/dokter-nadia.webp", from: "09:00", to: "15:00" },
  ];
  for (const { from, to, ...doc } of doctors) {
    const [id] = await db("doctors").insert(doc);
    for (let day = 1; day <= 5; day++) {
      await db("doctor_schedules").insert({ doctor_id: id, day_of_week: day, start_time: from, end_time: to, slot_minutes: 30 });
    }
  }
  console.log("[clinic] data contoh (spesialisasi, dokter, jadwal) dibuat");
}
module.exports = { seedClinic };
