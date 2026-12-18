import { useSettings } from "../context/SettingsContext";
import { waLink } from "../services/api";
import Reveal from "./Reveal";
import Icon from "./icons";

// Layanan klinik (sesuai banner Klinik Pratama Orin). Ubah di sini bila ada layanan baru.
export const CLINIC_SERVICES = [
  { icon: "pulse", name: "Praktek Dokter Umum" },
  { icon: "tooth", name: "Praktek Dokter Gigi" },
  { icon: "heart", name: "Praktek Kebidanan" },
  { icon: "pill", name: "Instalasi Farmasi" },
  { icon: "flask", name: "Laboratorium" },
  { icon: "monitor", name: "USG" },
  { icon: "scissors", name: "Khitan Modern" },
  { icon: "leaf", name: "Yoga Ibu Hamil" },
  { icon: "sparkles", name: "Treatment Kecantikan", items: ["Perawatan Wajah", "MOM Spa / Body Spa", "Perawatan Rambut"] },
];

export default function ClinicServices() {
  const { phone } = useSettings();
  return (
    <section className="section section-tint" id="layanan" aria-labelledby="fasil-title">
      <div className="section-inner">
        <Reveal as="h2" id="fasil-title" className="section-title">Layanan <span className="accent">Klinik</span> Kami</Reveal>
        <ul className="fasil-grid">
          {CLINIC_SERVICES.map((s, i) => (
            <Reveal as="li" key={s.name} delay={(i % 3) * 90}>
              <div className="service-card fasil-card">
                <span className="service-icon" aria-hidden="true"><Icon name={s.icon} size={24} /></span>
                <span className="service-name">{s.name}</span>
                {s.items && (
                  <ul className="fasil-sub">
                    {s.items.map((it) => <li key={it}>{it}</li>)}
                  </ul>
                )}
              </div>
            </Reveal>
          ))}
        </ul>
        <Reveal className="center more fasil-cta" delay={120}>
          <p className="muted">Tanya layanan atau jadwal lewat WhatsApp: <strong>{phone}</strong></p>
          <a className="btn btn-quiet" href={waLink(phone) || `tel:${phone}`} target="_blank" rel="noopener noreferrer">
            <Icon name="message" size={16} /> Hubungi via WhatsApp
          </a>
        </Reveal>
      </div>
    </section>
  );
}
