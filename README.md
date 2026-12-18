# Klinik Sehat: Aplikasi Janji Temu Dokter

![Node.js](https://img.shields.io/badge/Node.js-20%2B-339933?logo=node.js&logoColor=white)
![React](https://img.shields.io/badge/React-Vite-61DAFB?logo=react&logoColor=black)
![Express](https://img.shields.io/badge/Express-microservices-000000?logo=express&logoColor=white)
![MySQL](https://img.shields.io/badge/MySQL-8.0-4479A1?logo=mysql&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-Compose-2496ED?logo=docker&logoColor=white)
![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)

Aplikasi web untuk klinik: pasien memilih dokter, mengirim **permintaan janji temu**, dan dikabari lewat email atau WhatsApp. Admin memutuskan permintaan, dokter melihat pasien yang sudah disetujui. Backend dibangun sebagai **4 microservice Express** di belakang gateway Nginx, dengan **satu database MySQL per service**. Tampilan memakai palet hijau dan krem sesuai identitas Klinik Pratama Orin.

## Fitur

**Pasien**
- Daftar dan masuk, lengkapi profil (tanggal lahir, berat/tinggi badan, alergi, riwayat penyakit). Umur dan IMT dihitung otomatis.
- Cari dokter berdasarkan spesialisasi atau nama, lihat profil dokter, jadwal, rating, dan ulasan.
- Pilih tanggal dan jam dari kalender, tulis keluhan, kirim permintaan. Jam langsung ditahan (anti double booking).
- Batalkan janji (janji yang sudah disetujui minimal 24 jam sebelumnya, bisa diatur).
- Beri rating dan ulasan **hanya jika sudah pernah berobat** ke dokter tersebut.

**Admin** (`/admin`)
- Ringkasan: kartu angka, grafik janji temu 14 hari, komposisi status, dokter terbanyak.
- Setujui atau tolak permintaan (dengan alasan), kelola semua janji temu dan data pasien.
- Kelola dokter: profil, foto (diproses ulang menjadi WebP), jadwal mingguan, cuti, dan akun login dokter.
- Atur konten situs (judul, alamat, tautan peta, media sosial), moderasi ulasan, uji pengiriman WhatsApp.
- Tombol WhatsApp (`wa.me`) untuk menghubungi pasien dan dokter tanpa membocorkan data medis.

**Dokter** (`/praktik`)
- Kartu profil dengan angka hari ini, pemilih tanggal per minggu, linimasa pasien, kartu "Pasien berikutnya", dan peringatan alergi.

**Pemberitahuan**
- Email (SMTP) dan WhatsApp (mode simulasi, Fonnte, atau Meta WhatsApp Business) pada tiap tahap: diterima, disetujui, ditolak, dibatalkan.
- WhatsApp hanya dikirim ke pasien yang memberi persetujuan (opt-in), dan pesan tidak memuat keluhan atau data medis.

## Tampilan

Halaman **Beranda** berisi sambutan dengan tombol **Buat janji**, deretan spesialisasi (tiap kartu mengarah ke daftar dokter di bidang itu), dan bagian **Dokter Kami**. Kartu dokter menampilkan foto, spesialisasi, rating ulasan, deskripsi singkat, dan hari praktik (S, S, R, K, J, S, M; hari yang bercincin hijau berarti dokter praktik), serta tombol **Lihat profil** dan **Buat janji**.

![Halaman Beranda dan daftar dokter](docs/screenshot-beranda-dokter.png)

<!-- Tangkapan layar lain bisa ditambahkan di sini, mis. docs/screenshot-admin.png -->

## Alur permintaan janji temu

```
Pasien kirim permintaan ──► pending ──► Admin menghubungi dokter
                                          ├─ dokter bersedia ──► confirmed ──► completed / no_show
                                          └─ tidak bersedia ───► rejected (jam dilepas)
```

Pasien dikabari di setiap tahap. Dokter baru melihat pasien setelah permintaan **disetujui**.

## Arsitektur

```mermaid
flowchart LR
  B[Browser] --> FE["frontend-web<br/>React + Vite :5173"]
  FE -->|/api| GW["gateway<br/>Nginx :8080"]
  GW --> AUTH["auth-service :4001"]
  GW --> CLINIC["clinic-service :4002"]
  GW --> APPT["appointment-service :4003"]
  GW -->|"/api/notifications (admin)"| NOTIF["notification-service :4004"]
  APPT --> CLINIC
  APPT --> AUTH
  APPT --> NOTIF
  AUTH --> D1[(auth_db)]
  CLINIC --> D2[(clinic_db)]
  APPT --> D3[(appointment_db)]
  NOTIF --> D4[(notification_db)]
```

| Service | Tanggung jawab |
|---|---|
| `auth-service` | Registrasi, login (JWT), profil pasien, akun dokter dan admin |
| `clinic-service` | Spesialisasi, dokter, jadwal, cuti, foto dokter, pengaturan situs |
| `appointment-service` | Booking, slot jam, antrean, statistik, ulasan dokter |
| `notification-service` | Email dan WhatsApp, riwayat pemberitahuan (antar service lewat kunci internal) |

Tiap service tersusun `routes/` → `controllers/` → `models/`, dengan `middlewares/` untuk cek JWT dan peran, serta `migrations/` (Knex) yang berjalan otomatis saat service menyala.

## Teknologi

- **Frontend:** React 18, React Router, Vite
- **Backend:** Node.js 20+, Express, Knex, mysql2, JWT, bcryptjs
- **Lain-lain:** Multer + Sharp (unggah dan olah foto), Nodemailer (email), Nginx (gateway)
- **Infrastruktur:** MySQL 8, Docker Compose

## Struktur proyek

```
klinik-app/
├── docker-compose.yml     jalankan semuanya dengan satu perintah
├── .env.example           contoh pengaturan (salin menjadi .env)
├── db/init.sql            membuat 4 database (satu per service)
├── gateway/               Nginx: pintu masuk tunggal /api/...
├── scripts/               install-all.sh, dev-all.sh (tanpa Docker)
├── services/
│   ├── auth-service/
│   ├── clinic-service/
│   ├── appointment-service/
│   └── notification-service/
└── frontend-web/          React (Vite)
```

## Memulai

Salin pengaturan lebih dulu (berlaku untuk kedua cara):

```bash
cp .env.example .env
```

### Cara A: Docker (paling mudah)

```bash
docker compose up --build
```

Buka **http://localhost:5173**. Data tersimpan di volume `db_data`; foto dokter di `uploads_data`. Hapus semua data dengan `docker compose down -v`.

### Cara B: Tanpa Docker

Butuh Node.js 20+ dan MySQL/MariaDB yang berjalan.

```bash
mysql -u root -p < db/init.sql   # buat 4 database
./scripts/install-all.sh         # pasang library semua service
./scripts/dev-all.sh             # jalankan 4 service + frontend
```

Buka **http://localhost:5173**. Jika password root MySQL bukan `rootpass`, ubah `MYSQL_ROOT_PASSWORD` di `.env`.

### Akun awal

| Peran | Masuk lewat | Akun |
|---|---|---|
| Admin | `/staf` | `ADMIN_EMAIL` / `ADMIN_PASSWORD` dari `.env` (bawaan `admin@klinik.local` / `Admin12345`) |
| Dokter | `/staf` | Dibuat admin di **Dokter dan jadwal → Akun login dokter** |
| Pasien | `/daftar` | Mendaftar sendiri |

Akun admin dibuat **sekali**, saat `auth-service` pertama menyala dan belum ada admin. Data contoh (4 spesialisasi dan 3 dokter dengan jadwal Senin sampai Jumat) dibuat otomatis.

> **Ganti `JWT_SECRET`, `INTERNAL_KEY`, dan `ADMIN_PASSWORD` sebelum dipakai sungguhan.** Nilai bawaan hanya untuk percobaan lokal.

## Konfigurasi

Semua pengaturan ada di `.env` (lihat `.env.example`).

| Variabel | Bawaan | Fungsi |
|---|---|---|
| `MYSQL_ROOT_PASSWORD` | `rootpass` | Password root MySQL |
| `JWT_SECRET`, `INTERNAL_KEY` | *(ganti)* | Penandatangan token login dan kunci komunikasi antar service |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | `admin@klinik.local` | Akun admin pertama |
| `CANCEL_MIN_HOURS` | `24` | Batas minimal jam sebelum jadwal untuk pasien membatalkan janji yang sudah disetujui |
| `REVIEW_ELIGIBLE_STATUSES` | `completed` | Status janji yang memberi hak menulis ulasan (`completed` atau `completed,confirmed`) |
| `JWT_EXPIRES` | `12h` | Masa berlaku token |
| `ADMIN_NOTIFY_EMAIL` | kosong | Email admin yang diberi tahu tiap ada permintaan baru |
| `SMTP_*` | kosong | Isi untuk email sungguhan; kosong = email hanya dicetak di log |
| `WA_PROVIDER` | `log` | `log` (simulasi), `fonnte`, atau `meta` |
| `CLINIC_NAME` | `Klinik Sehat` | Nama klinik di awal pesan WhatsApp |

### WhatsApp

| `WA_PROVIDER` | Keterangan |
|---|---|
| `log` | Simulasi: pesan dicetak di log, tidak terkirim. Cocok untuk belajar |
| `fonnte` | Gateway pihak ketiga, cukup `FONNTE_TOKEN`. **Tidak resmi**: nomor berisiko diblokir WhatsApp, gunakan nomor khusus klinik |
| `meta` | WhatsApp Business Platform resmi. Wajib memakai template yang disetujui Meta (`META_WA_TOKEN`, `META_WA_PHONE_ID`, `WA_TEMPLATE_*`) |

Hanya nomor seluler Indonesia yang diterima. Kode pengiriman ke layanan asli (`notification-service/src/utils/whatsapp.js`) baru diuji ke server tiruan, jadi coba dulu dengan nomor sendiri lewat menu **WhatsApp** di panel admin.

### Mengubah warna

Palet ada di blok `:root` paling atas `frontend-web/src/styles.css` (`--teal`, `--navy`, `--aqua`, `--tint`, `--brand-red`, dan lainnya). Merah sengaja tidak dipakai untuk tombol utama agar tidak tertukar dengan tombol berbahaya.

## Ringkasan API

Semua lewat gateway `http://localhost:8080` (Docker) atau langsung ke port masing-masing service.

| Kelompok | Contoh endpoint | Akses |
|---|---|---|
| Auth | `POST /api/auth/register`, `POST /api/auth/login`, `GET/PUT /api/auth/profile` | publik / login |
| Dokter | `GET /api/doctors`, `POST /api/doctors/:id/photo`, `GET/POST /api/doctors/:id/schedules` | publik / admin |
| Janji temu | `GET /api/appointments/slots`, `POST /api/appointments`, `PATCH /api/appointments/:id/approve` | publik / pasien / admin |
| Ulasan | `GET /api/reviews/doctor/:id`, `PUT /api/reviews/doctor/:id/me` | publik / pasien |
| Pemberitahuan | `GET /api/notifications/status`, `POST /api/notifications/test` | admin |
| Pengaturan situs | `GET/PUT /api/settings` | publik / admin |

Daftar lengkap endpoint ada di berkas `routes/` tiap service (dokumentasi Swagger belum tersedia).

## Pengujian

```bash
cd services/appointment-service
npm test      # Node 20+, tanpa database
```

Tes otomatis saat ini mencakup aturan hak ulasan, validasi, penyamaran nama, dan satu ulasan per dokter (13 tes, memakai model tiruan di memori). Query SQL terhadap MySQL sungguhan, serta service lain, belum punya tes otomatis.

## Pemecahan masalah

| Gejala | Penyebab / solusi |
|---|---|
| `Cannot find module '...'` | Library belum terpasang. Jalankan `bash scripts/install-all.sh` |
| `ECONNREFUSED 127.0.0.1:4002` di log `[web]` | `clinic-service` tidak menyala. Cari baris `[clinic]` di terminal |
| `EADDRINUSE` | Port dipakai program lain. Hentikan atau ubah `PORT` |
| `Access denied for user 'root'` | `MYSQL_ROOT_PASSWORD` di `.env` tidak sama dengan password MySQL Anda |
| `Unknown database 'auth_db'` | Belum menjalankan `db/init.sql` (Cara B) |
| Service terus "menunggu database..." | MySQL belum jalan atau password salah |
| Port 3306 bentrok di Docker | Docker memakai 3307 di komputer Anda, seharusnya aman |

## Keamanan dan privasi

- Data medis (keluhan, rekam medis dasar) tidak pernah ditampilkan di halaman publik; ulasan hanya menampilkan nama singkat atau "Pasien anonim".
- Hak menulis ulasan ditegakkan **di server**, bukan hanya di tampilan.
- Foto yang diunggah diperiksa isinya, diproses ulang tanpa metadata, dan disimpan dengan nama acak.
- Jangan meng-commit file `.env` (sudah ada di `.gitignore`). Folder `services/clinic-service/uploads/` juga di-ignore, jadi perlu dicadangkan terpisah.

## Belum ada

- Refresh token (saat ini satu token, berlaku 12 jam)
- Pengingat otomatis H-1 dan 2 jam sebelum jadwal (perlu cron atau queue)
- Reset password lewat email dan ekspor laporan CSV
- Aplikasi mobile, pembayaran, dan rekam medis lengkap
- Tes otomatis untuk service selain ulasan, tes integrasi dengan MySQL, dan dokumentasi Swagger
- Balasan dokter atas ulasan, pelaporan ulasan, dan rate limit penulisan ulasan

## Kontribusi

Pull request dan saran sangat diterima. Untuk perubahan besar, buka *issue* dulu agar bisa didiskusikan. Saat menambah tabel atau kolom, buat **migration baru** dan jangan mengubah migration lama.

## Lisensi

Dirilis di bawah [Lisensi MIT](LICENSE).
