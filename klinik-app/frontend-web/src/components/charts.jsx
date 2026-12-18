// Grafik sederhana dengan CSS dan SVG (tanpa library).

// data: [{ key, label, sub, value, title }]
export function BarChart({ data, highlight }) {
  const max = Math.max(1, ...data.map((d) => d.value));
  return (
    <div className="bars" role="img" aria-label={`Grafik batang: ${data.map((d) => `${d.title} ${d.value}`).join(", ")}`}>
      {data.map((d, i) => (
        <div key={d.key} className="bar-col" title={`${d.title}: ${d.value} janji`}>
          <span className="bar-val">{d.value > 0 ? d.value : ""}</span>
          <div className="bar-track">
            <div
              className={`bar ${d.key === highlight ? "bar-hl" : ""} ${d.value === 0 ? "bar-zero" : ""}`}
              style={{ height: d.value === 0 ? "3px" : `${Math.max(6, (d.value / max) * 100)}%`, animationDelay: `${i * 35}ms` }}
            />
          </div>
          <span className="bar-label">{d.label}</span>
          <span className="bar-sub">{d.sub}</span>
        </div>
      ))}
    </div>
  );
}

// segments: [{ label, value, color }]
export function Donut({ segments, centerLabel }) {
  const total = segments.reduce((a, s) => a + s.value, 0);
  const r = 38;
  const c = 2 * Math.PI * r;
  let offset = 0;
  return (
    <div className="donut-wrap">
      <svg viewBox="0 0 100 100" className="donut" role="img" aria-label={`Komposisi status: ${segments.map((s) => `${s.label} ${s.value}`).join(", ")}`}>
        <circle cx="50" cy="50" r={r} fill="none" strokeWidth="13" style={{ stroke: "#e4ece6" }} />
        {total > 0 && segments.map((s) => {
          const len = (s.value / total) * c;
          const el = s.value > 0 && (
            <circle key={s.label} cx="50" cy="50" r={r} fill="none" strokeWidth="13"
              style={{ stroke: s.color }} strokeDasharray={`${len} ${c - len}`} strokeDashoffset={-offset} transform="rotate(-90 50 50)" />
          );
          offset += len;
          return el;
        })}
        <text x="50" y="49" textAnchor="middle" className="donut-total">{total}</text>
        <text x="50" y="62" textAnchor="middle" className="donut-sub">{centerLabel}</text>
      </svg>
      <ul className="legend">
        {segments.map((s) => (
          <li key={s.label}><span className="dot" style={{ background: s.color }} />{s.label}<strong>{s.value}</strong></li>
        ))}
      </ul>
    </div>
  );
}
