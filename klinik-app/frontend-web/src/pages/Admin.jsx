import { useSettings } from "../context/SettingsContext";
import AdminSettings from "./admin/AdminSettings";
import { useEffect, useState } from "react";
import { api } from "../services/api";
import DashLayout from "../components/DashLayout";
import AdminSummary from "./admin/AdminSummary";
import AdminRequests from "./admin/AdminRequests";
import AdminAppointments from "./admin/AdminAppointments";
import AdminPatients from "./admin/AdminPatients";
import AdminDoctors from "./admin/AdminDoctors";
import AdminWhatsApp from "./admin/AdminWhatsApp";

export default function Admin() {
  const [tab, setTab] = useState("ringkasan");
  const [pending, setPending] = useState(0);
  const { name } = useSettings();

  const refreshPending = () =>
    api("/appointments/stats/summary").then((x) => setPending(x.by_status.pending || 0)).catch(() => {});
  useEffect(() => { refreshPending(); }, [tab]); // eslint-disable-line

  const items = [
    { key: "ringkasan", label: "Ringkasan", icon: "grid" },
    { key: "permintaan", label: "Permintaan", icon: "inbox", badge: pending },
    { key: "janji", label: "Semua janji temu", icon: "calendar" },
    { key: "pasien", label: "Data pasien", icon: "clipboard" },
    { key: "dokter", label: "Dokter dan jadwal", icon: "users" },
    { key: "whatsapp", label: "WhatsApp", icon: "message" },
    { key: "pengaturan", label: "Pengaturan", icon: "grid" },
  ];

  return (
    <DashLayout title="Panel admin" subtitle={name} items={items} active={tab} onSelect={setTab}>
      {tab === "ringkasan" && <AdminSummary onNavigate={setTab} />}
      {tab === "permintaan" && <AdminRequests onChanged={refreshPending} />}
      {tab === "janji" && <AdminAppointments onReview={() => setTab("permintaan")} />}
      {tab === "pasien" && <AdminPatients />}
      {tab === "dokter" && <AdminDoctors />}
      {tab === "whatsapp" && <AdminWhatsApp />}
      {tab === "pengaturan" && <AdminSettings />}
    </DashLayout>
  );
}
