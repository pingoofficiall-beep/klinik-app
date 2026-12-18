const toMinutes = (t) => {
  const [h, m] = t.split(":").map(Number);
  return h * 60 + m;
};
const toHHMM = (min) => `${String(Math.floor(min / 60)).padStart(2, "0")}:${String(min % 60).padStart(2, "0")}`;

// generateSlots("09:00:00", "12:00:00", 30) -> ["09:00","09:30",...,"11:30"]
function generateSlots(start, end, step) {
  const out = [];
  for (let t = toMinutes(start); t + step <= toMinutes(end); t += step) out.push(toHHMM(t));
  return out;
}

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const isValidDate = (s) => DATE_RE.test(s) && !Number.isNaN(new Date(`${s}T00:00:00Z`).getTime());
const dayOfWeek = (s) => new Date(`${s}T00:00:00Z`).getUTCDay();

module.exports = { generateSlots, isValidDate, dayOfWeek, toMinutes };
