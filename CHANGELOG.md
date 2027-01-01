# CHANGELOG

> Versi terbaru ditampilkan di atas; rilis awal 1.0.0 berada di bagian paling bawah.

## Versi 2.11.0 - 1 Januari 2027
- Perbaikan: badge bawaan Netlify (**"Powered by Netlify"**) disembunyikan lewat aturan CSS global di bagian paling bawah `src/styles/style.css` (di-import dari `src/main.js`), menargetkan `iframe#nl-badge-frame` dan `iframe[src*="netlify"]` dengan `display: none !important;`, `visibility: hidden !important;`, dan `pointer-events: none !important;`. Struktur komponen, layout, dan konfigurasi Tailwind tidak diubah.
- Pengujian: pengujian otomatis ditambah menjadi **104 test** (`bun test`); `bun run build` berhasil dan aturan tersebut ikut terkompilasi ke `dist/assets/*.css`.

## Versi 2.10.0 - 30 Desember 2026
- Perbaikan: yang dimaksud **lebar = width**, bukan tinggi/height. Semua perubahan tinggi dan jarak vertikal dari versi 2.9.0 pada halaman Login dikembalikan ke bentuk card bawaan (padding `p-5 sm:p-8`, jarak `mb-6`, `space-y-4`, logo `w-16 h-16`, judul `text-xl`, tombol `py-2.5`, versi `mt-3`, serta jarak luar `px-4 py-6`), dan **hanya lebar kartu** yang dibedakan: `max-w-sm` (384 px) di mobile serta `md:max-w-lg` (512 px) di desktop, tetap di tengah lewat `mx-auto` dan CSS `.kartu-login`.
- Pengujian: pengujian ditegaskan agar tidak ada perubahan tinggi yang tersisa; seluruh **103 test** (`bun test`) lulus dan `bun run build` tetap berhasil.

## Versi 2.9.0 - 30 Desember 2026
- Perbaikan: ukuran **card Login** kini dibedakan antara mobile dan desktop. Di handphone tetap memakai lebar `max-w-sm` (384 px) dengan padding `p-5 sm:p-8`; pada desktop (`md`, ≥ 768 px) kartu diperlebar ke `max-w-lg` (512 px) dengan padding `md:p-10`, jarak antar elemen dan ukuran logo/judul/tombol yang lebih lega, serta tetap berada tepat di tengah lewat `mx-auto` dan `flex items-center justify-center` (jarak luar `md:px-8 md:py-10`).
- Pengujian: pengujian halaman login disesuaikan dan diperluas menjadi **103 test** (`bun test`); `bun run build` tetap berhasil.

## Versi 2.8.0 - 30 Desember 2026
- Perbaikan: lebar kartu **Login** dikunci pada ukuran kemarin (`max-w-sm` / 384 px) lewat kelas `.kartu-login` di `src/styles/style.css` yang diterapkan pada `src/views/LoginView.vue`, agar lebarnya tetap konsisten dengan bentuk card bawaan walaupun CDN Tailwind belum termuat.
- Perbaikan: pengujian git kini membedakan `.env` (dilarang terlacak) dari `.env.example` (contoh konfigurasi yang sengaja di-commit), sehingga `bun test` tetap lulus setelah perubahan di-commit.
- Pengujian: seluruh **102 test** (`bun test`) lulus dan `bun run build` tetap berhasil.

## Versi 2.7.0 - 30 Desember 2026
- Perbaikan: layout kartu **Login** dikembalikan ke bentuk card bawaan semula (`max-w-sm`, `rounded-2xl shadow-xl border-t-4 border-emerald-600`, logo bulat `w-16 h-16`, input `rounded-lg`, label `font-medium mb-1`, dan nomor versi `text-xs text-gray-400 text-center mt-3`), **tanpa** mengembalikan teks "Login pertama wajib online".
- Pengujian: pengujian halaman login disesuaikan dengan bentuk card bawaan tanpa teks tersebut; seluruh **102 test** (`bun test`) lulus dan `bun run build` tetap berhasil.

## Versi 2.6.0 - 30 Desember 2026
- Perubahan: kalimat **"Login pertama wajib online. Setelah itu, sesi tetap aktif walau offline."** dihapus dari halaman Login.
- Perbaikan: halaman **Login** (`src/views/LoginView.vue`) dirapikan menyeluruh — kartu dengan pinggiran dan hierarki yang konsisten, logo dan judul yang seimbang di layar handphone maupun desktop, label serta kolom email/password yang seragam (`rounded-xl`, `min-h-[46px]`, fokus hijau, placeholder abu-abu, nonaktif saat memuat), pesan error dengan `role="alert"` dan `aria-describedby`, tombol dengan `aria-busy`, serta nomor versi yang dipisah garis tipis di bagian bawah kartu.
- Pengujian: seluruh pengujian otomatis diperbarui dan diperluas menjadi **102 test** (`bun test`); `bun run build` tetap berhasil.

## Versi 2.5.0 - 30 Desember 2026
- Perbaikan: animasi progress ring saat **berkas dipilih** sekarang naik **sekali sampai 100% lalu berhenti di 100%** (sekitar 0,9 detik), tidak lagi kembali ke angka awal dan mengulang terus-menerus. Status berubah dari `Menyiapkan berkas... %` menjadi `N berkas siap diunggah 100%` dengan ring penuh, dan tombol **Unggah Dokumen** baru aktif setelah mencapai 100%.
- Perbaikan: alur **Edit Dokumen** mengikuti perilaku yang sama (`Menyiapkan berkas... %` → `... siap disimpan 100%`, tombol **Simpan Perubahan** aktif setelah 100%), tanpa animasi bolak-balik.
- Perbaikan: setelah tombol unggah ditekan, progres unggah tetap naik sekali ke **100%**, ditampilkan sebagai **"Selesai 100% — unggah berhasil"** sebelum direset; tidak ada pengulangan progress saat berkas masih ditahan di memori.
- Pengujian: seluruh pengujian otomatis diperbarui dan diperluas menjadi **101 test** (`bun test`); `bun run build` tetap berhasil.

## Versi 2.4.0 - 30 Desember 2026
- Perbaikan: progress unggah kini **benar-benar terlihat sampai 100%** sebelum panel direset. Setelah berkas tersimpan, progress ring berhenti di **100%** dengan status **"Selesai 100% — unggah berhasil"** beserta jumlah dokumen yang tersimpan dan tombol **"Selesai 100% ✓"** selama kurang lebih 1,8 detik, baru kembali ke kondisi awal agar petugas jelas mengetahui unggahnya selesai.
- Perbaikan UX: tahapan unggah dibedakan dengan jelas — **siap di memori** (ring berputar, belum terkirim), **mengunggah** (persentase bertahap + nama berkas, tombol dinonaktifkan dan `aria-busy`), **selesai 100%** (ring penuh tanpa animasi berulang + `role="status"`), serta **gagal** (berkas tetap ditahan, pesan error dan tombol coba lagi). Progres minimum ditampilkan sekitar 0,7 detik agar unggah cepat tetap terlihat naik hingga 100%.
- Perbaikan UX: alur **Edit Dokumen** mengikuti pola sama, termasuk progress **100%** dan pesan sukses di dalam modal sebelum modal tertutup otomatis, pesan kesalahan yang tampil di dalam modal (tidak lagi tersembunyi di balik overlay), serta tombol **Batal** yang dinonaktifkan saat proses berjalan.
- Pengujian: seluruh pengujian otomatis diperbarui dan diperluas menjadi **100 test** (`bun test`); `bun run build` tetap berhasil.

## Versi 2.3.0 - 30 Desember 2026
- Perbaikan: unggah **Dokumen** tidak lagi berjalan otomatis saat berkas dipilih. Begitu petugas memilih satu atau beberapa berkas, **animasi progress ring fill** langsung tampil sebagai tanda berkas ditahan di memori (tanpa dikirim ke server), disertai jumlah dan nama berkas; pengiriman baru dimulai saat tombol **Unggah Dokumen** diklik, dengan progres menuju 100%.
- Perbaikan: alur **Edit Dokumen** mengikuti pola yang sama — berkas pengganti ditahan di memori dengan animasi progress ring fill, lalu diunggah saat tombol **Simpan Perubahan** diklik. Timer animasi dibersihkan saat unggah dimulai maupun saat komponen ditutup.
- Pengujian: seluruh pengujian otomatis diperbarui dan diperluas menjadi **99 test** (`bun test`); `bun run build` tetap berhasil.

## Versi 2.2.0 - 30 Desember 2026
- Fitur: di bawah form **Login** kini ditampilkan nomor versi aplikasi yang diambil otomatis dari `package.json` dengan format **major.minor** saja (misalnya `Versi 2.2`), tanpa nomor patch.
- Perbaikan: unggah **Dokumen** kini dimulai segera setelah petugas memilih berkas pada input file; **progress ring fill** dengan persentase dan nama berkas muncul langsung di bawah kolom berkas, bukan baru saat tombol ditekan. Perbaikan ini sekaligus membetulkan pengambilan banyak berkas (`Array.from(event.target.files)`) yang sebelumnya membuat unggah tidak berjalan; tombol **Unggah Dokumen** tetap tersedia untuk mengulang bila unggah gagal, dan alur **Edit** berkas juga langsung memakai progress ring setelah berkas pengganti dipilih.
- Perbaikan: **Riwayat Login Petugas** kini memakai filter bawaan **Semua Waktu**, sehingga catatan login hari kemarin dan hari-hari sebelumnya tetap tampil (filter **Hari Ini** dan **Jam Ini** tetap tersedia bila diperlukan).
- Pengujian: seluruh pengujian otomatis diperbarui dan diperluas menjadi **98 test** (`bun test`); `bun run build` tetap berhasil.

## Versi 2.1.0 - 30 Desember 2026
- Perubahan: styling beralih memakai **Tailwind CSS lewat CDN** (`https://cdn.tailwindcss.com`) di `index.html` agar pengembangan lebih praktis; paket `tailwindcss`, `postcss`, `autoprefixer` serta `tailwind.config.js` dan `postcss.config.js` tidak lagi dipakai, dan direktif `@tailwind` dihapus dari `src/styles/style.css`.
- Fitur: **animasi skeleton shimmer** (`@keyframes skeletonShimmer`) ditambahkan lewat komponen `src/components/SkeletonShimmer.vue` dan dipasang pada seluruh halaman yang memuat data (Dashboard, Siswa, Input Absensi, Rekap, Kegiatan, Export, Akun, Struktur, Dokumen) sehingga tampilan tidak kosong saat data masih dimuat.
- Fitur: halaman **Dokumen** kini menampilkan **animasi progress ring fill** (`src/components/ProgressRing.vue` + `@keyframes progressRingFill`) dengan persentase dan nama berkas saat unggah maupun saat mengganti berkas, lalu selesai di 100% setelah tersimpan.
- Fitur: halaman **Input Absensi** kini memakai **combobox siswa** yang bisa dicari berdasarkan nama atau kelas, mendukung navigasi papan ketik (ArrowUp/ArrowDown/Enter/Escape), dan menyediakan tautan langsung ke menu **Siswa** bila belum ada data siswa.
- Perbaikan: **Input Absensi** sekarang ikut dalam menu utama/tab bar bawah bersama Dashboard, Siswa, Kegiatan, dan Export; seluruh sembilan halaman petugas dipastikan memiliki entri menu di header (dropdown **Lainnya** berisi Akun, Rekap, Struktur, Dokumen, dan Logout), serta tab bar disesuaikan agar lima menu utama tetap muat di layar handphone.
- Pengujian: seluruh pengujian otomatis diperbarui dan diperluas menjadi **96 test** (`bun test`) untuk cakupan CDN, skeleton shimmer, progress ring, combobox, dan kelengkapan menu; `bun run build` tetap berhasil.

## Versi 2.0.0 - 29 Desember 2026
- Migrasi besar: aplikasi dipindahkan dari halaman HTML/JS murni ke **Bun + Vue 3 + Vue Router 4** dengan **Vite 6** sebagai bundler dan `server.js` (`Bun.serve`) untuk melayani build produksi beserta SPA fallback. Seluruh 10 halaman kini berupa komponen Vue di `src/views/`, header/tab bar terpusat di `src/components/AppHeader.vue`, dan state bersama (sesi, koneksi, antrean sinkron, Presence) di `src/composables/useAplikasi.js`.
- Keamanan: URL dan anon key Supabase tidak lagi hardcode di kode sumber, melainkan dibaca dari `.env` (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`) dengan contoh di `.env.example`; `.env` dimasukkan ke `.gitignore`.
- Structure: logika murni dipisah sebagai modul ESM di `src/scripts/` dan klien Supabase diinjeksi lewat `pasangKlien()` sehingga tidak ada lagi global `window.supabase` maupun `window.LaporanLogic`; Tailwind CSS 3 dipasang lokal lewat PostCSS tanpa CDN; aset logo dan favicon dipindah ke `public/img/`.
- Pengujian: seluruh pengujian otomatis dimigrasi ke `bun test` dan mengacu ke modul serta komponen Vue baru tanpa mengurangi cakupan fitur lama.
- Dokumentasi: `README.md` diperbarui untuk stack Bun + Vue, cara menjalankan, struktur folder, dan konfigurasi `.env`; seluruh fitur lama tetap dipertahankan (offline-first + antrean sinkron, Presence realtime dengan titik hijau/merah saat logout, backup otomatis Apps Script, export Excel, format tanggal Indonesia, dan tampilan desktop/mobile).

## Versi 1.32.0 - 25 Desember 2026
- Perubahan: pada halaman **Akun**, titik **hijau** petugas yang sedang login kini **berubah menjadi merah** ("Sudah logout") secara realtime saat akun tersebut logout, bukan menghilang dari daftar. Panel **Status Login Petugas** serta **Daftar Akun Petugas** (tabel desktop dan kartu handphone) menampilkan titik hijau/merah dan keterangan statusnya; `assets/js/presensi-aktif.js` menyimpan riwayat kehadiran terakhir agar perubahan warna titik langsung tersinkron ke admin.

## Versi 1.31.0 - 25 Desember 2026
- Perubahan: halaman **Export** dan **Dashboard** tidak lagi menampilkan tombol/pilihan unduh backup manual; keduanya hanya memuat **catatan backup otomatis bulanan** (tanggal 1 pukul 01.00 WIB langsung ke folder Google Drive) beserta tautan ke folder tujuan.
- Penyesuaian: skrip Apps Script lokal kini memakai nilai bawaan `SUPABASE_URL` dan `FOLDER_ID` (`1nS7WqpzWy1jPIVQbDX4Df1yFyII_7llq`), sehingga cukup mengisi `SUPABASE_KEY` di **Project Settings → Script Properties**. `README.md` memuat tabel Property/Value, cara mengambil ID dari URL folder Drive, dan lokasi kunci Supabase.

## Versi 1.30.0 - 25 Desember 2026
- Dokumentasi: panduan **backup otomatis ke Google Drive memakai Google Apps Script** ditambahkan di `README.md`. Skripnya berjalan terjadwal setiap tanggal 1 pukul 01.00 WIB, mengambil data absensi bulan sebelumnya dari Supabase, dan menyimpan file `Absen-NamaBulan-Tahun.xlsx` langsung ke folder Drive pilihan dengan konfigurasi di Script Properties.
- Privasi: folder `apps-script/` dan berkas `.gs` sengaja dimasukkan ke `.gitignore` agar **App Script tidak pernah diunggah ke GitHub**; skrip hanya disimpan lokal / di akun Google Apps Script pemilik.

## Versi 1.29.0 - 25 Desember 2026
- Fitur: **Backup Bulanan** di halaman Export dengan pengingat otomatis setiap tanggal 1 (juga muncul di dashboard). Pilih bulan lalu klik **Unduh Backup Excel** untuk menghasilkan file `Absen-NamaBulan-Tahun.xlsx` berisi rekap absensi bulan tersebut, lalu simpan ke folder Google Drive milik sendiri; status "Sudah diunduh" dicatat per perangkat agar tidak lupa. Panduan lengkap penyimpanan ke Google Drive (HP, Google Drive for Desktop, dan opsi Google Apps Script terjadwal) ada di `README.md`.
- Fitur: halaman **Akun** kini menampilkan panel **Petugas Sedang Login** khusus **Admin** secara realtime lewat Supabase Presence, sehingga dua HP dengan akun berbeda terpantau langsung (nama, email, dan waktu login), dilengkapi fallback 10 menit dari catatan login bila Realtime tidak aktif; kehadiran dihentikan saat logout.
- Perubahan: seluruh logo masjid (halaman login dan header semua halaman) diganti dengan `assets/img/logo.png`, favicon serta ikon status jaringan memakai `assets/img/favicon.png`, menggantikan emoji masjid dan bola dunia.

## Versi 1.28.0 - 25 Desember 2026
- Perubahan: unduhan **Data Siswa** kini diekspor tanpa kolom ID, memakai kolom `Nama` dan `Kelas`, serta diurutkan dari kelas X sampai XII (lalu nama).
- Perubahan: unduhan **Data Absensi** kini mengekspor rekap seluruh bulan (bukan rekap perhitungan per bulan yang dipilih) dengan format kolom `Nama`, `Kelas`, `Keterangan`, dan `Tanggal dan hari` (contoh tanggal: `Senin, 17 November 2026`).

## Versi 1.27.0 - 24 Desember 2026
- Perapian UX tampilan mobile di seluruh halaman: judul, deskripsi, lencana status, dan jarak kartu diseragamkan; kolom isian memakai ukuran 16px agar Safari iOS tidak melakukan zoom otomatis saat fokus; tombol utama serta item tab bar diperbesar minimal 44px agar mudah disentuh.
- Perapian kartu daftar di halaman Siswa, Struktur, Dokumen, Akun, dan Riwayat Login serta kartu rekap di halaman Export: isi teks dibungkus rapi, tombol aksi tidak saling mendesak, dan tabel Rekap Absensi tetap terbaca di layar sempit dengan tombol aksi yang lebih mudah disentuh.
- Modal di halaman berbasis Tailwind kini tampil sebagai panel bawah (bottom sheet) dengan dukungan area aman perangkat; kartu kelima pada ringkasan dashboard mengisi baris penuh dan menu Logout dibedakan warnanya di dropdown tab bar.

## Versi 1.26.0 - 24 Desember 2026
- Perbaikan: error `Laporan.bangunSheetSiswa is not a function` saat menekan **Download Data Siswa** sudah diperbaiki dengan mengekspor fungsi `bangunSheetSiswa` (serta `pecahTanggal` dan `susunTanggal`) dari `assets/js/laporan-logic.js` ke `window.LaporanLogic`.
- Fitur: semua tombol di seluruh halaman kini memberikan animasi umpan balik tepat pada elemen tombolnya sendiri saat diklik (efek tekan + kilau) lewat `assets/js/button-feedback.js` dan gaya di `assets/css/style.css`.
- Fitur: halaman **Akun** kini memiliki panel **Riwayat Login Petugas** khusus **Admin** (tersembunyi untuk role Pengurus), dengan filter **Hari Ini**, **Jam Ini**, dan **Semua Waktu**, tampil sebagai tabel di laptop dan kartu di handphone. Waktu login dicatat otomatis saat petugas login atau membuka halaman, ditampilkan dalam format Indonesia `tanggal bulan tahun, jam.menit`; catatan tersimpan di perangkat dan opsional tersinkron ke Supabase lewat `tabel_login_log` (SQL manual tersedia di folder `sql/`).

## Versi 1.25.0 - 18 Desember 2026
- Perbaikan: error tambah akun `email rate limit exceeded` / `429 Too Many Requests` sekarang ditangani dengan pesan yang jelas. Pesan menjelaskan bahwa batas kirim email Supabase tercapai dan memberi solusi: tunggu beberapa menit, matikan konfirmasi email untuk akun internal (Authentication > Providers > Email > Confirm email), atau buat akun lewat Dashboard Supabase > Authentication > Users > Add user.

## Versi 1.24.0 - 18 Desember 2026
- Perbaikan: tambah akun sekarang memakai klien Supabase sementara (`persistSession: false`) sehingga proses `signUp` tidak menimpa/merusak sesi admin yang sedang login. Ini memperbaiki masalah admin tiba-tiba tertendang ke halaman login setelah menambah akun lalu refresh.
- Perbaikan: pesan error `Signups not allowed` dibuat lebih jelas agar admin memastikan opsi **Allow new users to sign up** sudah diaktifkan dan disimpan pada proyek Supabase yang sama dengan aplikasi.

## Versi 1.23.0 - 18 Desember 2026
- Perbaikan: saat tambah akun gagal dengan pesan Supabase `Signups not allowed for this instance`, aplikasi sekarang menampilkan penjelasan yang jelas bahwa pendaftaran akun baru sedang dimatikan di Supabase dan perlu mengaktifkan opsi **Allow new users to sign up** di Dashboard Supabase (Authentication > Providers > Email).
- Perbaikan: pesan error tambah akun juga lebih jelas untuk kasus email yang sudah terdaftar.

## Versi 1.22.0 - 18 Desember 2026
- Fitur: halaman **Export** sekarang memiliki dua tombol terpisah: **Download Data Siswa** (mengunduh file Excel berisi daftar lengkap siswa) dan **Download Data Absensi** (mengunduh file Excel berisi rekap kehadiran bulanan sesuai bulan yang dipilih).
- Perbaikan: kedua tombol export mengikuti status koneksi (non-aktif saat offline) dan menampilkan pesan sukses setelah file berhasil diunduh.

## Versi 1.21.0 - 18 Desember 2026
- Perbaikan: tombol **Unggah Dokumen** sekarang diam saat halaman dibuka (tidak lagi menampilkan spinner sebelum diklik). Spinner hanya muncul setelah tombol diklik, tombol menjadi non-aktif selama proses, lalu menampilkan status **"Sudah Tersimpan"** saat unggah selesai.
- Perbaikan: error `Cannot read properties of undefined (reading 'user')` pada unggah dokumen diperbaiki dengan menghindari bentrok nama variabel sesi (`data`) dengan data file di dalam loop, serta memvalidasi `session.user` sebelum dipakai.
- Perbaikan: alur edit/ganti berkas dokumen juga memakai validasi sesi yang sama agar lebih aman.

## Versi 1.20.0 - 18 Desember 2026
- Perbaikan: error "Cannot read properties of undefined (reading 'user')" pada unggah dokumen sudah diperbaiki dengan menambahkan validasi `data.session.user` sebelum mengakses `.id`.
- Perbaikan: tampilan tombol unggah sekarang lebih stabil: diam dulu kalau belum diklik, berubah menjadi disabled setelah diklik, lalu menampilkan spinner "Sudah Tersimpan" setelah unggah sukses.
- Perbaikan: flow unggah multipfile tetap memastikan sesi login valid sebelum memulai unggah setiap file.

## Versi 1.19.0 - 17 Desember 2026
- Perbaikan: tombol **Unggah Dokumen** kini menampilkan animasi spinner saat diklik, lalu setelah sukses beralih teks menjadi **"Sudah Tersimpan"** tanpa menghilangkan spinner sepenuhnya, memberikan umpan balik visual bahwa proses selesai.
- Fitur: halaman **Dokumen** sekarang menerima banyak file sekaligus melalui input `<input type="file" multiple>`. Pengguna bisa mengunggah 1 file saja atau lebih dari 1 file per kali klik, tanpa perlu klik berulang kali.
- Perbaikan: validasi dilakukan untuk setiap file yang dipilih; jika ada yang gagal, proses dihentikan dan pesan error ditampilkan, sedangkan file yang berhasil akan tetap diunggah sebelum dihentikan.

## Versi 1.18.0 - 17 Desember 2026
- Perbaikan: tombol **Unggah Dokumen** di halaman **Dokumen** sekarang non-aktif (disabled) dan menampilkan spinner setelah diklik sekali, sehingga pengguna tidak boleh klik ganda selama proses unggah berlangsung.
- Perbaikan: tombol **Masuk Sekarang** di halaman **Login** menampilkan spinner animasi dan teks "Sedang login..." selama proses autentikasi berlangsung; setelah selesai spinner hilang dan tombol kembali normal.
- Perbaikan: both tombol memastikan UI tetap konsisten dan mencegah pengiriman form berulang (double submission).

## Versi 1.17.0 - 17 Desember 2026
- Fitur: halaman **Export** kini menghasilkan file Excel dengan **dua sheet**: "Kehadiran Bulanan" (bersama data kehadiran per bulan) dan "Data Siswa" (daftar lengkap semua siswa beserta kelasnya, termasuk siswa tanpa catatan absensi).
- Perbaikan: data siswa di sheet Kehadiran Bulanan tetap muncul sebagai kolom pertama (nama_siswa, kelas) sebelum kolom kehadiran per bulan.
- Perbaikan: sheet Data Siswa mencakup seluruh record dari `tabel_siswa`, memungkinkan pengguna melihat daftar lengkap walau belum absen di bulan tersebut.
- Perbaikan: menambahkan 1 pengujian otomatis sehingga total menjadi 79 pengujian.

## Versi 1.16.0 - 17 Desember 2026
- Perbaikan: session login tidak langsung hilang saat logout; halaman login sekarang memeriksa penanda logout baru saja dilakukan dan langsung menuju "/" bukan "/dashboard".
- Perbaikan: fungsi logout baru menandai sessionStorage, menghapus seluruh kunci sesi Supabase lokal, lalu arahkan ke root.
- Perbaikan: flow redirect jika sudah login di halaman index tetap bekerja untuk kasus normal; logout ekstra memaksa ke root agar tidak "membengkok" ke dashboard.

## Versi 1.15.0 - 17 Desember 2026
- Fitur: akun kini punya role **Admin** (1) dan **Pengurus** (2); akun pertama menjadi admin dan admin bisa mengubah role akun lain lewat modal **Edit**.
- Fitur: hanya admin yang melihat tombol **Tambah Akun** dan **Hapus**; pengurus tetap bisa mengedit pengurus lain, tetapi tidak bisa mengedit atau menghapus admin.
- Fitur: penghapusan akun kini benar-benar permanen—profil, akun login di Supabase Auth, dan salinan lokal ikut dihapus lewat fungsi RPC `hapus_akun`.
- Perbaikan: cache lokal memakai `dbDeleteHard` sehingga baris yang dihapus tidak lagi disimpan dengan penanda `_deleted`.
- Perbaikan: menambahkan 1 pengujian otomatis sehingga total menjadi 78 pengujian.

## Versi 1.14.0 - 17 Desember 2026
- Fitur: halaman **Akun** kini menampilkan daftar akun petugas sebagai tabel di laptop dan kartu di handphone, lengkap dengan tombol **Edit** dan **Hapus**.
- Fitur: ditambahkan tombol **Tambah Akun** untuk membuat login baru lewat Supabase Auth sekaligus menyimpan nama dan email petugas.
- Fitur: panel sesi login menampilkan nama, email login, dan keterangan akun yang sedang dipakai beserta avatar inisialnya.
- Perbaikan: akun yang sedang login tidak bisa dihapus dari daftar; penghapusan hanya menghapus profil di aplikasi dan dijelaskan di halaman serta README.
- Perbaikan: menambahkan 2 pengujian otomatis sehingga total menjadi 77 pengujian.

## Versi 1.13.0 - 17 Desember 2026
- Perbaikan: form unggah dokumen kini menumpuk input berkas di atas tombol **Unggah Dokumen** pada semua ukuran layar.
- Perbaikan: input file diberi gaya khusus—border putus-putus hijau, latar lembut, tombol pemilih berkas yang seragam, serta ukuran lebih ringkas di handphone.
- Perbaikan: input file pada modal **Edit** memakai gaya yang sama agar konsisten.
- Perbaikan: menambahkan 2 pengujian otomatis sehingga total menjadi 75 pengujian.

## Versi 1.12.0 - 17 Desember 2026
- Perbaikan: halaman **Dokumen** disederhanakan menjadi cukup mengunggah berkas; kolom nama dihapus dan nama dokumen diambil dari nama berkas.
- Fitur: aksi **Edit** pada dokumen kini mengganti isi berkasnya langsung, termasuk membersihkan berkas lama dari Storage.
- Fitur: menambahkan pencarian dokumen berdasarkan nama, nama berkas, jenis, atau ekstensi; beberapa kata kunci harus semuanya cocok.
- Perbaikan: kolom pencarian dokumen mengikuti pola pencarian siswa dan rekap agar rapi serta tidak offset di handphone.
- Perbaikan: menambahkan 2 pengujian otomatis sehingga total menjadi 73 pengujian.

## Versi 1.11.0 - 17 Desember 2026
- Fitur: halaman Struktur kini menyediakan aksi **Edit** dan **Hapus** pengurus, lengkap dengan tombol **Batal Edit**.
- Fitur: empat jabatan Sekbid diganti menjadi Dakwah dan Pendidikan, Media, Seni, dan Koordinator.
- Fitur: menambahkan halaman **Dokumen** untuk mengunggah, melihat daftar, mengganti nama, mengunduh, dan menghapus berkas yang dipakai bersama oleh seluruh akun petugas.
- Fitur: menambahkan menu **Dokumen** pada navbar seluruh halaman petugas; di handphone menu ini masuk ke dropdown **Lainnya**.
- Fitur: menambahkan kolom pencarian nama dan kelas pada halaman **Siswa**.
- Perbaikan: tabel dokumen, kartu dokumen, dan kolom pencarian siswa ditata agar tidak offset serta nyaman dipakai di handphone.
- Perbaikan: SQL untuk tabel dan bucket Storage dokumen disimpan di folder `sql/` dan sengaja tidak dicantumkan di README.
- Perbaikan: menambahkan 9 pengujian otomatis sehingga total menjadi 71 pengujian.

## Versi 1.10.0 - 17 Desember 2026
- Fitur: menambahkan halaman **Struktur Organisasi IRMA** dengan input wajib Ketua IRMA, Wakil Ketua IRMA, Sekretaris, Bendahara, dan empat Sekbid/kepengurusan bidang.
- Fitur: struktur organisasi menampilkan tabel di laptop dan kartu di handphone, dengan jumlah jabatan terisi.
- Fitur: menambahkan menu **Struktur** pada navbar seluruh halaman petugas, termasuk tab bar bawah di handphone.
- Fitur: halaman **Akun** kini menampilkan total akun petugas yang terdaftar.
- Perbaikan: data siswa, absensi, kegiatan, dan struktur dapat diakses bersama oleh semua akun yang login, sehingga akun baru tidak melihat data kosong.
- Perbaikan: SQL di `sql/update2_struktur_organisasi.sql` menyesuaikan Row Level Security agar data bersama tetap aman untuk peran `authenticated`; profil akun tetap hanya bisa diubah oleh pemiliknya.
- Dokumentasi: README menjelaskan fitur struktur organisasi, akses bersama, total akun, dan tabel yang dipakai; contoh SQL, struktur proyek, dan bagian pengujian sengaja tidak dicantumkan.
- Perbaikan: menambahkan 7 pengujian otomatis sehingga total menjadi 62 pengujian.
- Perbaikan: CHANGELOG kini diurutkan dari versi terbaru ke tertua dan spasi antar entri diseragamkan.

## Versi 1.9.0 - 18 November 2026
- Perbaikan: semua tanggal yang tampil di aplikasi kini memakai urutan tanggal-bulan-tahun bahasa Indonesia, misalnya `17 November 2026`, termasuk tabel Rekap Absensi, dokumen Proker, dan export Excel.
- Perbaikan: tanggal mentah `2026-11-17` dan cap waktu ISO sudah tidak ditampilkan lagi pada rekap, kegiatan, dashboard, maupun hasil unduhan.
- Perbaikan: format tanggal kini menerima baik tanggal mentah maupun cap waktu ISO dan dikonversi ke timezone lokal Indonesia agar tidak bergeser sehari.
- Perbaikan: lebar kolom Tanggal pada export Excel disesuaikan dengan teks tanggal Indonesia.
- Dokumentasi: README diperbarui untuk mencantumkan format tanggal yang seragam.
- Perbaikan: menambahkan 3 pengujian otomatis sehingga total menjadi 55 pengujian.

## Versi 1.8.0 - 18 November 2026
- Fitur: menambahkan kolom pencarian pada halaman Rekap Absensi untuk mencocokkan tanggal, nama siswa, kelas, dan status kehadiran.
- Fitur: menambahkan kolom pencarian pada halaman Kegiatan untuk mencocokkan judul kumpulan, tanggal (mentah maupun format Indonesia), dan isi kegiatan.
- Fitur: beberapa kata kunci harus semuanya cocok, pencarian tidak membedakan huruf besar/kecil, dan keterangan jumlah hasil ditampilkan di samping kolom pencarian.
- Perbaikan: data lengkap disimpan terpisah dari hasil filter sehingga Export Dokumen tetap berisi seluruh rekap kegiatan dan menghapus kata kunci mengembalikan semua data.
- Perbaikan: kolom pencarian ditata fleksibel berdampingan dengan label dan keterangan di laptop, serta bertumpuk penuh lebar di handphone tanpa membuat elemen offset.
- Dokumentasi: README diperbarui untuk mencantumkan fitur pencarian rekap dan kegiatan.
- Perbaikan: menambahkan 8 pengujian otomatis sehingga total menjadi 52 pengujian.

## Versi 1.7.0 - 18 November 2026
- Perbaikan: tombol "Unduh Dokumen .doc" pada modal kegiatan diganti menjadi "Export Dokumen" untuk seluruh rekapan kegiatan.
- Perbaikan: aksi Hapus kegiatan kini memakai modal konfirmasi, lengkap dengan tombol Export Dokumen untuk seluruh rekap sebelum penghapusan.
- Perbaikan: halaman Rekap Absensi sekarang memakai satu tabel di semua layar; tampilan mobile diperkecil agar seluruh kolom tetap terlihat tanpa kartu terpisah.
- Dokumentasi: README diperbarui untuk mencantumkan modal hapus dan tabel rekap responsif.
- Perbaikan: menambahkan 2 pengujian otomatis sehingga total menjadi 44 pengujian.

## Versi 1.6.0 - 18 November 2026
- Perbaikan: kartu Akses Cepat di dashboard tidak lagi melewati batas karena semua elemen memakai `box-sizing: border-box`.
- Perbaikan: audit layout mobile dan desktop—kartu diberi batas lebar minimum, teks panjang dibungkus, dan tombol akses cepat disesuaikan agar tidak ada elemen yang offset.
- Perbaikan: rekap kegiatan di layar handphone hanya menampilkan kartu, sedangkan layar laptop tetap menampilkan tabel; aturan tampilan ditegaskan untuk kedua rentang layar.
- Perbaikan: aktivitas dashboard tidak lagi menampilkan cap waktu ISO seperti `2026-11-09T12.0`; tanggal kini ringkas ("Hari ini" atau "9 November 2026").
- Perbaikan: aktivitas absensi dashboard kini menampilkan status Hadir atau Tidak Hadir di samping nama siswa dan kelasnya.
- Perbaikan: konversi tanggal ISO memakai timezone lokal Indonesia agar tidak bergeser sehari.
- Dokumentasi: README diperbarui untuk mencantumkan status kehadiran pada aktivitas dashboard.
- Perbaikan: menambahkan 5 pengujian otomatis sehingga total menjadi 42 pengujian.

## Versi 1.5.0 - 18 November 2026
- Dokumentasi: menambahkan README proyek yang berisi judul, deskripsi, tujuan, fitur, teknologi yang dipakai, struktur proyek, daftar halaman, pengujian, dan catatan penting.
- Dokumentasi: README menjelaskan alur kerja offline, fitur kegiatan, ekspor dokumen Proker, dan tab bar responsif sesuai kondisi aplikasi saat ini.
- Perbaikan: menambahkan 1 pengujian otomatis sehingga total menjadi 37 pengujian.

## Versi 1.4.0 - 18 November 2026
- Perbaikan: tab bar handphone tidak lagi bisa digeser kiri-kanan dan tetap berada di bawah halaman (fixed).
- Perbaikan: menu navigasi yang tidak muat dipindahkan ke tombol hamburger "Lainnya" dengan dropdown yang muncul ke atas.
- Perbaikan: rekomendasi tab bar memakai 4 menu utama (Dashboard, Siswa, Kegiatan, Export) dan menu tambahan (Akun, Input Absensi, Rekap, Logout).
- Perbaikan: tinggi tab bar ditambah agar lebih nyaman disentuh.
- Perbaikan: dropdown bisa ditutup dengan klik di luar atau tombol Escape, serta menandai status buka/tutup lewat aria-expanded.
- Perbaikan: menambahkan modul bersama assets/js/navbar.js agar susunan tab bar tidak duplikat di tujuh halaman.
- Perbaikan: seluruh elemen dibuat lebih responsif di handphone dengan membatasi lebar maksimal dan mencegah teks keluar layar.
- Perbaikan: menambahkan 3 pengujian otomatis sehingga total menjadi 36 pengujian.

## Versi 1.3.0 - 18 November 2026
- Perbaikan: navbar di layar handphone kini tampil sebagai tab bar tetap di bagian bawah halaman.
- Perbaikan: menambahkan berkas .gitignore untuk mengabaikan Agent.md, TASKS.md, folder sql, dan folder doks.
- Perbaikan: menghapus pengujian migrasi SQL lama karena folder sql tidak lagi disertakan dalam repository.
- Perbaikan: memastikan Agent.md dan TASKS.md tidak terlacak serta tidak ikut dikirim.
- Perbaikan: menyesuaikan jumlah pengujian otomatis menjadi 33 pengujian.

## Versi 1.2.0 - 18 November 2026
- Perbaikan: navigasi pada seluruh halaman petugas kini tampil dalam satu baris yang bisa digeser di layar handphone.
- Perbaikan: modal detail kegiatan tampil sebagai panel bawah di handphone agar lebih mudah dijangkau.
- Perbaikan: kartu ringkasan dashboard tetap dua kolom dan akses cepat ditata dua kolom pada layar sempit.
- Perbaikan: status koneksi dan tombol export pada halaman kegiatan memakai lebar penuh di handphone.
- Perbaikan: teks nama siswa pada kartu export tidak keluar dari kartu saat namanya panjang.
- Perbaikan: tidak memasukkan Agent.md, TASKS.md, folder doks, dan folder sql ke dalam commit fitur ini.
- Perbaikan: menambahkan 3 pengujian otomatis sehingga total menjadi 32 pengujian.

## Versi 1.1.1 - 17 November 2026
- Perbaikan: mengganti jenjang siswa paling rajin dari kelas XII menjadi kelas XI di halaman export dan dashboard.
- Perbaikan: aktivitas terbaru pada dashboard kini menampilkan nama siswa dan kelasnya saja.
- Perbaikan: tombol Kirim Kegiatan langsung dinonaktifkan dan menampilkan spinner serta teks "Tunggu bentar...." saat pengiriman.
- Perbaikan: redirect setelah login diarahkan ke halaman dashboard.
- Perbaikan: menambahkan 3 pengujian otomatis sehingga total menjadi 29 pengujian.

## Versi 1.1.0 - 17 November 2026
- Feat: menambahkan tombol Export Dokumen pada halaman kegiatan untuk mengunduh rekap Proker IRMA dalam format .doc.
- Feat: menambahkan aksi Lihat, Edit, dan Hapus pada tabel serta kartu kegiatan, lengkap dengan modal detail dan modal edit.
- Feat: menambahkan tombol Export ke Google Dokumen pada modal detail dengan format awal mengikuti PROKER IRMA 2024.docx.
- Feat: menata rekap kehadiran di halaman export menjadi dua kolom kiri dan kanan pada layar besar.
- Feat: mencatat siswa paling rajin kelas XII dan X, baik untuk periode yang difilter maupun seluruh periode.
- Feat: menambahkan halaman Dashboard Overview berisi ringkasan sistem, siswa paling rajin, dan aktivitas terbaru.
- Feat: mengubah export Excel menjadi kolom nama_siswa, kelas, dan kehadiran tiap bulan sesuai filter yang dipilih.
- Feat: menambahkan 12 pengujian otomatis untuk logika dokumen, Excel, dashboard, dan struktur halaman.

## Versi 1.0.0 - 17 November 2026
- Feat: menambahkan halaman input kegiatan kumpulan IRMA dengan field judul kumpulan, tanggal kegiatan, isi kegiatan, dan tombol kirim.
- Feat: menambahkan penyimpanan data kegiatan melalui Supabase dengan dukungan offline memakai antrean sinkronisasi yang sudah ada.
- Feat: menambahkan tampilan rekap kegiatan berupa tabel untuk laptop dan kartu untuk HP.
- Feat: menambahkan menu Kegiatan pada navigasi seluruh halaman petugas.
- Feat: menambahkan migrasi SQL tabel_kegiatan beserta kebijakan Row Level Security.
- Feat: menambahkan 14 pengujian otomatis untuk validasi form, keamanan HTML, format tanggal, urutan data, dan struktur halaman.
