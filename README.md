# Absensi IRMA

Aplikasi web untuk mengelola absensi dan kegiatan ekstrakurikuler **Ikatan Remaja Masjid (IRMA)** SMK Negeri 4 Tasikmalaya.

## Deskripsi

Absensi IRMA adalah aplikasi berbasis web yang dipakai petugas untuk mencatat kehadiran siswa, mengelola data siswa dan akun, merencanakan serta mendokumentasikan kegiatan kumpulan, dan menghasilkan laporan. Data disimpan di Supabase, tetapi aplikasi tetap bisa dipakai saat koneksi terputus: perubahan disimpan lebih dulu di perangkat, lalu dikirim otomatis ketika jaringan kembali online.

Tampilannya dioptimalkan untuk handphone. Pada layar sempit, navigasi berubah menjadi tab bar bawah yang tetap berada di posisinya, memakai empat menu utama dan satu tombol **Lainnya** berupa dropdown ke atas, tanpa geser kiri-kanan.

## Tujuan

- Memudahkan petugas mencatat kehadiran siswa dengan cepat, termasuk saat sinyal tidak stabil.
- Menyatukan data siswa, absensi, kegiatan, dan akun petugas dalam satu aplikasi.
- Menghasilkan rekap kehadiran dan program kerja yang rapi serta siap dibagikan.
- Memberikan gambaran menyeluruh tentang kondisi ekstrakurikuler melalui dashboard.
- Memberikan pengalaman pakai yang nyaman di handphone maupun laptop.

## Fitur

### Autentikasi dan akses
- Login memakai akun petugas melalui Supabase Auth.
- Sesi tetap aktif saat offline selama pengguna pernah login minimal sekali saat online.
- Setiap halaman petugas memerlukan login; setelah login pengguna diarahkan ke dashboard.

### Dashboard
- Ringkasan jumlah siswa, absensi, kehadiran, kegiatan, dan petugas.
- Siswa paling rajin untuk jenjang **XI** dan **X** pada seluruh periode.
- Aktivitas terbaru berupa nama siswa dan kelasnya berikut status kehadirannya, serta kegiatan yang baru dicatat; tanggal ditampilkan ringkas tanpa cap waktu ISO.
- Akses cepat menuju kelola siswa, input absensi, input kegiatan, dan export laporan.

### Data siswa dan absensi
- Manajemen data siswa: tambah, ubah, dan hapus.
- Input absensi harian beserta status kehadiran.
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
   | `SUPABASE_URL` | `https://shbagbqrcmzqxdjcacsz.supabase.co` (sama seperti `SUPABASE_URL` di `assets/js/supabase-client.js`) |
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
- Indikator status jaringan dan jumlah perubahan yang masih menunggu disinkronkan.

### Struktur organisasi dan akses bersama
- Halaman **Struktur** berisi input jabatan wajib: Ketua IRMA, Wakil Ketua IRMA, Sekretaris, Bendahara, Dakwah dan Pendidikan, Media, Seni, dan Koordinator. Pengurus bisa diedit atau dihapus.
- Data struktur, siswa, absensi, dan kegiatan bersifat bersama: akun petugas mana pun yang login melihat data yang sama, bukan mulai dari nol.
- Halaman **Akun** menampilkan akun yang sedang dipakai lengkap dengan nama, email login, dan keterangan sesi yang tersimpan di perangkat.
- Setiap akun punya role: **Admin** (1) atau **Pengurus** (2). Akun pertama yang memakai aplikasi menjadi admin; admin bisa mengubah role akun lain.
- Daftar akun petugas tersaji sebagai tabel di laptop dan kartu di handphone, lengkap dengan kolom role serta tombol **Edit** dan **Hapus**.
- Pengurus boleh mengedit pengurus lain, tetapi tidak bisa menghapus akun; tombol **Tambah Akun** dan **Hapus** hanya aktif untuk admin.
- Tombol **Tambah Akun** menambah login baru lewat Supabase Auth dan menyimpan nama, email, serta role-nya sebagai profil.
- Setiap login petugas dicatat waktunya. **Riwayat Login Petugas** (Hari Ini, Jam Ini, atau Semua Waktu) hanya tampil untuk **Admin**; SQL opsional untuk menyimpan catatan ini bersama di Supabase ada di folder `sql/`.
- Panel **Status Login Petugas** khusus **Admin** memantau siapa saja petugas yang sedang membuka aplikasi secara **realtime** dari dua HP atau perangkat lain lewat Supabase Presence: **titik hijau** berarti sedang login, dan saat petugas logout titiknya **berubah menjadi merah** ("Sudah logout") tanpa menghilang. Indikator titik hijau/merah juga tampil pada **Daftar Akun Petugas** (tabel maupun kartu), dengan tambahan fallback catatan login terbaru 10 menit jika Realtime tidak aktif.
- Akun yang dihapus admin benar-benar hilang: profil di `tabel_users`, login di Supabase Auth, dan salinan lokalnya ikut dihapus permanen.

### Dokumen
- Halaman **Dokumen** cukup mengunggah berkas; nama dokumen diambil dari nama berkas tersebut.
- Daftar dokumen bersifat bersama untuk seluruh akun petugas, bisa dicari, berkasnya bisa diedit langsung lewat aksi **Edit**, diunduh kembali, dan dihapus.
- Berkas disimpan di Supabase Storage; SQL untuk menyiapkan tabel dan bucket ada di folder `sql/` dan sengaja tidak dicantumkan di sini.

### Tampilan
- Semua tanggal memakai urutan tanggal-bulan-tahun dalam bahasa Indonesia, misalnya `17 November 2026`; tanggal mentah `2026-11-17` dan cap waktu ISO tidak ditampilkan.
- Logo masjid pada halaman login dan header seluruh halaman memakai `assets/img/logo.png`; ikon tab (favicon) dan penanda status memakai `assets/img/favicon.png`, menggantikan emoji masjid dan bola dunia.
- Setiap tombol di seluruh halaman memberikan animasi umpan balik (tekan + kilau) tepat pada elemen tombol saat diklik.
- Responsif di layar handphone; teks panjang dibungkus dan lebar elemen dibatasi agar tidak keluar layar.
- Perapian UX mobile di seluruh halaman: ukuran huruf seragam, kolom isian 16px (mencegah zoom otomatis di iOS), tombol dan menu sentuh minimal 44px, kartu daftar yang lega, modal tampil sebagai panel bawah, serta tabel rekap yang tetap terbaca.
- Tab bar bawah berisi **Dashboard**, **Siswa**, **Kegiatan**, **Export**, dan tombol **Lainnya** (Akun, Input Absensi, Rekap, Struktur, Dokumen, Logout).
- Dropdown **Lainnya** muncul ke atas, ditutup dengan klik di luar atau tombol `Escape`, dan tinggi tab bar ditambah agar mudah disentuh.

## Teknologi yang dipakai

- HTML, CSS, dan JavaScript murni tanpa framework serta tanpa proses build.
- Tailwind CSS melalui CDN pada sebagian halaman; gaya tambahan ada di `assets/css/style.css`.
- Supabase JS v2 untuk autentikasi dan database.
- SheetJS (XLSX) untuk mengekspor laporan ke Excel.
- Node.js test runner bawaan untuk pengujian otomatis.

## Daftar halaman

| Halaman | File | Fungsi utama |
| --- | --- | --- |
| Login | `index.html` | Masuk sebagai petugas |
| Dashboard | `dashboard.html` | Ringkasan data dan akses cepat |
| Siswa | `siswa.html` | Kelola data siswa |
| Input Absensi | `tambah.html` | Catat kehadiran harian |
| Rekap | `rekap.html` | Lihat rekap absensi |
| Kegiatan | `kegiatan.html` | Input, kelola, dan export kegiatan |
| Export | `export.html` | Laporan dan unduh Excel bulanan |
| Akun | `users.html` | Profil dan akun petugas |
| Struktur | `struktur.html` | Input dan kelola struktur organisasi |
| Dokumen | `dokumen.html` | Unggah, ganti nama, dan unduh dokumen |

## Jenjang yang dipakai

Rekap dan statistik memakai jenjang **XI** dan **X**. Fungsi pencocokan kelas membedakan secara tepat antara `X`, `XI`, dan `XII` sehingga data kelas XI tidak ikut terhitung sebagai kelas X.

## Catatan

- Konfigurasi URL dan kunci Supabase berada di `assets/js/supabase-client.js`.
- Tabel yang dipakai: `tabel_siswa`, `tabel_absensi`, `tabel_kegiatan`, dan `tabel_users`.
- File `Agent.md`, `TASKS.md`, folder `sql/`, dan folder `doks/` sengaja tidak disertakan dalam repository dan sudah dicegah oleh `.gitignore`.
- Riwayat perubahan tercatat di [CHANGELOG.md](CHANGELOG.md).
