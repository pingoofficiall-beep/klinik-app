import { useEffect, useState } from "react";
import { api } from "../services/api";

// Rating ringkas banyak dokter sekaligus: { [doctorId]: { count, average } }.
// Jika gagal dimuat, kartu cukup tidak menampilkan angka (halaman tetap jalan).
export default function useRatings(doctors) {
  const [ratings, setRatings] = useState({});
  const key = (doctors || []).map((d) => d.id).join(",");
  useEffect(() => {
    if (!key) return;
    api(`/reviews/summary?doctor_ids=${key}`).then(setRatings).catch(() => {});
  }, [key]);
  return ratings;
}
