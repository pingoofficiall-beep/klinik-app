import { useRef } from "react";
import { fmtScore, STAR_HINT } from "../services/reviews";

const STAR = "M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z";

function Row({ size, color }) {
  return (
    <span className="stars-row" aria-hidden="true">
      {[0, 1, 2, 3, 4].map((i) => (
        <svg key={i} viewBox="0 0 24 24" width={size} height={size} style={{ fill: color }}><path d={STAR} /></svg>
      ))}
    </span>
  );
}

// Bintang tampilan (boleh pecahan, misalnya 4.6)
export function Stars({ value, size = 16, label }) {
  const v = Math.max(0, Math.min(5, Number(value) || 0));
  return (
    <span className="stars" role="img" aria-label={label ?? `${fmtScore(v)} dari 5 bintang`}>
      <span className="stars-base"><Row size={size} color="var(--star-off)" /></span>
      <span className="stars-fill" style={{ width: `${(v / 5) * 100}%` }}><Row size={size} color="var(--star)" /></span>
    </span>
  );
}

// Isian bintang 1-5 (bisa diklik dan dioperasikan dengan panah keyboard)
export function StarInput({ value, onChange, label }) {
  const refs = useRef([]);
  const move = (n) => {
    const next = Math.max(1, Math.min(5, n));
    onChange(next);
    refs.current[next - 1]?.focus();
  };
  const onKey = (e) => {
    if (e.key === "ArrowRight" || e.key === "ArrowUp") { e.preventDefault(); move((value || 0) + 1); }
    else if (e.key === "ArrowLeft" || e.key === "ArrowDown") { e.preventDefault(); move((value || 2) - 1); }
  };
  return (
    <div className="star-input">
      <div role="radiogroup" aria-label={label} className="star-input-row" onKeyDown={onKey}>
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            role="radio"
            ref={(el) => (refs.current[n - 1] = el)}
            aria-checked={value === n}
            aria-label={`${n} bintang, ${STAR_HINT[n]}`}
            tabIndex={value === n || (!value && n === 1) ? 0 : -1}
            className={n <= value ? "on" : ""}
            onClick={() => onChange(n)}
          >
            <svg viewBox="0 0 24 24" width="30" height="30" aria-hidden="true"><path d={STAR} /></svg>
          </button>
        ))}
      </div>
      <span className="star-hint" aria-live="polite">{value ? STAR_HINT[value] : "Pilih nilai"}</span>
    </div>
  );
}
