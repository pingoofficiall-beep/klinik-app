import Icon from "./icons";

// Kerangka dashboard: menu samping (menjadi baris geser di ponsel) + area isi.
export default function DashLayout({ title, subtitle, items, active, onSelect, children }) {
  return (
    <div className="dash">
      <aside className="dash-side">
        <div className="dash-brand">
          <strong>{title}</strong>
          <span>{subtitle}</span>
        </div>
        <nav aria-label={title}>
          {items.map((it) => (
            <button key={it.key} className={`dash-link ${active === it.key ? "dash-link-on" : ""}`} aria-current={active === it.key ? "page" : undefined} onClick={() => onSelect(it.key)}>
              <Icon name={it.icon} size={19} />
              <span>{it.label}</span>
              {it.badge > 0 && <span className="dash-badge" aria-label={`${it.badge} menunggu`}>{it.badge}</span>}
            </button>
          ))}
        </nav>
      </aside>
      <div className="dash-main">{children}</div>
    </div>
  );
}
