const fs = require("fs/promises");
const path = require("path");
const crypto = require("crypto");
const sharp = require("sharp");

const DIR = path.join(__dirname, "../../uploads/doctors");
const URL_PREFIX = "/uploads/doctors/";
const ALLOWED = new Set(["jpeg", "png", "webp"]); // SVG dan GIF sengaja ditolak (SVG bisa memuat skrip)
const MAX_PIXELS = 25_000_000;                    // mencegah "decompression bomb"

const fail = (status, message) => Object.assign(new Error(message), { status });

// Memeriksa isi file (bukan nama atau tipe yang diklaim pengunggah), memproses ulang menjadi WebP
// tanpa metadata (EXIF/lokasi GPS ikut terhapus), lalu menyimpan dengan nama acak.
// Mengembalikan alamat publik, misalnya "/uploads/doctors/3f9a...c1.webp".
async function savePhoto(buffer) {
  let meta;
  try {
    meta = await sharp(buffer, { limitInputPixels: MAX_PIXELS }).metadata();
  } catch {
    throw fail(400, "File bukan gambar yang valid. Gunakan foto berformat JPG, PNG, atau WebP.");
  }
  if (!ALLOWED.has(meta.format)) throw fail(400, "Format foto tidak didukung. Gunakan JPG, PNG, atau WebP.");

  const out = await sharp(buffer, { limitInputPixels: MAX_PIXELS })
    .rotate() // luruskan sesuai orientasi kamera
    .resize({ width: 900, height: 1200, fit: "inside", withoutEnlargement: true })
    .webp({ quality: 85 }) // transparansi (latar PNG) tetap terjaga
    .toBuffer();

  await fs.mkdir(DIR, { recursive: true });
  const name = `${crypto.randomBytes(16).toString("hex")}.webp`;
  await fs.writeFile(path.join(DIR, name), out, { flag: "wx" });
  return URL_PREFIX + name;
}

// Menghapus berkas HANYA jika alamatnya persis berpola hasil unggahan kita (mencegah path traversal).
async function removePhotoFile(url) {
  const m = /^\/uploads\/doctors\/([a-f0-9]{32}\.webp)$/.exec(String(url || ""));
  if (m) await fs.unlink(path.join(DIR, m[1])).catch(() => {});
}

module.exports = { savePhoto, removePhotoFile };
