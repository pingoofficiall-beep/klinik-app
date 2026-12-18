const base = () => process.env.CLINIC_URL || "http://localhost:4002";

// Mengambil daftar jam praktik dokter pada tanggal tertentu dari clinic-service.
async function getSlotTimes(doctorId, date) {
  const res = await fetch(`${base()}/api/doctors/${doctorId}/slot-times?date=${date}`);
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`clinic-service membalas ${res.status}`);
  return res.json();
}

async function getDoctorByUser(userId, authHeader) {
  const res = await fetch(`${base()}/api/doctors/by-user/${userId}`, { headers: { Authorization: authHeader } });
  return res.ok ? res.json() : null;
}

module.exports = { getSlotTimes, getDoctorByUser };
