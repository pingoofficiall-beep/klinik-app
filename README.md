# Klinik Sehat: Aplikasi Janji Temu Dokter

![Node.js](https://img.shields.io/badge/Node.js-20%2B-339933?logo=node.js&logoColor=white)
![React](https://img.shields.io/badge/React-Vite-61DAFB?logo=react&logoColor=black)
![Express](https://img.shields.io/badge/Express-microservices-000000?logo=express&logoColor=white)
![MySQL](https://img.shields.io/badge/MySQL-8.0-4479A1?logo=mysql&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-Compose-2496ED?logo=docker&logoColor=white)
![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)

Proyek portofolio: aplikasi web untuk klinik, tempat pasien memilih dokter, melihat jam praktik yang kosong, lalu mengirim permintaan janji temu. Admin menyetujui atau menolak permintaan, dan pasien dikabari lewat email atau WhatsApp. Backend dibangun sebagai **arsitektur microservice** (4 service Express, masing-masing dengan database MySQL sendiri) di belakang gateway Nginx, dan seluruhnya bisa dijalankan dengan satu perintah Docker.

![Halaman Beranda dan daftar dokter](docs/screenshot-beranda-dokter.png)

## Fitur

**Pasien**
- Daftar, masuk, dan lengkapi profil (umur dan IMT dihitung otomatis)
- Cari dokter berdasarkan spesialisasi, lihat profil, jadwal, rating, dan ulasan
- Pilih tanggal dan jam dari kalender, lalu kirim permintaan janji temu
- Beri rating dan ulasan setelah benar-benar berobat ke dokter tersebut

**Admin**
- Dashboard ringkasan: kartu angka, grafik janji temu 14 hari, komposisi status
- Setujui atau tolak permintaan, kelola janji temu, data pasien, dokter, jadwal, dan cuti
- Unggah foto dokter, atur konten situs, moderasi ulasan

**Dokter**
- Lihat jadwal dan pasien harian, termasuk peringatan alergi

**Pemberitahuan**
- Email dan WhatsApp pada setiap tahap janji temu (diterima, disetujui, ditolak, dibatalkan)

## Tampilan panel admin

Dashboard admin menampilkan ringkasan janji temu: kartu angka, grafik 14 hari, komposisi status, permintaan yang perlu keputusan, jadwal hari ini, dan dokter dengan janji terbanyak. Menu samping mengarah ke pengelolaan permintaan, janji temu, data pasien, dokter dan jadwal, WhatsApp, dan pengaturan situs.

![Dashboard admin](docs/screenshot-admin.png)

## Alur janji temu

```
Pasien kirim permintaan ──► pending ──► Admin menghubungi dokter
                                          ├─ bersedia ──► confirmed ──► completed / no_show
                                          └─ tidak ─────► rejected (jam dilepas)
```

## Arsitektur

```mermaid
flowchart LR
  B[Browser] --> FE["frontend-web<br/>React + Vite"]
  FE -->|/api| GW["gateway<br/>Nginx"]
  GW --> AUTH["auth-service"]
  GW --> CLINIC["clinic-service"]
  GW --> APPT["appointment-service"]
  GW --> NOTIF["notification-service"]
  APPT --> CLINIC
  APPT --> AUTH
  APPT --> NOTIF
  AUTH --> D1[(auth_db)]
  CLINIC --> D2[(clinic_db)]
  APPT --> D3[(appointment_db)]
  NOTIF --> D4[(notification_db)]
```

| Service | Tugas |
|---|---|
| `auth-service` | Registrasi, login (JWT), profil pasien, akun dokter dan admin |
| `clinic-service` | Spesialisasi, dokter, jadwal, cuti, foto, pengaturan situs |
| `appointment-service` | Booking, jam kosong, antrean, statistik, ulasan |
| `notification-service` | Pengiriman email dan WhatsApp |

## Teknologi

- **Frontend:** React 18, React Router, Vite
- **Backend:** Node.js, Express, Knex, JWT, bcryptjs
- **Database:** MySQL 8 (satu database per service)
- **Lainnya:** Nginx (API gateway), Docker Compose, Multer + Sharp (olah foto), Nodemailer (email)

## Sorotan teknis

- **Microservice dengan database terpisah:** tidak ada query lintas database; antar service berkomunikasi lewat HTTP dengan kunci internal.
- **Anti double booking:** jam yang sudah diminta langsung ditahan, dan permintaan yang ditolak melepaskannya kembali.
- **Aturan bisnis di server:** hak menulis ulasan (hanya pasien dengan kunjungan selesai) ditegakkan di backend, bukan hanya disembunyikan di tampilan.
- **Privasi pasien:** keluhan dan data medis tidak tampil di halaman publik, nama di ulasan disamarkan, dan WhatsApp hanya dikirim ke pasien yang memberi persetujuan.
- **Unggah foto aman:** isi file diperiksa, diproses ulang menjadi WebP tanpa metadata, dan disimpan dengan nama acak.
- **Migration otomatis:** tabel dibuat dan diperbarui lewat Knex migration saat service menyala.
- **Tes otomatis:** aturan ulasan diuji dengan runner bawaan Node (`npm test`, tanpa database).

## Menjalankan secara lokal

Butuh [Docker](https://www.docker.com/).

```bash
cp .env.example .env
docker compose up --build
```

Buka **http://localhost:5173**. Login admin lewat `/staf` dengan `admin@klinik.local` / `Admin12345` (nilai bawaan dari `.env.example`, hanya untuk percobaan lokal). Data contoh berupa spesialisasi dan tiga dokter dibuat otomatis.

Email dan WhatsApp berjalan dalam mode simulasi: pesan dicetak di log (`docker compose logs notification-service`) dan tidak terkirim sungguhan.

## Rencana pengembangan

- Pengingat otomatis sebelum jadwal (cron atau queue)
- Refresh token dan reset password lewat email
- Ekspor laporan CSV
- Tes otomatis untuk service selain ulasan, dan dokumentasi API (Swagger)

## Lisensi

Dirilis di bawah [Lisensi MIT](LICENSE).
