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
│   ├── appointment-service/  booking, batal, antrean, statistik, ULASAN dokter (port 4003)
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

- **Admin** (`/admin`): menu samping dengan *Ringkasan* (kartu angka, grafik janji temu 14 hari, komposisi status, permintaan yang perlu keputusan, jadwal hari ini, dokter terbanyak), *Permintaan* (setujui/tolak), *Semua janji temu* (filter status, tanggal, pencarian nama, detail rekam medis), *Data pasien* (daftar semua pasien terdaftar, cari nama/email/HP, filter jenis kelamin, detail rekam medis dasar dan jumlah janji temu), dan *Dokter dan jadwal* (profil, jadwal mingguan, cuti, akun login).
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
| GET | `/api/auth/patients` | admin | Daftar semua pasien beserta data diri dan rekam medis dasar |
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
| GET | `/api/appointments/stats/patients` | admin | Rekap janji temu per pasien (jumlah, selesai, tanggal terakhir) |
| GET | `/api/appointments/stats/summary` | admin | Statistik dashboard (angka, grafik 14 hari, dokter teratas) |
| GET | `/api/appointments/doctor/week?start=` | dokter | Jumlah pasien per hari selama 7 hari |
| GET | `/api/reviews/summary?doctor_ids=1,2,3` | publik | Jumlah dan rata-rata ulasan banyak dokter (untuk kartu daftar dokter) |
| GET | `/api/reviews/doctor/:doctorId?page=&limit=` | publik | Statistik (rata-rata, per aspek, sebaran bintang, jenis kunjungan) + daftar ulasan (nama disamarkan) |
| GET | `/api/reviews/doctor/:doctorId/me` | pasien | `can_review`, `reason` (`no_appointment` / `visit_pending`), `message`, dan ulasan milik sendiri |
| PUT | `/api/reviews/doctor/:doctorId/me` | pasien | Buat atau ubah ulasan sendiri. **403 `REVIEW_NOT_ALLOWED`** jika belum pernah berobat ke dokter itu |
| DELETE | `/api/reviews/doctor/:doctorId/me` | pasien | Hapus ulasan sendiri |
| DELETE | `/api/reviews/:id` | admin | Hapus ulasan yang tidak pantas (moderasi) |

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
| `REVIEW_ELIGIBLE_STATUSES` | completed | Status janji temu yang memberi hak menulis ulasan: `completed` (hanya kunjungan selesai) atau `completed,confirmed` (juga yang sudah disetujui). Hanya dua nilai itu yang diterima |
| `JWT_EXPIRES` | 12h | Masa berlaku token login |
| `SMTP_*` | kosong | Isi untuk mengirim email sungguhan; kosong = email hanya dicetak di log |

## Yang belum ada (fase berikutnya)

- Refresh token (saat ini satu token, berlaku 12 jam)
- Pengingat otomatis H-1 dan 2 jam sebelum jadwal (perlu penjadwal/cron, atau queue)
- Reset password lewat email, ekspor laporan CSV
- Frontend mobile, pembayaran, rekam medis
- Tes otomatis untuk bagian selain ulasan (tes ulasan sudah ada, lihat bagian Profil dokter dan ulasan), tes integrasi dengan MySQL sungguhan, dan dokumentasi Swagger
- Balasan dokter atas ulasan, laporan/penandaan ulasan oleh pasien lain, batas laju (rate limit) penulisan ulasan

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


## Tombol WhatsApp untuk admin

Nomor WhatsApp pasien (diisi saat daftar) dan nomor dokter tampil sebagai tombol yang membuka percakapan WhatsApp (`wa.me`) dengan pesan pembuka yang sudah terisi, tanpa data medis:

- **Data pasien**: kolom No. HP.
- **Semua janji temu**: kolom *Hubungi* (tombol Pasien dan Dokter).
- **Permintaan**: tombol hubungi dokter dan pasien sebelum menyetujui atau menolak.

**Nomor dokter** diisi admin di *Dokter dan jadwal* (form *Dokter baru* atau bagian *Profil*), bersifat opsional, dan hanya dikirim lewat endpoint admin (`GET /api/doctors/admin/all`). Endpoint publik daftar dokter tidak menyertakannya. Kolom `phone` dibuat otomatis oleh migrasi `20260103000000_add_doctor_phone` di clinic-service saat service dijalankan ulang.

## Warna tampilan

Palet disesuaikan dengan identitas Klinik Pratama Orin. Semua warna dasar ada di blok `:root` paling atas `frontend-web/src/styles.css`:

| Variabel | Warna | Dipakai untuk |
|---|---|---|
| `--teal` / `--teal-dark` | hijau daun `#0b7a5e` / `#075c46` | tombol utama, tautan, menu aktif |
| `--navy` | hijau hutan `#173f30` | footer, menu samping admin, banner |
| `--aqua` | hijau sage terang `#4cb08a` | fokus, garis hover, grafik |
| `--mint` / `--line` | sage pucat | latar chip, pemilihan, garis |
| `--tint` | krem `#fbf6e9` | latar bagian halaman |
| `--brand-red` | merah logo `#d81b53` | nama merek, kata sorotan judul |

Merah sengaja tidak dipakai untuk tombol utama supaya tidak tertukar dengan tombol berbahaya (tolak, hapus). Untuk mengubah palet, cukup ganti nilai di blok `:root`.


## Profil dokter dan ulasan

Halaman publik **`/dokter/:id`** (tautan dari kartu di Beranda dan halaman Dokter). Tata letaknya mengikuti contoh HealthRate: foto dan jadwal di kiri, penilaian dan ulasan di tengah, panel booking di kanan (di layar sempit menjadi satu kolom).

### Aturan utama (permintaan pemilik proyek)

> **Pasien hanya bisa memberi rating dan komentar jika sudah pernah membuat janji dengan dokter itu. Yang belum pernah hanya bisa melihat.**

| Siapa | Bisa melihat ulasan | Bisa menulis |
|---|---|---|
| Pengunjung (belum login) | ya | tidak (diajak masuk/daftar) |
| Pasien tanpa janji dengan dokter itu | ya | **tidak** (`no_appointment`) |
| Pasien yang janjinya masih menunggu/disetujui | ya | **tidak** (`visit_pending`: tunggu kunjungan selesai) |
| Pasien dengan janji **selesai** (`completed`) dengan dokter itu | ya | **ya**, satu ulasan per dokter (boleh diubah/dihapus) |
| Admin | ya | tidak; bisa menghapus ulasan |
| Dokter | ya | tidak |

**Keputusan yang perlu diketahui:** "pernah buat janji" diartikan sebagai janji berstatus **`completed`** (ditandai selesai oleh dokter/admin), bukan sekadar pernah mengirim permintaan. Alasannya, permintaan yang menunggu, ditolak, atau dibatalkan tidak membuktikan pasien pernah bertemu dokter, dan akan membuat siapa pun bisa menilai dengan satu klik. Untuk melonggarkan (misalnya juga janji yang sudah disetujui), isi `REVIEW_ELIGIBLE_STATUSES=completed,confirmed` di `.env` lalu jalankan ulang appointment-service. Status `pending`, `rejected`, `cancelled`, `no_show` tidak pernah bisa memberi hak.

Aturan ditegakkan **di server** (`review.controller.js` → `checkEligibility`), bukan hanya disembunyikan di tampilan. Tampilan cuma mengikuti jawaban `GET /api/reviews/doctor/:id/me`.

### Isi halaman

- **Nilai keseluruhan** (rata-rata dari tiga aspek) dan **Ringkasan ulasan**: kalimat dibuat otomatis oleh aturan sederhana di `frontend-web/src/services/reviews.js` (`summaryText`) dari angka penilaian. Ini **bukan AI**, dan diberi label "dibuat otomatis".
- **Tiga aspek**, masing-masing 1 sampai 5 bintang: *Waktu tunggu*, *Sikap dokter*, *Kejelasan penjelasan*.
- **Jenis kunjungan** (donat): kunjungan pertama, kontrol lanjutan, konsultasi, tindakan/perawatan, lainnya. Dipilih pasien saat menulis ulasan.
- **Sebaran penilaian** (batang bertumpuk): persentase ulasan per bintang (dibulatkan dari rata-rata tiga aspek).
- **Daftar ulasan**: nama disamarkan ("Budi Santoso" tampil "Budi S."; opsi **Pasien anonim**), label "Pasien terverifikasi", 10 ulasan per halaman + tombol "Tampilkan ulasan lainnya".
- **Panel booking**: kalender (hari tanpa praktik, hari cuti, dan tanggal lewat dinonaktifkan), jam per kelompok Pagi/Siang/Sore. Tanggal terdekat yang masih punya jam kosong dipilih otomatis. Tombol membawa pilihan ke `/book/:id?tanggal=YYYY-MM-DD&jam=HH:MM`, yang mengisi awal halaman Book (nilai divalidasi; keluhan tetap diisi di sana). Pengunjung yang belum login diarahkan masuk dulu, lalu kembali ke alamat lengkap (termasuk tanggal/jam) berkat perubahan kecil di `ProtectedRoute`.
- Kartu dokter di Beranda dan halaman Dokter kini menampilkan bintang + jumlah ulasan, serta dua tombol: *Lihat profil* dan *Buat janji*.
- Halaman *Janji temu saya*: janji berstatus selesai punya tombol **Beri ulasan** (menuju `/dokter/:id#ulasan`).

**Beda dari contoh gambar (disengaja):** bagian "Professional Activities" diganti *Sebaran penilaian* karena aplikasi tidak punya data itu. "Top Patient Visit Reasons" memakai *jenis kunjungan* yang dipilih pasien, **bukan** isi keluhan (keluhan adalah data medis dan tidak boleh tampil di halaman publik). Nomor HP dokter, email, dan bahasa tidak ditampilkan: nomor dokter memang hanya untuk admin (lihat bagian Tombol WhatsApp), dua lainnya belum ada di data.

### Privasi

Ke publik tidak pernah dikirim id pasien maupun nama lengkap, hanya nama singkat atau "Pasien anonim". Komentar ditampilkan sebagai teks biasa (React menyaring HTML; sudah diuji dengan `<b>`). Formulir mengingatkan pasien agar tidak menulis rincian penyakit.

### Data

Tabel baru `reviews` di `appointment_db` (migration `20260106000000_create_reviews.js`, dibuat otomatis saat appointment-service menyala):
`id, doctor_id, patient_id, appointment_id, author_name, rating_wait, rating_manner, rating_explain, rating_avg, visit_type, comment, is_anonymous, created_at, updated_at`.
`UNIQUE(doctor_id, patient_id)` menjamin satu ulasan per pasien per dokter (ulasan kedua = perubahan). Ada `CHECK` rating 1 sampai 5 (MySQL 8+/MariaDB 10.2+). Ulasan disimpan di appointment-service (bukan clinic-service) karena hak menulis ditentukan oleh data janji temu di sana, sehingga tidak perlu panggilan antar service. `appointment_id` mencatat janji (terbaru, berstatus layak) yang menjadi dasar hak.

### Peta file (yang ditambah atau diubah)

| Lokasi | Isi |
|---|---|
| `services/appointment-service/migrations/20260106000000_create_reviews.js` | tabel `reviews` |
| `.../src/utils/reviews.js` | fungsi murni: `eligibleStatuses`, `displayName`, `validateReview`, `shapeStats` |
| `.../src/models/review.model.js` | query (eligibility, upsert, hapus, daftar, agregasi) |
| `.../src/controllers/review.controller.js` | aturan "hanya yang pernah berobat", endpoint |
| `.../src/routes/review.routes.js`, `src/app.js` | rute `/api/reviews`, dipasang di app |
| `.../test/reviews.test.js`, `package.json` (`npm test`) | 13 tes |
| `gateway/nginx.conf`, `frontend-web/vite.config.js` | `/api/reviews` diteruskan ke appointment-service (port 4003) |
| `docker-compose.yml`, `.env.example` | `REVIEW_ELIGIBLE_STATUSES` |
| `frontend-web/src/pages/DoctorProfile.jsx` | halaman `/dokter/:id` |
| `.../components/BookingPanel.jsx`, `ReviewSection.jsx`, `Stars.jsx`, `ReviewViz.jsx`, `useRatings.js` | panel booking, daftar+formulir ulasan, bintang, donat/batang, hook rating |
| `.../services/reviews.js` | label, format angka, `summaryText` |
| `.../components/DoctorCard.jsx`, `pages/Doctors.jsx`, `pages/Home.jsx` | tautan profil + rating di kartu |
| `.../pages/Book.jsx` | isi awal tanggal/jam dari `?tanggal=&jam=` |
| `.../pages/MyAppointments.jsx` | tombol "Beri ulasan" |
| `.../components/ProtectedRoute.jsx` | menyimpan query string saat dialihkan ke login |
| `.../App.jsx`, `styles.css` (blok "PROFIL DOKTER, ULASAN, DAN PANEL BOOKING") | rute dan gaya |

Tidak ada perubahan di auth-service, clinic-service, maupun notification-service.

### Cara mencoba dan menguji

1. Jalankan aplikasi seperti biasa (migration membuat tabel `reviews` sendiri).
2. Daftar sebagai pasien, buat permintaan janji ke seorang dokter. Buka `/dokter/<id>`: formulir **tidak** ada (pesan "belum selesai").
3. Login admin: setujui permintaan. Login dokter (`/staf` → `/praktik`): **Tandai selesai**.
4. Login lagi sebagai pasien: di *Janji temu saya* muncul **Beri ulasan**; di profil dokter formulir muncul. Kirim, ubah, hapus.
5. Pasien lain yang belum pernah berobat ke dokter itu tetap hanya bisa melihat. Admin melihat tombol "Hapus (admin)" di tiap ulasan.

Tes otomatis: `cd services/appointment-service && npm test` (Node 20+, tanpa database). Tes memakai model tiruan di memori dan memeriksa aturan hak ulasan (tanpa janji, janji menunggu/disetujui, ditolak/dibatalkan/tidak hadir, dokter lain, pasien lain), validasi, penyamaran nama, satu ulasan per dokter, dan hak admin.
**Belum teruji:** query SQL di `review.model.js` terhadap MySQL sungguhan (lingkungan pengembangan tidak punya MySQL). Tampilan sudah dicoba di browser (desktop, tablet, HP) dengan server tiruan yang menjalankan controller asli. Jika ada galat SQL saat pertama jalan, lihat log `[appointment]` dan periksa `review.model.js`.

### Catatan untuk pengembang/AI berikutnya

- Jangan memindahkan aturan hak ulasan ke frontend saja; sumber kebenarannya `checkEligibility` di controller.
- Menambah aspek penilaian: tambah kolom di migration baru (jangan ubah migration lama), `validateReview`, `shapeStats`, `CATEGORIES` di `services/reviews.js`, dan kolom agregasi di `review.model.js`. Daftar `VISIT_TYPES` ada di dua tempat (backend `utils/reviews.js` dan frontend `services/reviews.js`) dan harus sama.
- `updated_at` tidak diperbarui otomatis oleh MySQL; `upsert` mengisinya manual (dipakai untuk label "diubah").
- Kolom `author_name` menyimpan nama lengkap saat menulis; penyamaran dilakukan saat dikirim ke publik.

## Riwayat perubahan

| Tanggal | Perubahan |
|---|---|
| 2026-12-16 | **Profil dokter dan ulasan.** Halaman `/dokter/:id`, rating 3 aspek + komentar yang hanya bisa ditulis pasien yang pernah berobat (janji selesai), panel booking dengan kalender, rating di kartu dokter, tombol "Beri ulasan", moderasi admin, tabel `reviews`, rute `/api/reviews` di gateway, `REVIEW_ELIGIBLE_STATUSES`, 13 tes. Detail di bagian "Profil dokter dan ulasan". |
