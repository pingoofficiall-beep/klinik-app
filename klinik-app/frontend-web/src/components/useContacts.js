import { useEffect, useState } from "react";
import { api } from "../services/api";

// Nomor WhatsApp terkini milik pasien dan dokter (khusus admin), dicari lewat id.
// Jika salah satu gagal dimuat, tombol terkait cukup tidak muncul; halaman tetap jalan.
export default function useContacts() {
  const [patients, setPatients] = useState({});
  const [doctors, setDoctors] = useState({});
  useEffect(() => {
    api("/auth/patients").then((rows) => setPatients(Object.fromEntries(rows.map((p) => [p.id, p.phone])))).catch(() => {});
    api("/doctors/admin/all").then((rows) => setDoctors(Object.fromEntries(rows.map((d) => [d.id, d.phone])))).catch(() => {});
  }, []);
  return {
    patientPhone: (a) => patients[a.patient_id] || a.patient_snapshot?.phone || null,
    doctorPhone: (a) => doctors[a.doctor_id] || null,
  };
}
