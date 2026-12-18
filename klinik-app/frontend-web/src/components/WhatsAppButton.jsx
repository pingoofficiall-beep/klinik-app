import { waLink } from "../services/api";
import Icon from "./icons";

// Tombol yang membuka percakapan WhatsApp dengan nomor tersebut (di tab baru).
// label = teks tombol (bawaan: nomornya sendiri); text = pesan pembuka yang sudah terisi.
export default function WhatsAppButton({ phone, text, label, title }) {
  const href = waLink(phone, text);
  if (!href) return <span className="muted" title="Nomor belum diisi">-</span>;
  return (
    <a className="btn btn-small btn-wa" href={href} target="_blank" rel="noopener noreferrer" title={title || `Chat WhatsApp ${phone}`}>
      <Icon name="phone" size={14} />
      <span>{label || phone}</span>
    </a>
  );
}
