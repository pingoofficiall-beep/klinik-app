const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const TIME_RE = /^\d{2}:\d{2}$/;

const isValidDate = (s) => DATE_RE.test(s || "") && !Number.isNaN(new Date(`${s}T00:00:00`).getTime());
const isValidTime = (s) => TIME_RE.test(s || "");
const toDateTime = (date, time) => new Date(`${date}T${time.slice(0, 5)}:00`); // waktu lokal server (TZ)
const todayString = () => new Date().toLocaleDateString("sv-SE"); // format YYYY-MM-DD

module.exports = { isValidDate, isValidTime, toDateTime, todayString };
