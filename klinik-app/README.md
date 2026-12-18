# Klinik Sehat: Aplikasi Janji Temu Dokter (Microservices)

React (frontend) + Express (backend, 4 service) + MySQL. Sesuai Brief & PRD.

## Struktur

```
klinik-app/
├── docker-compose.yml        menjalankan semuanya dengan satu perintah
├── .env.example              contoh pengaturan (salin menjadi .env)
├── db/init.sql               membuat 4 database (satu per service)
├── gateway/                  Nginx: pintu masuk tunggal /api/...
├── scripts/                  install-all.sh, dev-all.sh (untuk tanpa Docker)
├── services/
│   ├── auth-service/         register, login, JWT, akun dokter/admin   (port 4001)
│   ├── clinic-service/       spesialisasi, dokter, jadwal, cuti         (port 4002)
│   ├── appointment-service/  booking, batal, antrean, statistik         (port 4003)
│   └── notification-service/ email konfirmasi/pembatalan (internal)     (port 4004)
└── frontend-web/             React (Vite)                               (port 5173)
```

Di dalam tiap service: `routes/` (daftar alamat) → `controllers/` (logika) → `models/` (akses database),
`middlewares/` (cek JWT dan peran), `migrations/` (pembuat tabel).

## Cara menjalankan

Salin pengaturan dulu (berlaku untuk kedua cara):

```bash
cp .env.example .env
```

### Cara A: Docker (paling mudah, tidak perlu pasang MySQL)

```bash
docker compose up --build
```

Buka **http://localhost:5173**. Berhenti dengan `Ctrl + C`. Data tersimpan di volume `db_data`.
Hapus semua data: `docker compose down -v`.

### Cara B: Tanpa Docker

Butuh Node.js 20+ dan MySQL/MariaDB yang berjalan di komputer.

```bash
# 1. buat 4 database (sesuaikan password root dengan isi MYSQL_ROOT_PASSWORD di .env)
mysql -u root -p < db/init.sql

# 2. pasang library
./scripts/install-all.sh

# 3. jalankan semuanya
./scripts/dev-all.sh
```

Buka **http://localhost:5173**. Tabel dibuat otomatis (migration) saat service pertama kali menyala.
Kalau password root MySQL Anda bukan `rootpass`, ubah `MYSQL_ROOT_PASSWORD` di `.env`.

## Akun dan data awal

| Peran | Email | Password |
|---|---|---|
| Admin | `admin@klinik.local` | `Admin12345` (ubah di `.env` sebelum dipakai sungguhan) |

**Login admin dan dokter:** buka **`/staf`** (tautan "Masuk staf" ada di footer dan di halaman Masuk). Halaman ini sama fungsinya dengan halaman Masuk biasa, hanya khusus staf: admin diarahkan ke `/admin`, dokter ke `/praktik`.

Akun admin dibuat otomatis **sekali**, saat service auth pertama kali menyala dan belum ada admin. Mengubah `ADMIN_EMAIL` atau `ADMIN_PASSWORD` di `.env` setelah itu tidak mengubah admin yang sudah ada.
| Pasien | daftar sendiri lewat halaman Daftar | |
| Dokter | dibuat oleh admin (lihat di bawah) | |

Data contoh otomatis dibuat: 4 spesialisasi dan 3 dokter dengan jadwal Senin sampai Jumat.

### Membuat akun dokter (sekali per dokter)

Dari panel admin: **Dokter dan jadwal** → pilih dokter → bagian **Akun login dokter** → isi email dan password → **Buat akun**. Akun otomatis terhubung ke data dokter tersebut. Berikan email dan password itu kepada dokter, yang masuk lewat halaman `/staf`.

(Cara lewat API: `POST /api/auth/users` dengan `role: "doctor"`, lalu `PUT /api/doctors/:id` dengan `{"user_id": <id akun>}`.)

## Dashboard

**Foto dokter:** diunggah langsung dari panel admin (form *Tambah dokter* atau bagian *Foto* di profil dokter). Format JPG, PNG, atau WebP, maksimal 5 MB. Server memeriksa isi file, memprosesnya ulang menjadi WebP tanpa metadata, dan menyimpannya dengan nama acak di `services/clinic-service/uploads/doctors/` (di Docker: volume `uploads_data`). Folder itu perlu ikut dicadangkan.

- **Admin** (`/admin`): menu samping dengan *Ringkasan* (kartu angka, grafik janji temu 14 hari, komposisi status, permintaan yang perlu keputusan, jadwal hari ini, dokter terbanyak), *Permintaan* (setujui/tolak), *Semua janji temu* (filter status, tanggal, pencarian nama, detail rekam medis), dan *Dokter dan jadwal* (profil, jadwal mingguan, cuti, akun login).
- **Dokter** (`/praktik`): kartu profil dengan angka hari ini, pemilih tanggal per minggu dengan jumlah pasien, linimasa pasien, kartu "Pasien berikutnya", dan peringatan alergi.

## Alur permintaan janji temu

1. Pasien melengkapi **profil** (tanggal lahir wajib, rekam medis dasar disarankan), memilih dokter dan jam, menulis **keluhan**, lalu mengirim **permintaan**. Status: `pending`. Jam langsung ditahan.
2. Admin membuka tab **Permintaan** di panel admin, melihat keluhan serta data pasien, lalu **menghubungi dokter** (di luar sistem).
3. Dokter bisa: admin menekan **setujui** (status `confirmed`). Dokter tidak bisa: admin menekan **tolak** dengan alasan (status `rejected`, jam dilepas lagi).
4. Pasien dikabari lewat email pada setiap tahap. Dokter baru melihat pasien setelah permintaan **disetujui**, lengkap dengan data dan rekam medis dasarnya.

Data diri dan rekam medis dasar disalin ke tiap permintaan saat dikirim, sehingga dokter melihat kondisi pasien pada saat itu.

## Mencoba alur utama

1. Daftar sebagai pasien (isi tanggal lahir) → lengkapi rekam medis di **Profil** → pilih dokter → pilih tanggal (hari kerja) dan jam → tulis keluhan → kirim permintaan.
2. Lihat email simulasi di log: `docker compose logs notification-service` (Cara B: terminal `[notification]`).
3. Coba booking jam yang sama dengan akun pasien lain: ditolak (anti double booking).
4. Login admin: buka tab **Permintaan**, setujui atau tolak. Lalu login sebagai dokter (lihat bagian akun dokter) untuk melihat pasien yang sudah disetujui.

## Daftar API

Semua lewat gateway `http://localhost:8080` (Cara A) atau langsung ke port service (Cara B).

| Method | Alamat | Akses | Keterangan |
|---|---|---|---|
| POST | `/api/auth/register` | publik | Daftar pasien |
| POST | `/api/auth/login` | publik | Login, mengembalikan JWT |
| GET | `/api/auth/me` | login | Info akun sendiri |
| GET | `/api/notifications/status` | admin | Mode pengiriman, kelengkapan pengaturan, status perangkat Fonnte |
| POST | `/api/notifications/test` | admin | Kirim pesan tes ke satu nomor |
| GET | `/api/notifications?appointment_id=` | admin | Riwayat pemberitahuan (email dan WhatsApp) untuk satu janji temu |
| GET / PUT | `/api/auth/profile` | login | Data diri dan rekam medis dasar: tanggal lahir (umur dihitung otomatis), berat dan tinggi badan (IMT dihitung otomatis), alergi, riwayat penyakit, dan lainnya |
| POST | `/api/auth/users` | admin | Buat akun dokter/admin |
| GET | `/api/specializations` | publik | Daftar spesialisasi |
| POST | `/api/specializations` | admin | Tambah spesialisasi |
| GET | `/api/doctors?specialization=&q=` | publik | Cari dokter aktif |
| POST / PUT | `/api/doctors`, `/api/doctors/:id` | admin | Tambah/ubah/nonaktifkan dokter |
| POST / DELETE | `/api/doctors/:id/photo` | admin | Unggah (multipart, kolom `photo`) atau hapus foto dokter |
| GET/POST/DELETE | `/api/doctors/:id/schedules` | publik/admin | Jadwal praktik |
| POST | `/api/doctors/:id/leaves` | admin | Catat cuti |
| GET | `/api/appointments/slots?doctor_id=&date=` | publik | Jam tersedia (sudah dikurangi yang dibooking) |
| POST | `/api/appointments` | pasien | Kirim **permintaan** janji temu (keluhan wajib, profil harus punya tanggal lahir) |
| GET | `/api/appointments/me` | pasien | Riwayat sendiri |
| PATCH | `/api/appointments/:id/cancel` | pasien/admin | Batalkan (pasien: min. 24 jam sebelumnya) |
| PATCH | `/api/appointments/:id/approve` | admin | Setujui permintaan (dokter bersedia) |
| PATCH | `/api/appointments/:id/reject` | admin | Tolak permintaan, `note` (alasan) wajib |
| PATCH | `/api/appointments/:id/status` | admin/dokter | `completed` / `no_show` untuk janji yang sudah disetujui |
| GET | `/api/appointments?date=&status=&doctor_id=` | admin | Semua janji |
| GET | `/api/appointments/doctor/today?date=` | dokter | Pasien dokter tersebut |
| GET | `/api/appointments/stats/summary` | admin | Statistik dashboard (angka, grafik 14 hari, dokter teratas) |
| GET | `/api/appointments/doctor/week?start=` | dokter | Jumlah pasien per hari selama 7 hari |

Catatan penyimpangan dari PRD: endpoint slot ada di `/api/appointments/slots` (bukan `/api/doctors/:id/slots`),
karena jam kosong dihitung dari jadwal (clinic-service) dikurangi booking (appointment-service).

## Pemberitahuan ke nomor HP (WhatsApp)

Selain email, pasien dikabari lewat **WhatsApp ke nomor yang mereka isi** saat permintaan diterima, disetujui, ditolak, atau dibatalkan. Pesan sengaja singkat dan **tidak memuat keluhan atau data medis**.

**Persetujuan (opt-in):** pesan hanya dikirim ke pasien yang mencentang persetujuan saat mendaftar atau di halaman Profil. Pilihan itu diperiksa langsung ke auth-service tepat sebelum pesan dikirim, jadi pasien yang berhenti atau mengganti nomor langsung dihormati. Jika persetujuan tidak bisa diverifikasi, WhatsApp tidak dikirim (email tetap).

Pilih penyedia lewat `WA_PROVIDER` di `.env`:

| Nilai | Keterangan |
|---|---|
| `log` (bawaan) | Simulasi: pesan hanya dicetak di log service, **tidak terkirim sungguhan**. Cocok untuk belajar |
| `fonnte` | Gateway WhatsApp pihak ketiga. Mudah (cukup `FONNTE_TOKEN`), tetapi **tidak resmi**: nomor yang dipakai berisiko diblokir WhatsApp. Pakai nomor khusus klinik |
| `meta` | WhatsApp Business Platform **resmi**. Wajib memakai *template* yang disetujui Meta, dan penerima harus sudah opt-in. Isi `META_WA_TOKEN`, `META_WA_PHONE_ID`, dan nama template |

Template untuk `meta` (isi pesan boleh Anda ubah, **urutan variabel harus sama**):

| Variabel `.env` | Contoh isi template |
|---|---|
| `WA_TEMPLATE_REQUESTED` | Halo {{1}}, permintaan janji temu Anda dengan {{2}} pada {{3}} pukul {{4}} sudah kami terima. Kami kabari lagi setelah ada keputusan. |
| `WA_TEMPLATE_CONFIRMED` | Halo {{1}}, janji temu Anda dengan {{2}} pada {{3}} pukul {{4}} DISETUJUI. Nomor antrean {{5}}. |
| `WA_TEMPLATE_REJECTED` | Halo {{1}}, mohon maaf, permintaan janji temu Anda dengan {{2}} pada {{3}} pukul {{4}} belum bisa dipenuhi. Alasan: {{5}}. |
| `WA_TEMPLATE_CANCELLED` | Halo {{1}}, janji temu Anda dengan {{2}} pada {{3}} pukul {{4}} telah dibatalkan. |

Variabel: {{1}} nama pasien, {{2}} dokter, {{3}} tanggal, {{4}} jam, {{5}} nomor antrean (disetujui) atau alasan (ditolak).

**Memeriksa dan menguji:** buka menu **WhatsApp** di panel admin. Halaman itu menunjukkan apakah sistem masih mode simulasi, apakah pengaturan `.env` sudah lengkap, apakah perangkat Fonnte masih terhubung (beserta sisa kuota), dan menyediakan tombol **Kirim pesan tes**. Jika masih simulasi, banner peringatan juga muncul di Ringkasan.

Admin melihat hasil pengiriman di **Semua janji temu → Detail → Riwayat pemberitahuan**. Status "Diserahkan ke penyedia" berarti permintaan diterima penyedia, belum tentu pesan sudah sampai atau dibaca. Jika penyedia gagal, pengiriman diulang sekali, dan kegagalan tidak membatalkan keputusan admin.

Catatan: hanya nomor seluler Indonesia yang diterima. SMS belum didukung, karena pengiriman SMS ke Indonesia memerlukan pendaftaran *sender ID* terlebih dahulu. Kode pengiriman di `services/notification-service/src/utils/whatsapp.js` belum diuji ke layanan asli (hanya ke server tiruan), jadi coba dulu dengan nomor Anda sendiri.

## Pengaturan opsional (environment)

| Variabel | Default | Fungsi |
|---|---|---|
| `CANCEL_MIN_HOURS` | 24 | Batas minimal jam sebelum jadwal untuk pasien membatalkan janji yang **sudah disetujui** (permintaan yang masih menunggu boleh dibatalkan kapan saja) |
| `WA_PROVIDER` | log | Penyedia WhatsApp: `log`, `fonnte`, atau `meta` (lihat bagian di atas) |
| `CLINIC_NAME` | Klinik Sehat | Nama klinik di awal pesan WhatsApp |
| `ADMIN_NOTIFY_EMAIL` | kosong | Email admin yang diberi tahu tiap ada permintaan janji temu baru |
| `JWT_EXPIRES` | 12h | Masa berlaku token login |
| `SMTP_*` | kosong | Isi untuk mengirim email sungguhan; kosong = email hanya dicetak di log |

## Yang belum ada (fase berikutnya)

- Refresh token (saat ini satu token, berlaku 12 jam)
- Pengingat otomatis H-1 dan 2 jam sebelum jadwal (perlu penjadwal/cron, atau queue)
- Reset password lewat email, ekspor laporan CSV
- Frontend mobile, pembayaran, rekam medis
- Tes otomatis (unit/integrasi) dan dokumentasi Swagger

## Masalah umum

> **Setelah memperbarui file proyek**, `scripts/dev-all.sh` memeriksa dan memasang library yang kurang secara otomatis. Jika Anda menjalankan service satu per satu, jalankan `bash scripts/install-all.sh` dulu. Gejala library kurang: `Cannot find module '...'` di terminal, lalu web menampilkan `ECONNREFUSED` pada port service itu.

| Gejala | Penyebab / solusi |
|---|---|
| `Cannot find module 'multer'` (atau library lain) | Library baru belum terpasang. Jalankan `bash scripts/install-all.sh`, lalu `dev-all.sh` lagi |
| `ECONNREFUSED 127.0.0.1:4002` di log `[web]` | `clinic-service` tidak menyala. Cari baris `[clinic]` di terminal untuk penyebabnya |
| `EADDRINUSE` (port dipakai) | Ada program lain di port itu. Hentikan, atau ubah `PORT` |
| `Access denied for user 'root'` | `MYSQL_ROOT_PASSWORD` di `.env` tidak sama dengan password MySQL Anda |
| `PUBLIC_KEY_RETRIEVAL_NOT_ALLOWED` | Sudah ditangani lewat `allowPublicKeyRetrieval` di `src/config/db.js`. Untuk server produksi, gunakan koneksi TLS |
| `Unknown database 'auth_db'` | Belum menjalankan `db/init.sql` (Cara B) |
| Service terus "menunggu database..." | MySQL belum jalan atau password salah |
| Port 3306 bentrok di Docker | Docker memakai 3307 di komputer, jadi seharusnya aman |
