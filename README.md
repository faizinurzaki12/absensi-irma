# Absensi IRMA

Aplikasi web untuk mengelola absensi dan kegiatan ekstrakurikuler **Ikatan Remaja Masjid (IRMA)** SMK Negeri 4 Tasikmalaya.

## Deskripsi

Absensi IRMA adalah aplikasi berbasis web yang dipakai petugas untuk mencatat kehadiran siswa, mengelola data siswa dan akun, merencanakan serta mendokumentasikan kegiatan kumpulan, dan menghasilkan laporan. Data disimpan di Supabase, tetapi aplikasi tetap bisa dipakai saat koneksi terputus: perubahan disimpan lebih dulu di perangkat, lalu dikirim otomatis ketika jaringan kembali online.

Sejak versi 2.0.0, aplikasi berjalan di atas **Bun + Vue 3 + Vue Router** dengan Vite sebagai bundler dan server produksi `Bun.serve`. Kredensial Supabase tidak lagi ditanam di kode sumber, melainkan dibaca dari berkas `.env` lokal.

Tampilannya dioptimalkan untuk handphone. Pada layar sempit, navigasi berubah menjadi tab bar bawah yang tetap berada di posisinya, memakai lima menu utama (**Dashboard**, **Siswa**, **Input Absensi**, **Kegiatan**, **Export**) dan satu tombol **Lainnya** berupa dropdown ke atas, tanpa geser kiri-kanan. Seluruh sembilan halaman petugas memiliki entri menu.

## Tujuan

- Memudahkan petugas mencatat kehadiran siswa dengan cepat, termasuk saat sinyal tidak stabil.
- Menyatukan data siswa, absensi, kegiatan, dan akun petugas dalam satu aplikasi.
- Menghasilkan rekap kehadiran dan program kerja yang rapi serta siap dibagikan.
- Memberikan gambaran menyeluruh tentang kondisi ekstrakurikuler melalui dashboard.
- Memberikan pengalaman pakai yang nyaman di handphone maupun laptop.

## Menjalankan aplikasi

1. Pastikan **Bun** sudah terpasang, lalu jalankan `bun install`.
2. Salin `.env.example` menjadi `.env` dan isi:
   - `VITE_SUPABASE_URL`: URL proyek Supabase.
   - `VITE_SUPABASE_ANON_KEY`: anon public key dari Supabase Dashboard → **Project Settings → API → Project API keys**.
   - `PORT` (opsional, bawaan `3000`).
3. Pengembangan: `bun run dev`.
4. Produksi: `bun run build` lalu `bun run start` (melayani folder `dist/` dengan SPA fallback lewat `server.js`).
5. Pengujian otomatis: `bun test`.

Berkas `.env` sengaja diabaikan git agar kunci Supabase tidak pernah ikut terunggah.

## Fitur

### Autentikasi dan akses
- Login memakai akun petugas melalui Supabase Auth; kartu login bawaan tanpa catatan "login pertama wajib online", hanya **lebarnya** yang dibedakan (`max-w-sm` / 384 px di handphone, `max-w-lg` / 512 px di desktop) dan selalu di tengah, sementara tinggi serta jaraknya tetap seperti card bawaan; di bawah form ditampilkan nomor versi **major.minor** (misalnya `Versi 2.10`).
- Sesi tetap aktif saat offline selama pengguna pernah login minimal sekali saat online.
- Setiap halaman petugas memerlukan login lewat guard router; setelah login pengguna diarahkan ke dashboard.

### Dashboard
- Ringkasan jumlah siswa, absensi, kehadiran, kegiatan, dan petugas.
- Siswa paling rajin untuk jenjang **XI** dan **X** pada seluruh periode.
- Aktivitas terbaru berupa nama siswa dan kelasnya berikut status kehadirannya, serta kegiatan yang baru dicatat; tanggal ditampilkan ringkas tanpa cap waktu ISO.
- Akses cepat menuju kelola siswa, input absensi, input kegiatan, dan export laporan.

### Data siswa dan absensi
- Manajemen data siswa: tambah, ubah, dan hapus.
- Input absensi harian beserta status kehadiran, memakai **combobox siswa** yang bisa dicari berdasarkan nama atau kelas serta mendukung navigasi papan ketik (ArrowUp/ArrowDown/Enter/Escape).
- Rekap absensi yang tetap memakai tabel di laptop maupun handphone; di handphone tabel diperkecil agar semua kolom tetap terlihat.
- Pencarian rekap berdasarkan tanggal, nama siswa, kelas, atau status kehadiran; beberapa kata kunci bisa digabung.

### Kegiatan kumpulan IRMA
- Input kegiatan berisi judul kumpulan, tanggal kegiatan, dan isi kegiatan.
- Daftar kegiatan diurutkan dari tanggal terbaru, tampil sebagai tabel di laptop dan kartu di handphone.
- Pencarian kegiatan berdasarkan judul, tanggal, atau isi kegiatan; export dokumen tetap memakai seluruh rekap, bukan hanya hasil pencarian.
- Aksi **Lihat**, **Edit**, dan **Hapus** melalui modal; modal hapus juga menyediakan tombol **Export Dokumen** untuk seluruh rekap kegiatan.
- Ekspor rekap ke dokumen `.doc` yang kompatibel dengan Microsoft Word maupun Google Dokumen.
- Salin format ke Google Dokumen langsung dari aplikasi.
- Format dokumen mengikuti struktur awal **PROKER IRMA 2024**: pendahuluan, tujuan, sasaran, indikator keberhasilan, BAB II perencanaan berisi tabel rekap kegiatan per bulan, dan BAB III penutup.
- Tombol kirim langsung dinonaktifkan dan menampilkan spinner serta teks "Tunggu bentar...." saat pengiriman berlangsung.

### Laporan dan ekspor
- Filter bulan dan tahun statistik.
- Kartu statistik dan siswa paling rajin untuk kelas **XI** dan **X** sesuai periode yang dipilih.
- Halaman **Export** menyediakan dua tombol terpisah: **Download Data Siswa** (sheet "Data Siswa", kolom `Nama` dan `Kelas` tanpa ID, diurutkan dari kelas X sampai XII) dan **Download Data Absensi** (sheet "Rekap Absensi", rekap seluruh bulan dengan kolom `Nama`, `Kelas`, `Keterangan`, serta `Tanggal dan hari`).
- Filter bulan dan tahun statistik tetap dipakai untuk ringkasan halaman; unduhan data absensi berisi seluruh rekap absensi agar lengkap per bulan.

### Backup bulanan otomatis ke Google Drive
- Backup **berjalan otomatis tanpa klik unduh** lewat Google Apps Script setiap **tanggal 1 pukul 01.00 WIB**. File Excel **`Absen-NamaBulan-Tahun.xlsx`** (misalnya `Absen-Desember-2026.xlsx`, kolom `Nama`, `Kelas`, `Keterangan`, `Tanggal dan hari`) langsung masuk ke folder Google Drive yang sudah disiapkan.
- Halaman **Export** dan **Dashboard** hanya menampilkan **catatan** bahwa backup otomatis berjalan tiap bulan; tidak ada lagi tombol unduh backup manual.

#### Cara mengisi Script Properties (sekali saja)
1. Buka `https://script.google.com` → **New project**, lalu tempel skrip dari folder lokal `apps-script/backup_absen.gs` (file `.gs` sengaja **tidak diunggah ke GitHub**).
2. Klik ikon **Project Settings** (roda gigi) → **Script Properties** → **Add script property**. Isi kolom **Property** dan **Value** sebagai berikut:

   | Property | Value |
   | --- | --- |
   | `SUPABASE_URL` | sama seperti `VITE_SUPABASE_URL` di `.env` |
   | `SUPABASE_KEY` | **anon public key** dari Supabase Dashboard → **Project Settings → API → Project API keys** (bila RLS menolak, pakai `service_role`); jangan membagikan kunci ini |
   | `FOLDER_ID` | `1nS7WqpzWy1jPIVQbDX4Df1yFyII_7llq` |

   `SUPABASE_URL` dan `FOLDER_ID` juga sudah menjadi nilai bawaan di skrip, jadi bila ingin ringkas cukup isi `SUPABASE_KEY` saja.
3. **Cara mendapatkan `FOLDER_ID` dari link folder:**
   `https://drive.google.com/drive/folders/1nS7WqpzWy1jPIVQbDX4Df1yFyII_7llq?hl=ID` → ambil teks setelah `/folders/` sampai sebelum `?`, yaitu **`1nS7WqpzWy1jPIVQbDX4Df1yFyII_7llq`**.
4. Di **Project Settings**, set **Time zone** ke `Asia/Jakarta`, lalu jalankan fungsi `pasangTriggerBulanan()` sekali untuk memasang jadwal otomatis. Jalankan `backupAbsenBulanan()` bila ingin uji coba sekarang.

### Offline dan sinkronisasi
- Setiap perubahan langsung tersimpan di `localStorage` dan tampil seketika di layar.
- Antrean sinkronisasi mengirim perubahan ke Supabase saat koneksi kembali online.
- ID sementara pada data yang dibuat offline diganti otomatis dengan ID dari server, termasuk perbaikan referensi antartdata.
- Indikator status jaringan, jumlah perubahan yang masih menunggu disinkronkan, dan notifikasi saat sinkronisasi berhasil/gagal.

### Struktur organisasi dan akses bersama
- Halaman **Struktur** berisi input jabatan wajib: Ketua IRMA, Wakil Ketua IRMA, Sekretaris, Bendahara, Dakwah dan Pendidikan, Media, Seni, dan Koordinator. Pengurus bisa diedit atau dihapus.
- Data struktur, siswa, absensi, dan kegiatan bersifat bersama: akun petugas mana pun yang login melihat data yang sama, bukan mulai dari nol.
- Halaman **Akun** menampilkan akun yang sedang dipakai lengkap dengan nama, email login, dan keterangan sesi yang tersimpan di perangkat.
- Setiap akun punya role: **Admin** (1) atau **Pengurus** (2). Akun pertama yang memakai aplikasi menjadi admin; admin bisa mengubah role akun lain.
- Daftar akun petugas tersaji sebagai tabel di laptop dan kartu di handphone, lengkap dengan kolom role serta tombol **Edit** dan **Hapus**.
- Pengurus boleh mengedit pengurus lain, tetapi tidak bisa menghapus akun; tombol **Tambah Akun** dan **Hapus** hanya aktif untuk admin.
- Tombol **Tambah Akun** menambah login baru lewat Supabase Auth dan menyimpan nama, email, serta role-nya sebagai profil.
- Setiap login petugas dicatat waktunya. **Riwayat Login Petugas** hanya tampil untuk **Admin** dan memakai filter bawaan **Semua Waktu** (catatan hari kemarin dan sebelumnya tetap tampil), dengan pilihan **Hari Ini** dan **Jam Ini**; SQL opsional untuk menyimpan catatan ini bersama di Supabase ada di folder `sql/`.
- Panel **Status Login Petugas** khusus **Admin** memantau siapa saja petugas yang sedang membuka aplikasi secara **realtime** dari dua HP atau perangkat lain lewat Supabase Presence: **titik hijau** berarti sedang login, dan saat petugas logout titiknya **berubah menjadi merah** ("Sudah logout") tanpa menghilang. Indikator titik hijau/merah juga tampil pada **Daftar Akun Petugas** (tabel maupun kartu), dengan tambahan fallback catatan login terbaru 10 menit jika Realtime tidak aktif.
- Akun yang dihapus admin benar-benar hilang: profil di `tabel_users`, login di Supabase Auth, dan salinan lokalnya ikut dihapus permanen.

### Dokumen
- Halaman **Dokumen** cukup mengunggah berkas; nama dokumen diambil dari nama berkas tersebut.
- Daftar dokumen bersifat bersama untuk seluruh akun petugas, bisa dicari, berkasnya bisa diedit langsung lewat aksi **Edit**, diunduh kembali, dan dihapus.
- Setelah berkas dipilih, **animasi progress ring fill** naik **sekali hingga 100% lalu berhenti** (tidak kembali/berulang) sebagai tanda berkas ditahan di memori; tombol **Unggah Dokumen** aktif setelah progress 100%. Berkas baru dikirim ke Supabase Storage saat tombol diklik, dengan progres naik hingga **100%** lalu ditahan sebentar dengan status **"Selesai 100% — unggah berhasil"** sebelum direset. Alur **Edit** mengikuti pola sama: pilih berkas pengganti → progress sekali ke 100% → klik **Simpan Perubahan** → status **100%** → modal tertutup otomatis. Bila gagal, berkas tetap disimpan di memori dan pesan error ditampilkan untuk dicoba lagi.
- Berkas disimpan di Supabase Storage; SQL untuk menyiapkan tabel dan bucket ada di folder `sql/` dan sengaja tidak dicantumkan di sini.

### Tampilan
- Semua tanggal memakai urutan tanggal-bulan-tahun dalam bahasa Indonesia, misalnya `17 November 2026`; tanggal mentah `2026-11-17` dan cap waktu ISO tidak ditampilkan.
- Logo masjid pada halaman login dan header seluruh halaman memakai `public/img/logo.png` (`/img/logo.png`); ikon tab (favicon) dan penanda status memakai `public/img/favicon.png` (`/img/favicon.png`), menggantikan emoji masjid dan bola dunia.
- Setiap tombol di seluruh halaman memberikan animasi umpan balik (tekan + kilau) tepat pada elemen tombol saat diklik.
- Responsif di layar handphone; teks panjang dibungkus dan lebar elemen dibatasi agar tidak keluar layar.
- Perapian UX mobile di seluruh halaman: ukuran huruf seragam, kolom isian 16px (mencegah zoom otomatis di iOS), tombol dan menu sentuh minimal 44px, kartu daftar yang lega, modal tampil sebagai panel bawah, serta tabel rekap yang tetap terbaca.
- Tab bar bawah berisi **Dashboard**, **Siswa**, **Input Absensi**, **Kegiatan**, **Export**, dan tombol **Lainnya** (Akun, Rekap, Struktur, Dokumen, Logout).
- Dropdown **Lainnya** muncul ke atas, ditutup dengan klik di luar atau tombol `Escape`, dan tinggi tab bar ditambah agar mudah disentuh.
- Saat data masih dimuat, seluruh halaman menampilkan **animasi skeleton shimmer** sebagai placeholder.

## Teknologi yang dipakai

- **Bun** sebagai runtime, package manager, server produksi (`Bun.serve`), dan test runner (`bun test`).
- **Vue 3** + **Vue Router 4** untuk seluruh halaman dan navigasi; **Vite 6** + `@vitejs/plugin-vue` untuk pengembangan dan build.
- **Tailwind CSS lewat CDN** (`https://cdn.tailwindcss.com`) di `index.html` dan CSS tambahan (skeleton shimmer, progress ring, combobox, penyesuaian mobile) di `src/styles/style.css`.
- **Supabase JS v2** untuk autentikasi, database, Storage, Realtime, dan Presence; URL serta anon key dibaca dari `.env` (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`).
- **SheetJS (XLSX)** untuk mengekspor laporan ke Excel.
- Logika murni dipisahkan di `src/scripts/*.js` sebagai modul ESM agar tetap teruji langsung dengan `bun test`.

### Struktur folder

| Folder / berkas | Isi |
| --- | --- |
| `src/views/` | 10 halaman Vue (Login, Dashboard, Siswa, Input Absensi, Rekap, Kegiatan, Export, Akun, Struktur, Dokumen) |
| `src/components/` | Header/tab bar, status jaringan, info antrean, notifikasi sinkron, skeleton shimmer, progress ring |
| `src/router/index.js` | Daftar route dan guard autentikasi |
| `src/composables/useAplikasi.js` | State bersama (sesi, koneksi, antrean, status Presence) |
| `src/scripts/` | Logika bisnis, klien Supabase, cache offline, dan utilitas ESM |
| `src/styles/style.css` | Gaya global dan penyesuaian mobile |
| `public/img/` | Logo dan favicon |
| `tests/` | Pengujian otomatis (`bun test`) |
| `server.js` | Server produksi Bun untuk `dist/` |

## Daftar halaman

| Halaman | Route | File | Fungsi utama |
| --- | --- | --- | --- |
| Login | `/` | `src/views/LoginView.vue` | Masuk sebagai petugas |
| Dashboard | `/dashboard` | `src/views/DashboardView.vue` | Ringkasan data dan akses cepat |
| Siswa | `/siswa` | `src/views/SiswaView.vue` | Kelola data siswa |
| Input Absensi | `/tambah` | `src/views/TambahAbsensiView.vue` | Catat kehadiran harian |
| Rekap | `/rekap` | `src/views/RekapView.vue` | Lihat rekap absensi |
| Kegiatan | `/kegiatan` | `src/views/KegiatanView.vue` | Input, kelola, dan export kegiatan |
| Export | `/export` | `src/views/ExportView.vue` | Laporan dan unduh Excel bulanan |
| Akun | `/users` | `src/views/UsersView.vue` | Profil, akun petugas, status login, riwayat login |
| Struktur | `/struktur` | `src/views/StrukturView.vue` | Input dan kelola struktur organisasi |
| Dokumen | `/dokumen` | `src/views/DokumenView.vue` | Unggah, edit berkas, dan unduh dokumen |

## Jenjang yang dipakai

Rekap dan statistik memakai jenjang **XI** dan **X**. Fungsi pencocokan kelas membedakan secara tepat antara `X`, `XI`, dan `XII` sehingga data kelas XI tidak ikut terhitung sebagai kelas X.

## Catatan

- Konfigurasi URL dan kunci Supabase berada di `.env` (`VITE_SUPABASE_URL` dan `VITE_SUPABASE_ANON_KEY`); contoh ada di `.env.example`.
- Tabel yang dipakai: `tabel_siswa`, `tabel_absensi`, `tabel_kegiatan`, dan `tabel_users`.
- File `Agent.md`, `TASKS.md`, folder `sql/`, folder `doks/`, dan folder `apps-script/` sengaja tidak disertakan dalam repository dan sudah dicegah oleh `.gitignore`.
- Badge bawaan Netlify ("Powered by Netlify") disembunyikan lewat aturan CSS global di `src/styles/style.css` tanpa mengubah layout.
- Riwayat perubahan tercatat di [CHANGELOG.md](CHANGELOG.md).
