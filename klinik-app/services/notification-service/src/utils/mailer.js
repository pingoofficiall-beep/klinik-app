const nodemailer = require("nodemailer");

let transporter = null;
if (process.env.SMTP_HOST) {
  transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT || 587),
    auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } : undefined,
  });
}

// Tanpa SMTP, email hanya dicetak di log (cukup untuk belajar/uji coba).
async function sendMail({ to, subject, text }) {
  if (!transporter) {
    console.log(`\n[EMAIL SIMULASI] kepada: ${to}\n  subjek: ${subject}\n  isi: ${text}\n`);
    return "logged";
  }
  await transporter.sendMail({ from: process.env.SMTP_FROM, to, subject, text });
  return "sent";
}
module.exports = { sendMail };
