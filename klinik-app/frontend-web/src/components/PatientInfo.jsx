import { GENDER_LABEL } from "../services/api";

// Ringkasan data diri & rekam medis dasar pasien (dibaca dari salinan yang disimpan di permintaan janji temu).
export default function PatientInfo({ info }) {
  if (!info) return <p className="muted">Data pasien tidak tersedia (janji temu ini dibuat sebelum fitur rekam medis ada).</p>;
  const rows = [
    ["Umur", info.age != null ? `${info.age} tahun` : null],
    ["Jenis kelamin", GENDER_LABEL[info.gender]],
    ["Golongan darah", info.blood_type],
    ["Berat badan", info.weight_kg != null ? `${info.weight_kg} kg` : null],
    ["Tinggi badan", info.height_cm != null ? `${info.height_cm} cm` : null],
    ["IMT", info.bmi != null && info.age >= 18 ? String(info.bmi) : null],
    ["No. HP", info.phone],
    ["Alergi", info.allergies],
    ["Riwayat penyakit", info.medical_history],
    ["Obat rutin", info.medications],
    ["Catatan lain", info.notes],
  ];
  return (
    <dl className="patient-info">
      {rows.map(([label, value]) => (
        <div key={label} className={label === "Alergi" && value ? "alert-field" : ""}>
          <dt>{label}</dt>
          <dd>{value || "-"}</dd>
        </div>
      ))}
    </dl>
  );
}
