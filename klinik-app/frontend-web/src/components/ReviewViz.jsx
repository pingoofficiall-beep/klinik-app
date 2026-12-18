import { useId } from "react";
import { pct } from "../services/reviews";

// Donat dengan legenda berpersen. segments: [{ key, label, value, color }]
export function DonutPct({ segments, title }) {
  const total = segments.reduce((a, s) => a + s.value, 0);
  const r = 38;
  const c = 2 * Math.PI * r;
  const maskId = `donut-sweep-${useId().replace(/:/g, "")}`;
  let offset = 0;
  return (
    <div className="viz-donut">
      <svg viewBox="0 0 100 100" className="donut" role="img" aria-label={`${title}: ${segments.map((s) => `${s.label} ${pct(s.value, total)} persen`).join(", ")}`}>
        <defs>
          {/* Lingkaran putih yang "disapu" searah jarum jam; efeknya donat tergambar bertahap */}
          <mask id={maskId}>
            <circle className="donut-sweep" cx="50" cy="50" r={r} fill="none" stroke="#fff" strokeWidth="18"
              strokeDasharray={c} strokeDashoffset="0" transform="rotate(-90 50 50)" style={{ "--c": c }} />
          </mask>
        </defs>
        <circle cx="50" cy="50" r={r} fill="none" strokeWidth="16" style={{ stroke: "#e4ece6" }} />
        <g mask={`url(#${maskId})`}>
        {total > 0 && segments.map((s) => {
          const len = (s.value / total) * c;
          const el = s.value > 0 && (
            <circle key={s.key} cx="50" cy="50" r={r} fill="none" strokeWidth="16" style={{ stroke: s.color }}
              strokeDasharray={`${len} ${c - len}`} strokeDashoffset={-offset} transform="rotate(-90 50 50)" />
          );
          offset += len;
          return el;
        })}
        </g>
      </svg>
      <ul className="viz-legend">
        {segments.map((s) => (
          <li key={s.key}>
            <span className="dot" style={{ background: s.color }} aria-hidden="true" />
            <span className="viz-legend-label">{s.label}</span>
            <span className="viz-leader" aria-hidden="true" />
            <strong>{pct(s.value, total)}%</strong>
          </li>
        ))}
      </ul>
    </div>
  );
}

// Batang bertumpuk satu baris dengan keterangan di bawahnya. segments: [{ key, label, value, color }]
export function StackBar({ segments, title }) {
  const total = segments.reduce((a, s) => a + s.value, 0);
  return (
    <div className="viz-stack">
      <div className="stack-bar" role="img" aria-label={`${title}: ${segments.map((s) => `${s.label} ${pct(s.value, total)} persen`).join(", ")}`}>
        {segments.map((s) => s.value > 0 && <span key={s.key} style={{ flexGrow: s.value, background: s.color }} title={`${s.label}: ${s.value} ulasan`} />)}
        {total === 0 && <span style={{ flexGrow: 1, background: "#e4ece6" }} />}
      </div>
      <ul className="stack-legend">
        {segments.map((s) => (
          <li key={s.key}><span className="dot" style={{ background: s.color }} aria-hidden="true" />{s.label}<strong>{pct(s.value, total)}%</strong></li>
        ))}
      </ul>
    </div>
  );
}
