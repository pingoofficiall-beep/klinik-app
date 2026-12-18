import { useEffect, useRef, useState } from "react";

// Angka yang "berhitung" dari 0 sampai nilai akhir saat pertama kali terlihat di layar.
// value: angka tujuan, decimals: jumlah desimal, format: fungsi tampilan (opsional, default format Indonesia).
// Bila pengguna memilih "kurangi gerakan", angka langsung tampil tanpa animasi.
export default function CountUp({ value, decimals = 0, duration = 1100, format }) {
  const ref = useRef(null);
  const target = Number(value) || 0;
  const [shown, setShown] = useState(target);

  useEffect(() => {
    const el = ref.current;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!el || reduce || !("IntersectionObserver" in window) || target === 0) {
      setShown(target);
      return undefined;
    }
    setShown(0);
    let raf = 0;
    const run = () => {
      const t0 = performance.now();
      const tick = (now) => {
        const p = Math.min(1, (now - t0) / duration);
        const eased = 1 - Math.pow(1 - p, 3); // melambat di akhir
        setShown(target * eased);
        if (p < 1) raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    };
    const io = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) { io.disconnect(); run(); }
    }, { threshold: 0.4 });
    io.observe(el);
    return () => { io.disconnect(); cancelAnimationFrame(raf); };
  }, [target, duration]);

  const text = format
    ? format(shown)
    : Number(shown).toLocaleString("id-ID", { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
  return <span ref={ref} className="countup">{text}</span>;
}
