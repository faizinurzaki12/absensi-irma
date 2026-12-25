// ==========================================================
// tests/dokumen.test.js
// Pengujian untuk fitur dokumen, dashboard, export Excel,
// dan perbaikan kelas XI, aktivitas, loading, serta redirect.
// Dijalankan dengan: node --test tests/dokumen.test.js
// ==========================================================

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const Laporan = require("../assets/js/laporan-logic.js");
const Logic = require("../assets/js/kegiatan-logic.js");
const App = require("../assets/js/app.js");
const akarProject = path.join(__dirname, "..");

function bacaFile(relativePath) {
  return fs.readFileSync(path.join(akarProject, relativePath), "utf8");
}

const siswaContoh = [
  { id: 1, nama_siswa: "Budi", kelas: "XII RPL 2" },
  { id: 2, nama_siswa: "Siti", kelas: "X PPLG 1" },
  { id: 3, nama_siswa: "Andi", kelas: "XI TJKT 1" },
];

const absensiContoh = [
  { id: 1, siswa_id: 1, tanggal_kegiatan: "2026-10-05", status_kehadiran: "Hadir" },
  { id: 2, siswa_id: 1, tanggal_kegiatan: "2026-11-05", status_kehadiran: "Hadir" },
  { id: 3, siswa_id: 2, tanggal_kegiatan: "2026-10-05", status_kehadiran: "Hadir" },
  { id: 4, siswa_id: 2, tanggal_kegiatan: "2026-11-05", status_kehadiran: "Hadir" },
  { id: 5, siswa_id: 2, tanggal_kegiatan: "2026-11-06", status_kehadiran: "Hadir" },
  { id: 6, siswa_id: 3, tanggal_kegiatan: "2026-11-05", status_kehadiran: "Hadir" },
  { id: 7, siswa_id: 1, tanggal_kegiatan: "2026-11-07", status_kehadiran: "Alfa" },
  { id: 8, siswa_id: 3, tanggal_kegiatan: "2026-10-05", status_kehadiran: "Hadir" },
  { id: 9, siswa_id: 3, tanggal_kegiatan: "2026-11-08", status_kehadiran: "Hadir" },
  { id: 10, siswa_id: 3, tanggal_kegiatan: "2026-11-09", status_kehadiran: "Alfa" },
];

// ---------- KLASIFIKASI KELAS ----------

test("kelasTermasuk membedakan X, XI, dan XII dengan benar", () => {
  assert.equal(Laporan.kelasTermasuk("X PPLG 1", "X"), true);
  assert.equal(Laporan.kelasTermasuk("XI TJKT 1", "X"), false);
  assert.equal(Laporan.kelasTermasuk("XII RPL 2", "X"), false);
  assert.equal(Laporan.kelasTermasuk("XI TJKT 1", "XI"), true);
  assert.equal(Laporan.kelasTermasuk("XII RPL 2", "XI"), false);
  assert.equal(Laporan.kelasTermasuk("XII RPL 2", "XII"), true);
  assert.equal(Laporan.kelasTermasuk("XI", "XI"), true);
});

test("hitungTerajin hanya menghitung Hadir pada jenjang yang diminta", () => {
  const xi = Laporan.hitungTerajin(absensiContoh, siswaContoh, "XI", "");
  const x = Laporan.hitungTerajin(absensiContoh, siswaContoh, "X", "");
  const xii = Laporan.hitungTerajin(absensiContoh, siswaContoh, "XII", "");

  // Sesuai perbaikan: jenjang pertama yang dipakai dashboard/export adalah XI.
  assert.equal(xi.nama, "Andi");
  assert.equal(xi.total, 3);
  assert.equal(x.nama, "Siti");
  assert.equal(x.total, 3);
  // Pembantu kelas tetap mengenali XII, tetapi tidak dipakai pada antarmuka.
  assert.equal(xii.nama, "Budi");
  assert.equal(xii.total, 2);
});

test("hitungTerajin mengikuti filter bulan yang dipilih", () => {
  const hasil = Laporan.hitungTerajin(absensiContoh, siswaContoh, "XI", "2026-10");
  assert.equal(hasil.nama, "Andi");
  assert.equal(hasil.total, 1);

  const kosong = Laporan.hitungTerajin(absensiContoh, siswaContoh, "XI", "2026-12");
  assert.equal(kosong, null);
});

// ---------- EXCEL BULANAN ----------

test("baris Excel absensi memuat Nama, Kelas, Keterangan, Tanggal dan hari untuk seluruh bulan", () => {
  const baris = Laporan.bangunBarisExcelKehadiran(absensiContoh, siswaContoh, "");
  assert.deepEqual(Object.keys(baris[0]), ["Nama", "Kelas", "Keterangan", "Tanggal dan hari"]);
  // Semua catatan absensi (seluruh bulan) ikut diekspor, termasuk yang Alfa.
  assert.equal(baris.length, 10);
  assert.equal(baris.some((item) => item.Nama === "Budi" && item.Keterangan === "Hadir" && item["Tanggal dan hari"] === "Senin, 5 Oktober 2026"), true);
  assert.equal(baris.some((item) => item.Nama === "Budi" && item.Keterangan === "Alfa" && item["Tanggal dan hari"] === "Sabtu, 7 November 2026"), true);
  assert.equal(baris.some((item) => item["Tanggal dan hari"].includes("Oktober 2026")), true);
  assert.equal(baris.some((item) => item["Tanggal dan hari"].includes("November 2026")), true);
  // Urut terbaru dulu.
  assert.equal(baris[0]["Tanggal dan hari"].includes("November 2026"), true);
});

test("baris Excel absensi bisa difilter bulan dan tetap memakai format Indonesia", () => {
  const baris = Laporan.bangunBarisExcelKehadiran(absensiContoh, siswaContoh, "2026-10");
  assert.equal(baris.length, 3);
  assert.equal(baris.every((item) => item["Tanggal dan hari"].includes("Oktober 2026")), true);
});

// ---------- DOKUMEN PROKER ----------

test("dokumen Proker memakai struktur awal dari contoh PROKER IRMA 2024", () => {
  const html = Laporan.bangunDokumenProker(
    [
      {
        judul_kumpulan: "Pengajian Bulanan",
        tanggal_kegiatan: "2026-11-17",
        isi_kegiatan: "Kajian dan evaluasi anggota",
      },
    ],
    { tahun: 2026 }
  );

  ["PROGRAM KERJA EKSTRAKURIKULER IRMA", "Pendahuluan", "Tujuan", "Sasaran",
    "Indikator Keberhasilan", "BAB II PERENCANAAN", "Rencana Kegiatan",
    "Rencana Anggaran", "BAB III PENUTUP", "November 2026", "Pengajian Bulanan",
    "17 November 2026"
  ].forEach((bagian) => {
    assert.equal(html.includes(bagian), true, bagian + " tidak ada di dokumen");
  });

  assert.equal(html.includes("2026-11-17"), false);
});

test("dokumen Proker aman dari injeksi HTML", () => {
  const html = Laporan.bangunDokumenProker([
    { judul_kumpulan: "<script>alert(1)</script>", tanggal_kegiatan: "2026-11-17", isi_kegiatan: "<b>isi</b>" },
  ]);

  assert.equal(html.includes("<script>alert(1)</script>"), false);
  assert.equal(html.includes("&lt;script&gt;"), true);
  assert.equal(html.includes("<b>isi</b>"), false);
});

// ---------- DASHBOARD ----------

test("ringkasanSistem menghitung total dan aktivitas terbaru", () => {
  const hasil = Laporan.ringkasanSistem({
    siswa: siswaContoh,
    absensi: absensiContoh,
    kegiatan: [{ id: 11, judul_kumpulan: "Raker", created_at: "2026-11-10T00:00:00Z" }],
    users: [{ id: "u1" }],
  });

  assert.equal(hasil.totalSiswa, 3);
  assert.equal(hasil.totalAbsensi, 10);
  assert.equal(hasil.totalHadir, 8);
  assert.equal(hasil.totalKegiatan, 1);
  assert.equal(hasil.totalPetugas, 1);
  assert.ok(hasil.aktivitasTerbaru.length > 0);
  assert.equal(hasil.aktivitasTerbaru[0].label.includes("Raker"), true);
});

test("aktivitas absensi di dashboard hanya berisi nama dan kelas siswa", () => {
  const hasil = Laporan.ringkasanSistem({
    siswa: siswaContoh,
    absensi: absensiContoh,
  });
  const label = hasil.aktivitasTerbaru.map((item) => item.label);

  assert.equal(label.includes("Budi (XII RPL 2)"), true);
  assert.equal(label.includes("Siti (X PPLG 1)"), true);
  assert.equal(label.includes("Andi (XI TJKT 1)"), true);
  assert.equal(label.some((item) => item.startsWith("Absensi ")), false);
  assert.equal(label.some((item) => item.includes("pada 2026-")), false);
});

test("aktivitas absensi menampilkan status dan tanggal tanpa cap waktu ISO", () => {
  const hasil = Laporan.ringkasanSistem({
    siswa: [
      { id: 1, nama_siswa: "Budi", kelas: "XI RPL 1" },
      { id: 2, nama_siswa: "Siti", kelas: "X PPLG 1" },
    ],
    absensi: [
      { siswa_id: 1, status_kehadiran: "Hadir", created_at: "2026-11-09T12:34:56Z" },
      { siswa_id: 2, status_kehadiran: "Sakit", created_at: "2026-11-08T07:00:00Z" },
    ],
    kegiatan: [{ judul_kumpulan: "Raker", created_at: "2026-11-10T00:00:00Z" }],
  });

  const absen = hasil.aktivitasTerbaru.filter((item) => item.status);
  assert.equal(absen.length, 2);

  const budi = absen.find((item) => item.label === "Budi (XI RPL 1)");
  assert.equal(budi.status, "Hadir");
  assert.equal(budi.hadir, true);
  assert.equal(budi.tanggal, "9 November 2026");
  assert.equal(budi.tanggal.includes("T"), false);

  const siti = absen.find((item) => item.label === "Siti (X PPLG 1)");
  assert.equal(siti.status, "Tidak Hadir");
  assert.equal(siti.hadir, false);
  assert.equal(siti.tanggal.includes("T"), false);

  const kegiatan = hasil.aktivitasTerbaru.find((item) => item.label.includes("Raker"));
  assert.equal(kegiatan.status, "");
  assert.equal(kegiatan.tanggal, "10 November 2026");
});

test("tanggal aktivitas hari ini ditampilkan sebagai Hari ini", () => {
  const sekarang = new Date();
  const kunci = [
    sekarang.getFullYear(),
    String(sekarang.getMonth() + 1).padStart(2, "0"),
    String(sekarang.getDate()).padStart(2, "0"),
  ].join("-");

  assert.equal(Laporan.formatTanggalRingkas(kunci + "T12:34:56Z"), "Hari ini");
  assert.equal(Laporan.formatTanggalRingkas("2026-11-09T12:34:56Z"), "9 November 2026");
  assert.equal(Laporan.formatTanggalRingkas("-"), "-");
});

test("konversi tanggal ISO aman untuk timezone Indonesia", () => {
  const { execFileSync } = require("node:child_process");
  const berkasLogika = path.join(akarProject, "assets/js/laporan-logic.js");
  const skrip =
    "var L=require(" + JSON.stringify(berkasLogika) + ");" +
    "process.stdout.write(L.formatTanggalRingkas('2026-11-08T17:30:00Z'));";

  const hasil = execFileSync(process.execPath, ["-e", skrip], {
    cwd: akarProject,
    env: { ...process.env, TZ: "Asia/Jakarta" },
    encoding: "utf8",
  });

  // 17:30 UTC = 00:30 hari berikutnya di Indonesia.
  assert.equal(hasil, "9 November 2026");
});

// ---------- FORMAT TANGGAL ----------

test("formatTanggalIndonesia selalu memakai urutan tanggal bulan tahun", () => {
  assert.equal(Laporan.formatTanggalIndonesia("2026-11-17"), "17 November 2026");
  assert.equal(Laporan.formatTanggalIndonesia("2026-01-05"), "5 Januari 2026");
  assert.equal(Laporan.formatTanggalIndonesia("2026-11-17T00:00:00Z"), "17 November 2026");
  assert.equal(Laporan.formatTanggalIndonesia(""), "-");
  assert.equal(Laporan.formatTanggalIndonesia("tidak valid"), "-");
});

test("formatTanggalRingkas tetap memakai Hari ini hanya untuk hari ini", () => {
  const sekarang = new Date();
  const kunci = [
    sekarang.getFullYear(),
    String(sekarang.getMonth() + 1).padStart(2, "0"),
    String(sekarang.getDate()).padStart(2, "0"),
  ].join("-");

  assert.equal(Laporan.formatTanggalRingkas(kunci), "Hari ini");
  assert.equal(Laporan.formatTanggalRingkas("2026-11-09"), "9 November 2026");
  assert.equal(Laporan.formatTanggalRingkas(""), "-");
});

test("tabel rekap dan export Excel menampilkan tanggal Indonesia", () => {
  const rekap = bacaFile("rekap.html");
  const app = bacaFile("assets/js/app.js");

  assert.equal(rekap.includes("formatTanggalIndonesiaRekap(a.tanggal_kegiatan)"), true);
  assert.equal(rekap.includes('class="px-4 py-3">${a.tanggal_kegiatan}'), false);
  assert.equal(app.includes("Tanggal: formatTanggalIndonesiaRekap(item.tanggal_kegiatan) || \"-\""), true);
});

// ---------- PENCARIAN REKAP ----------

const rekapCariContoh = [
  {
    id: 1,
    tanggal_kegiatan: "2026-11-17",
    status_kehadiran: "Hadir",
    tabel_siswa: { nama_siswa: "Budi", kelas: "XI RPL 1" },
  },
  {
    id: 2,
    tanggal_kegiatan: "2026-11-16",
    status_kehadiran: "Alfa",
    tabel_siswa: { nama_siswa: "Siti", kelas: "X PPLG 1" },
  },
];

test("cariRekapAbsensi mencocokkan tanggal, nama, kelas, dan status", () => {
  const cari = (kata) => App.cariRekapAbsensi(rekapCariContoh, kata).map((item) => item.id);

  assert.deepEqual(cari("2026-11-17"), [1]);
  assert.deepEqual(cari("17 November 2026"), [1]);
  assert.deepEqual(cari("budi"), [1]);
  assert.deepEqual(cari("RPL"), [1]);
  assert.deepEqual(cari("alfa"), [2]);
  assert.deepEqual(cari("HADIR"), [1]);
});

test("cariRekapAbsensi mengharuskan semua kata kunci cocok", () => {
  const hasil = App.cariRekapAbsensi(rekapCariContoh, "Siti Alfa");
  assert.deepEqual(hasil.map((item) => item.id), [2]);

  assert.deepEqual(App.cariRekapAbsensi(rekapCariContoh, "Budi Alfa"), []);
  assert.deepEqual(App.cariRekapAbsensi(rekapCariContoh, "  budi   hadir ").map((item) => item.id), [1]);
});

test("cariRekapAbsensi aman untuk data kosong dan tanpa kata kunci", () => {
  assert.deepEqual(
    App.cariRekapAbsensi(rekapCariContoh, "").map((item) => item.id),
    [1, 2]
  );
  assert.deepEqual(App.cariRekapAbsensi(rekapCariContoh, "   ").map((item) => item.id), [1, 2]);
  assert.deepEqual(App.cariRekapAbsensi(null, "budi"), []);
  assert.deepEqual(App.cariRekapAbsensi([{ id: 3, tanggal_kegiatan: "2026-11-15" }], "budi"), []);
  assert.equal(App.formatTanggalIndonesiaRekap("2026-11-17"), "17 November 2026");
});

test("halaman rekap menghubungkan kolom pencarian ke logika filter", () => {
  const html = bacaFile("rekap.html");
  const css = bacaFile("assets/css/style.css");

  assert.equal(html.includes('id="cari-rekap"'), true);
  assert.equal(html.includes('id="info-pencarian-rekap"'), true);
  assert.equal(html.includes('type="search"'), true);
  assert.equal(html.includes('addEventListener("input", renderRekap)'), true);
  assert.equal(html.includes("cariRekapAbsensi(semuaRekapCache, kata)"), true);
  assert.equal(html.includes("semuaRekapCache = absensi.map"), true);
  assert.equal(css.includes(".kegiatan-cari,\n.rekap-cari,\n.siswa-cari,\n.dokumen-cari {"), true);
  assert.equal(css.includes(".kegiatan-input-cari,\n.rekap-cari input,\n.siswa-cari input,\n.dokumen-cari input {"), true);
});

// ---------- STRUKTUR ANTARMUKA ----------

test("halaman kegiatan memiliki aksi lihat, edit, hapus, dan modal", () => {
  const html = bacaFile("kegiatan.html");
  const baris = Logic.renderTabelKegiatan([{ id: "1", judul_kumpulan: "Judul", tanggal_kegiatan: "2026-11-17", isi_kegiatan: "Isi" }]);

  assert.equal(html.includes('id="modal-lihat"'), true);
  assert.equal(html.includes('id="modal-edit"'), true);
  assert.equal(html.includes('id="tombol-export-dokumen"'), true);
  assert.equal(html.includes('id="tombol-google-docs"'), true);
  assert.equal(html.includes('id="tombol-unduh-doc"'), true);
  assert.equal(baris.includes("data-lihat-kegiatan"), true);
  assert.equal(baris.includes("data-edit-kegiatan"), true);
  assert.equal(baris.includes("data-hapus-kegiatan"), true);
});

test("tombol kirim kegiatan menampilkan spinner dan teks tunggu saat mengirim", () => {
  const html = bacaFile("kegiatan.html");
  const js = bacaFile("assets/js/kegiatan-page.js");
  const css = bacaFile("assets/css/style.css");

  assert.equal(html.includes('id="tombol-kirim"'), true);
  assert.equal(js.includes("aturTombolKirim(true)"), true);
  assert.equal(js.includes("tombol.disabled = true"), true);
  assert.equal(/Tunggu bentar\.\.\.\./i.test(js), true);
  assert.equal(js.includes("kegiatan-spinner"), true);
  assert.equal(js.includes("finally"), true);
  assert.equal(css.includes(".kegiatan-spinner"), true);
});

test("halaman export memakai dua kolom dan terajin XI serta X", () => {
  const html = bacaFile("export.html");
  assert.equal(html.includes("lg:grid-cols-2"), true);
  assert.equal(html.includes('id="top-siswa-xi"'), true);
  assert.equal(html.includes('id="top-siswa-x"'), true);
  assert.equal(html.includes('id="top-siswa-xii"'), false);
  assert.equal(html.includes("TERAJIN KELAS XI"), true);
  assert.equal(html.includes("bangunBarisExcelKehadiran"), true);
});

test("halaman dashboard tersedia dan tautannya ada di semua halaman", () => {
  const dashboard = bacaFile("dashboard.html");
  assert.equal(dashboard.includes('id="angka-siswa"'), true);
  assert.equal(dashboard.includes('id="dashboard-top-xi"'), true);
  assert.equal(dashboard.includes('id="dashboard-top-x"'), true);
  assert.equal(dashboard.includes('id="dashboard-top-xii"'), false);
  assert.equal(dashboard.includes('id="dashboard-aktivitas"'), true);

  ["kegiatan.html", "export.html", "siswa.html", "tambah.html", "rekap.html", "users.html", "struktur.html", "dokumen.html"].forEach((nama) => {
    assert.equal(bacaFile(nama).includes('href="/dashboard"'), true, nama + " belum punya menu Dashboard");
  });
});

test("setelah login pengguna diarahkan ke dashboard", () => {
  const index = bacaFile("index.html");
  const klien = bacaFile("assets/js/supabase-client.js");

  assert.equal(index.includes('window.location.href = "/dashboard"'), true);
  assert.equal(index.includes('window.location.href = "/siswa"'), false);
  assert.equal(klien.includes('window.location.href = "/dashboard"'), true);
  assert.equal(klien.includes('window.location.href = "/siswa"'), false);
});

test("navigasi halaman Tailwind menyiapkan tab bar tanpa scroll horizontal", () => {
  const css = bacaFile("assets/css/style.css");
  const halaman = ["export.html", "siswa.html", "tambah.html", "rekap.html", "users.html", "struktur.html", "dokumen.html"];

  assert.equal(css.includes(".nav-scroll > a"), true);

  halaman.forEach((nama) => {
    const html = bacaFile(nama);
    const tagNav = html.match(/<nav\b[^>]*>/);
    assert.equal(html.includes("nav-scroll min-w-0 whitespace-nowrap"), true, nama + " belum siap memakai tab bar");
    assert.equal(tagNav && tagNav[0].includes("overflow-x-auto"), false, nama + " navbar masih memakai scroll horizontal");
  });
});

test("CSS menata modal dan dashboard untuk layar HP", () => {
  const css = bacaFile("assets/css/style.css");

  assert.equal(css.includes("flex-wrap: nowrap"), true);
  assert.equal(css.includes("align-items: flex-end"), true);
  assert.equal(css.includes("border-radius: 14px 14px 0 0"), true);
  assert.equal(css.includes(".dashboard-grid:not(.dashboard-grid-dua)"), true);
  assert.equal(css.includes("repeat(2, minmax(0, 1fr))"), true);
  assert.equal(css.includes("overflow-wrap: anywhere"), true);
});

test("tampilan aktivitas dashboard memakai penanda status kehadiran", () => {
  const js = bacaFile("assets/js/dashboard-page.js");

  assert.equal(js.includes("dashboard-item-status"), true);
  assert.equal(js.includes("item.status"), true);
  assert.equal(js.includes("item.tanggal"), true);
});

test("layout tidak offset dan rekap kegiatan memakai kartu di HP", () => {
  const css = bacaFile("assets/css/style.css");

  assert.equal(css.includes("box-sizing: border-box"), true);
  assert.equal(css.includes(".dashboard-card {\n  min-width: 0;"), true);
  assert.equal(css.includes(".dashboard-cepat .kegiatan-tombol-export {\n  min-width: 0;"), true);
  assert.equal(css.includes("@media (min-width: 641px)"), true);
  assert.equal(css.includes(".kegiatan-item-atas {\n    flex-wrap: wrap;"), true);

  const kegiatan = bacaFile("kegiatan.html");
  assert.equal(kegiatan.includes('class="kegiatan-tabel-wrap"'), true);
  assert.equal(kegiatan.includes('id="kartu-kegiatan" class="kegiatan-kartu-list"'), true);
});

test("teks rekap panjang tidak keluar dari kartu export", () => {
  const html = bacaFile("export.html");
  assert.equal(html.includes('id="top-siswa-xi" class="text-sm font-bold text-gray-800 break-words"'), true);
  assert.equal(html.includes('id="top-siswa-x-periode" class="text-xs text-gray-500 mt-1 break-words"'), true);
});

test("navbar HP memakai tab bar bawah di seluruh halaman", () => {
  const css = bacaFile("assets/css/style.css");

  assert.equal(css.includes(".kegiatan-nav {"), true);
  assert.equal(css.includes("nav.nav-scroll {"), true);
  assert.equal(css.includes(".halaman-tabbar {"), true);
  assert.equal(css.includes("bottom: 0;"), true);
  assert.equal(css.includes("env(safe-area-inset-bottom)"), true);

  ["export.html", "siswa.html", "tambah.html", "rekap.html", "users.html"].forEach((nama) => {
    assert.equal(bacaFile(nama).includes("halaman-tabbar"), true, nama + " belum memakai tab bar bawah");
  });

  ["kegiatan.html", "dashboard.html"].forEach((nama) => {
    assert.equal(bacaFile(nama).includes('class="halaman-kegiatan"'), true, nama + " belum memakai gaya tab bar");
  });
});

test("file dan folder terlarang diabaikan git", () => {
  const ignore = bacaFile(".gitignore");
  ["Agent.md", "TASKS.md", "sql/", "doks/"].forEach((nama) => {
    assert.equal(ignore.includes(nama), true, nama + " belum ada di .gitignore");
  });

  const { execSync } = require("node:child_process");
  const terlacak = execSync("git ls-files", { cwd: akarProject, encoding: "utf8" })
    .split("\n")
    .filter(Boolean);

  ["Agent.md", "TASKS.md", "sql/", "doks/"].forEach((nama) => {
    assert.equal(
      terlacak.some((item) => item === nama || item.startsWith(nama)),
      false,
      nama + " masih terlacak di git"
    );
  });
});

test("modul navbar.js dimuat di seluruh halaman petugas", () => {
  const halaman = [
    "dashboard.html",
    "kegiatan.html",
    "export.html",
    "siswa.html",
    "tambah.html",
    "rekap.html",
    "users.html",
    "struktur.html",
    "dokumen.html",
  ];

  halaman.forEach((nama) => {
    assert.equal(bacaFile(nama).includes('src="assets/js/navbar.js"'), true, nama + " belum memuat navbar.js");
  });
});

test("tab bar memakai menu utama dan tombol Lainnya tanpa scroll horizontal", () => {
  const js = bacaFile("assets/js/navbar.js");
  const css = bacaFile("assets/css/style.css");

  // Empat menu utama yang selalu terlihat di tab bar.
  assert.equal(js.includes('"Dashboard", "Siswa", "Kegiatan", "Export"'), true);

  // Tombol hamburger dan panel dropdown dibuat saat halaman dimuat.
  assert.equal(js.includes('className = "tabbar-menu"'), true);
  assert.equal(js.includes('className = "tabbar-dropdown"'), true);
  assert.equal(js.includes('setAttribute("aria-expanded"'), true);
  assert.equal(js.includes("Escape"), true);

  // Navbar fixed, tinggi ditambah, dan tidak bisa digeser kiri-kanan.
  assert.equal(css.includes("min-height: 72px"), true);
  assert.equal(css.includes("overflow: visible"), true);
  assert.equal(css.includes(".tabbar-menu-ikon"), true);
  assert.equal(css.includes(".tabbar-dropdown.buka"), true);
  assert.equal(css.includes("bottom: calc(72px + env(safe-area-inset-bottom))"), true);
});

test("semua elemen dibuat responsif untuk tampilan HP", () => {
  const css = bacaFile("assets/css/style.css");

  assert.equal(css.includes("overflow-x: hidden"), true);
  assert.equal(css.includes("overflow-wrap: break-word"), true);
  assert.match(css, /main\s*\{[^}]*max-width:\s*100%/);
  assert.match(css, /input,\s*textarea,\s*select\s*\{[^}]*max-width:\s*100%/);
});

test("modal hapus kegiatan menyediakan export dokumen untuk seluruh rekap", () => {
  const html = bacaFile("kegiatan.html");
  const js = bacaFile("assets/js/kegiatan-page.js");

  assert.equal(html.includes('id="modal-hapus"'), true);
  assert.equal(html.includes('id="hapus-judul"'), true);
  assert.equal(html.includes('id="tombol-export-dokumen-hapus"'), true);
  assert.equal(html.includes('id="tombol-konfirmasi-hapus"'), true);
  assert.equal(html.includes('id="tombol-unduh-doc" class="kegiatan-tombol-export sekunder">Export Dokumen'), true);

  assert.equal(js.includes("modal-hapus"), true);
  assert.equal(js.includes("tombol-export-dokumen-hapus"), true);
  assert.equal(js.includes("unduhDokumenDoc"), true);
  assert.equal(js.includes("window.confirm"), false);
});

test("halaman rekap memakai satu tabel responsif di semua layar", () => {
  const html = bacaFile("rekap.html");
  const css = bacaFile("assets/css/style.css");

  assert.equal(html.includes('class="rekap-tabel w-full text-sm"'), true);
  assert.equal(html.includes("card-tabel-rekap"), false);
  assert.equal(html.includes('class="hidden sm:block overflow-x-auto"'), false);
  assert.equal(html.includes("rekap-status"), true);

  assert.equal(css.includes(".rekap-tabel {"), true);
  assert.equal(css.includes(".rekap-tabel th,\n  .rekap-tabel td {"), true);
  assert.equal(css.includes("padding: 6px 4px;"), true);
});

test("halaman struktur organisasi tersedia dan semua halaman punya menunya", () => {
  const halaman = [
    "dashboard.html",
    "siswa.html",
    "tambah.html",
    "rekap.html",
    "kegiatan.html",
    "export.html",
    "users.html",
    "struktur.html",
    "dokumen.html",
  ];

  halaman.forEach((nama) => {
    assert.equal(bacaFile(nama).includes('href="/struktur"'), true, nama + " belum punya menu Struktur");
  });

  const struktur = bacaFile("struktur.html");
  ["id=\"jabatan\"", "id=\"nama_pengurus\"", "id=\"edit_id\"", "id=\"tabel-struktur\"", "id=\"kartu-struktur\"", "id=\"jumlah-struktur\"", "id=\"tombol-batal-edit\""].forEach((bagian) => {
    assert.equal(struktur.includes(bagian), true, "Struktur tidak punya " + bagian);
  });
  ["isiFormEdit(", "hapusPengurus(", "dataEditStruktur"].forEach((bagian) => {
    assert.equal(struktur.includes(bagian), true, "Struktur belum mendukung edit/hapus: " + bagian);
  });
  const logika = bacaFile("assets/js/struktur-logic.js");
  ["Ketua IRMA", "Wakil Ketua IRMA", "Sekretaris", "Bendahara", "Dakwah dan Pendidikan", "Media", "Seni", "Koordinator"].forEach((jabatan) => {
    assert.equal(logika.includes(jabatan), true, "Logika struktur tidak menyebut " + jabatan);
  });
});

test("semua halaman petugas memiliki menu Dokumen", () => {
  const halaman = [
    "dashboard.html",
    "siswa.html",
    "tambah.html",
    "rekap.html",
    "kegiatan.html",
    "export.html",
    "users.html",
    "struktur.html",
    "dokumen.html",
  ];

  halaman.forEach((nama) => {
    assert.equal(bacaFile(nama).includes('href="/dokumen"'), true, nama + " belum punya menu Dokumen");
  });
});

test("halaman dokumen mendukung unggah, edit berkas, pencarian, dan unduh", () => {
  const html = bacaFile("dokumen.html");

  [
    'id="form-dokumen"',
    'id="file-dokumen"',
    'id="cari-dokumen"',
    'id="info-pencarian-dokumen"',
    'id="tabel-dokumen"',
    'id="kartu-dokumen"',
    'id="modal-edit-dokumen"',
    'id="file-edit"',
    'id="edit_id_dokumen"',
    'id="jumlah-dokumen"',
    'src="assets/js/dokumen-logic.js"',
    'src="assets/js/navbar.js"',
  ].forEach((bagian) => {
    assert.equal(html.includes(bagian), true, "Dokumen tidak punya " + bagian);
  });

  assert.equal(html.includes('id="nama-dokumen"'), false);
  assert.equal(html.includes("simpanRename("), false);
  assert.equal(html.includes("Ganti Nama"), false);

  ["unggahDokumen(", "bukaEdit(", "simpanEdit(", "renderDaftarDokumen(", "hapusDokumen(", "download=", "cariDokumen(", "DokumenLogic.NAMA_BUCKET"].forEach((bagian) => {
    assert.equal(html.includes(bagian), true, "Dokumen belum menyambung " + bagian);
  });

  const css = bacaFile("assets/css/style.css");
  assert.equal(css.includes(".dokumen-tabel {"), true);
  assert.equal(css.includes(".dokumen-aksi {"), true);
  assert.equal(css.includes(".dokumen-cari {"), true);
});

test("form unggah dokumen menumpuk input file di atas tombol", () => {
  const html = bacaFile("dokumen.html");
  const form = html.match(/<form id="form-dokumen"[^>]*>/);

  assert.equal(form && form[0].includes("flex flex-col gap-3"), true);
  assert.equal(form && form[0].includes("sm:grid-cols-2"), false);
  assert.equal(html.indexOf('id="file-dokumen"') < html.indexOf('id="tombol-unggah"'), true);
  assert.equal(html.includes('id="tombol-unggah" class="w-full'), true);
  assert.equal(html.includes('id="file-edit" class="w-full'), true);
});

test("input file memiliki gaya khusus yang responsif", () => {
  const css = bacaFile("assets/css/style.css");

  ['input[type="file"] {', 'input[type="file"]::file-selector-button {', 'input[type="file"]:focus {'].forEach((bagian) => {
    assert.equal(css.includes(bagian), true, "CSS belum menata " + bagian);
  });
  assert.equal(css.includes('input[type="file"] {\n  display: block;\n  width: 100%;'), true);
  assert.equal(css.includes('input[type="file"]::file-selector-button:hover {'), true);
  assert.equal(css.includes('  input[type="file"] {\n    padding: 9px 10px;'), true);
});

test("halaman siswa memiliki kolom pencarian yang responsif", () => {
  const html = bacaFile("siswa.html");

  ["id=\"cari-siswa\"", "id=\"jumlah-siswa\"", "class=\"siswa-cari", "cariSiswa(", "semuaSiswaCache", "renderDaftarSiswa("].forEach((bagian) => {
    assert.equal(html.includes(bagian), true, "Siswa tidak punya " + bagian);
  });

  const app = bacaFile("assets/js/app.js");
  assert.equal(app.includes("function cariSiswa("), true);
  assert.equal(app.includes("cariSiswa: cariSiswa"), true);
});

test("halaman akun menampilkan total akun petugas", () => {
  const html = bacaFile("users.html");
  assert.equal(html.includes('id="total-akun"'), true);
  assert.equal(html.includes('document.getElementById("total-akun").textContent = semuaAkunCache.length'), true);
});

test("halaman akun menampilkan daftar akun, sesi login, dan tombol tambah", () => {
  const html = bacaFile("users.html");

  [
    'id="info-akun-aktif"',
    'id="info-email"',
    'id="avatar-akun"',
    'id="total-akun"',
    'id="tabel-akun"',
    'id="tabel-akun-body"',
    'id="kartu-akun"',
    'id="tombol-tambah-akun"',
    'id="modal-akun"',
    'id="form-akun"',
    'id="akun_id"',
    'id="akun_email"',
    'id="akun_password"',
    'id="akun_nama"',
    'id="akun_role"',
    'id="grup-role"',
    'id="info-peran"',
    'src="assets/js/users-logic.js"',
  ].forEach((bagian) => {
    assert.equal(html.includes(bagian), true, "Akun tidak punya " + bagian);
  });

  [
    "bukaTambahAkun(",
    "bukaModalAkun(",
    "simpanAkun(",
    "hapusAkun(",
    "renderDaftarAkun(",
    "auth.signUp(",
    "persistSession: false",
    "tempClient",
    'dbUpsert("tabel_users"',
    'dbUpdate("tabel_users"',
    'dbDeleteHard("tabel_users"',
    'supabase.rpc("hapus_akun"',
    "UsersLogic.bolehHapus(",
    "UsersLogic.bolehEdit(",
    "UsersLogic.roleValue(",
  ].forEach((bagian) => {
    assert.equal(html.includes(bagian), true, "Akun belum menyambung " + bagian);
  });

  const css = bacaFile("assets/css/style.css");
  assert.equal(css.includes(".akun-tabel {"), true);
  assert.equal(css.includes(".akun-aksi {"), true);
  assert.equal(css.includes(".akun-avatar {"), true);

  const store = bacaFile("assets/js/offline-store.js");
  assert.equal(store.includes("async function dbDeleteHard("), true);
  assert.equal(
    /async function dbDeleteHard\([\s\S]*?_deleted/.test(store),
    false,
    "dbDeleteHard tidak boleh memakai penanda _deleted"
  );
});

test("hapus akun permanen memakai RPC dan membersihkan cache lokal", () => {
  const html = bacaFile("users.html");
  const store = bacaFile("assets/js/offline-store.js");

  assert.equal(html.includes('supabase.rpc("hapus_akun", { target: akun.id })'), true);
  assert.equal(html.includes('await dbDeleteHard("tabel_users", akun.id)'), true);
  assert.equal(html.includes("Akun dan profilnya berhasil dihapus permanen."), true);
  assert.equal(store.includes("const tersisa = cache.filter((r) => String(r.id) !== String(id));"), true);
});

test("logika akun memvalidasi tambah dan edit serta menyiapkan tampilan", () => {
  const Users = require("../assets/js/users-logic.js");

  const tambahKosong = Users.validasiAkun({}, "tambah");
  assert.equal(tambahKosong.valid, false);
  assert.ok(tambahKosong.errors.email);
  assert.ok(tambahKosong.errors.password);
  assert.ok(tambahKosong.errors.nama_petugas);

  const tambah = Users.validasiAkun({
    email: "  Petugas@IRMA.id ",
    password: "rahasia123",
    nama_petugas: "  Umar  ",
  }, "tambah");
  assert.equal(tambah.valid, true);
  assert.equal(tambah.data.email, "petugas@irma.id");
  assert.equal(tambah.data.nama_petugas, "Umar");

  const emailSalah = Users.validasiAkun({ email: "bukan-email", password: "rahasia123", nama_petugas: "Umar" }, "tambah");
  assert.equal(emailSalah.valid, false);
  assert.ok(emailSalah.errors.email);

  const edit = Users.validasiAkun({ id: 5, nama_petugas: "Umar Bin" }, "edit");
  assert.equal(edit.valid, true);
  assert.equal(edit.data.id, "5");

  const daftar = [
    { id: "a", nama_petugas: "Zulfa", email: "zulfa@irma.id" },
    { id: "b", nama_petugas: "Ahmad" },
  ];
  assert.equal(Users.namaTampil(daftar[1]), "Ahmad");
  assert.equal(Users.emailTampil(daftar[1], { id: "b", email: "ahmad@irma.id" }), "ahmad@irma.id");
  assert.equal(Users.emailTampil(daftar[1], null), "-");
  assert.equal(Users.cariAkun(daftar, "b").nama_petugas, "Ahmad");
  assert.equal(Users.cariAkun(daftar, ""), null);
  assert.deepEqual(Users.urutkanAkun(daftar, "b").map((u) => u.id), ["b", "a"]);
  assert.equal(Users.dataBersama(daftar) === daftar, false);
  assert.deepEqual(Users.dataBersama(daftar), daftar);

  const info = Users.infoAkunSaya(daftar, { id: "b", email: "ahmad@irma.id" });
  assert.equal(info.nama, "Ahmad");
  assert.equal(info.email, "ahmad@irma.id");
  assert.equal(Users.inisial("Umar Bin"), "UB");
  assert.equal(Users.inisial(""), "P");

  assert.equal(Users.ADMIN, 1);
  assert.equal(Users.PENGURUS, 2);
  assert.equal(Users.roleValue("1"), 1);
  assert.equal(Users.roleValue("tidak ada"), 2);
  assert.equal(Users.peranTampil(1), "Admin");
  assert.equal(Users.peranTampil(2), "Pengurus");
  assert.equal(Users.validasiAkun({ email: "a@b.id", password: "rahasia123", nama_petugas: "A", role: "1" }, "tambah").data.role, 1);

  const admin = { id: "admin", role: 1 };
  const pengurus = { id: "p1", role: 2 };
  const pengurusLain = { id: "p2", role: 2 };
  assert.equal(Users.bolehHapus(1, "admin", pengurus), true);
  assert.equal(Users.bolehHapus(1, "admin", admin), false);
  assert.equal(Users.bolehHapus(2, "p1", pengurusLain), false);
  assert.equal(Users.bolehEdit(1, admin), true);
  assert.equal(Users.bolehEdit(2, pengurusLain), true);
  assert.equal(Users.bolehEdit(2, admin), false);
  assert.equal(Users.bolehEdit(2, null), false);
});

test("README menjelaskan akses bersama dan tabel yang dipakai", () => {
  const readme = bacaFile("README.md");

  assert.equal(readme.includes("Data struktur, siswa, absensi, dan kegiatan bersifat bersama"), true);
  assert.equal(readme.includes("Dakwah dan Pendidikan"), true);
  ["tabel_siswa", "tabel_absensi", "tabel_kegiatan", "tabel_users"].forEach((tabel) => {
    assert.equal(readme.includes(tabel), true, "README tidak menyebut " + tabel);
  });
  assert.equal(readme.includes("create table if not exists public.tabel_dokumen"), false);
});

test("README menjelaskan proyek beserta bagian yang diminta", () => {
  const readme = bacaFile("README.md");

  assert.equal(readme.startsWith("# Absensi IRMA"), true);

  ["## Deskripsi", "## Tujuan", "## Fitur", "## Teknologi yang dipakai", "## Daftar halaman"].forEach((bagian) => {
    assert.equal(readme.includes(bagian), true, "README tidak punya bagian " + bagian);
  });

  ["tabel_siswa", "tabel_absensi", "tabel_kegiatan", "tabel_users", "Admin", "Pengurus", "Tambah Akun", "Tab bar", "Google Dokumen", "Excel"].forEach((kata) => {
    assert.equal(readme.includes(kata), true, "README tidak menyebut " + kata);
  });
});

test("file baru tidak memakai emoji atau ikon", () => {
  const daftar = [
    "dashboard.html",
    "assets/js/laporan-logic.js",
    "assets/js/dashboard-page.js",
    "assets/js/kegiatan-page.js",
    "kegiatan.html",
    "export.html",
    "assets/js/dokumen-logic.js",
    "assets/js/users-logic.js",
    "users.html",
  ];
  const polaEmoji = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u;

  daftar.forEach((nama) => {
    assert.equal(polaEmoji.test(bacaFile(nama)), false, nama + " masih mengandung emoji");
  });
});

test("LaporanLogic mengekspor bangunSheetSiswa untuk tombol download data siswa", () => {
  assert.equal(typeof Laporan.bangunSheetSiswa, "function");
  assert.deepEqual(
    Laporan.bangunSheetSiswa([
      { id: "u2", nama_siswa: "Budi", kelas: "XII" },
      { id: "u1", nama_siswa: "Aisyah", kelas: "XI" },
      { kelas: "X", nama_siswa: "Zidan" },
      { kelas: "X", nama_siswa: "Ahmad" },
    ]),
    [
      { Nama: "Ahmad", Kelas: "X" },
      { Nama: "Zidan", Kelas: "X" },
      { Nama: "Aisyah", Kelas: "XI" },
      { Nama: "Budi", Kelas: "XII" },
    ]
  );
  const html = bacaFile("export.html");
  assert.equal(html.includes("Laporan.bangunSheetSiswa(daftarSiswaMentah)"), true);
  assert.equal(html.includes("bangunBarisExcelKehadiran(daftarAbsensiMentah, daftarSiswaMentah, \"\")"), true);
  assert.equal(html.includes("data_absensi_irma_semua_bulan_"), true);
  assert.equal(html.includes("Rekap Absensi"), true);
});

test("semua halaman memasang animasi umpan balik pada tombol", () => {
  const js = bacaFile("assets/js/button-feedback.js");
  const css = bacaFile("assets/css/style.css");
  assert.equal(js.includes('"tombol-klik-animasi"'), true);
  assert.equal(js.includes('target.closest("button")'), true);
  assert.equal(css.includes("button.tombol-klik-animasi"), true);
  assert.equal(css.includes("@keyframes tombolKlikTekan"), true);
  assert.equal(css.includes("@keyframes tombolKlikKilau"), true);

  [
    "index.html", "dashboard.html", "siswa.html", "tambah.html", "rekap.html",
    "kegiatan.html", "export.html", "users.html", "struktur.html", "dokumen.html",
  ].forEach((nama) => {
    assert.equal(bacaFile(nama).includes('src="assets/js/button-feedback.js"'), true, nama + " belum memasang animasi tombol");
  });
});

test("logika catatan login mendukung filter jam ini, hari ini, dan format Indonesia", () => {
  const LoginLog = require("../assets/js/login-log.js");
  const sekarang = "2026-12-24T10:30:00.000Z";
  const awal = { daftar: [], baru: true };
  const masuk = LoginLog.catatLogin(
    { id: "l1", user_id: "u1", email: "admin@irma.id", nama_petugas: "Admin", waktu: sekarang },
    awal.daftar,
    sekarang
  );
  assert.equal(masuk.baru, true);
  assert.equal(masuk.daftar.length, 1);

  const duplikat = LoginLog.catatLogin(
    { user_id: "u1", waktu: "2026-12-24T10:32:00.000Z" },
    masuk.daftar,
    "2026-12-24T10:32:00.000Z"
  );
  assert.equal(duplikat.baru, false);
  assert.equal(duplikat.daftar.length, 1);

  const lain = LoginLog.catatLogin(
    { id: "l2", user_id: "u2", email: "petugas@irma.id", waktu: "2026-12-23T07:15:00.000Z" },
    duplikat.daftar,
    sekarang
  );
  assert.equal(lain.daftar.length, 2);
  assert.equal(LoginLog.filterLogin(lain.daftar, "semua", sekarang).length, 2);
  assert.equal(LoginLog.filterLogin(lain.daftar, "jam_ini", sekarang).length, 1);
  assert.equal(LoginLog.filterLogin(lain.daftar, "hari_ini", sekarang).length, 1);
  assert.equal(LoginLog.formatWaktuLogin(sekarang).includes("Desember 2026"), true);
  assert.equal(LoginLog.formatWaktuLogin(sekarang).includes("-"), false);

  const lengkap = LoginLog.lengkapiNama(lain.daftar, [{ id: "u1", nama_petugas: "Admin IRMA", email: "admin@irma.id" }]);
  assert.equal(lengkap[0].nama_petugas, "Admin IRMA");
});

test("riwayat login hanya ditampilkan untuk admin di halaman akun", () => {
  const html = bacaFile("users.html");
  [
    'id="panel-log-login"',
    'id="filter-log-login"',
    'id="tabel-log-login-body"',
    'id="kartu-log-login"',
    "muatRiwayatLogin()",
    "renderRiwayatLogin()",
    'classList.toggle("hidden", peranSaya !== UsersLogic.ADMIN)',
    "LoginLog.muatDariServer()",
  ].forEach((bagian) => {
    assert.equal(html.includes(bagian), true, "Panel riwayat login tidak lengkap: " + bagian);
  });

  assert.equal(bacaFile("assets/js/supabase-client.js").includes("_catatAksesPetugas(session)"), true);
  assert.equal(bacaFile("index.html").includes("LoginLog.catatDiPerangkat("), true);
});

test("Update 12 merapikan teks, elemen, dan ukuran sentuh di tampilan mobile", () => {
  const css = bacaFile("assets/css/style.css");
  [
    "-webkit-text-size-adjust: 100%;",
    "font-size: 16px;",
    "min-height: 44px;",
    "min-height: 76px;",
    "92dvh",
    "grid-column: 1 / -1;",
    ".daftar-kartu {",
    ".kartu-isi {",
    ".kartu-ket {",
    ".kartu-aksi {",
    ".kegiatan-item .kegiatan-aksi button {",
    ".halaman-tabbar .rekap-tabel .rekap-aksi button {",
  ].forEach((bagian) => {
    assert.equal(css.includes(bagian), true, "Perapian mobile CSS belum ada: " + bagian);
  });

  [
    "siswa.html", "tambah.html", "rekap.html",
    "users.html", "struktur.html", "dokumen.html", "export.html",
  ].forEach((nama) => {
    const html = bacaFile(nama);
    assert.equal(html.includes("px-3 py-5 sm:px-4 sm:py-8"), true, nama + " belum merapikan padding mobile");
    assert.match(html, /min-h-\[(44|46|48)px\]/, nama + " belum memperbesar tombol sentuh mobile");
    assert.equal(html.includes("text-base sm:text-lg"), true, nama + " belum merapikan ukuran brand mobile");
  });

  ["siswa.html", "rekap.html", "users.html", "dokumen.html"].forEach((nama) => {
    assert.equal(bacaFile(nama).includes("p-5 sm:p-6"), true, nama + " belum merapikan padding modal mobile");
  });

  ["siswa.html", "struktur.html", "dokumen.html", "users.html", "export.html"].forEach((nama) => {
    assert.equal(bacaFile(nama).includes("daftar-kartu"), true, nama + " belum memakai kartu mobile yang rapi");
  });

  const login = bacaFile("index.html");
  ["p-5 sm:p-8", "autocomplete=\"email\"", "autocomplete=\"current-password\"", "min-h-[46px]"].forEach((bagian) => {
    assert.equal(login.includes(bagian), true, "Form login belum rapi di mobile: " + bagian);
  });
});

// ---------- BACKUP BULANAN & LOGO & REALTIME PRESENSI ----------

test("nama file backup bulanan memakai format Absen-NamaBulan-Tahun", () => {
  assert.equal(Laporan.namaFileBackup("2026-11"), "Absen-November-2026.xlsx");
  assert.equal(Laporan.namaFileBackup("2026-01"), "Absen-Januari-2026.xlsx");
  assert.equal(Laporan.namaFileBackup("2027-12"), "Absen-Desember-2027.xlsx");
  assert.equal(Laporan.namaFileBackup(""), "Absen-Bulan-Tahun.xlsx");
});

test("pengingat backup tanggal 1 menargetkan bulan yang baru selesai", () => {
  const awalDesember = Laporan.bulanBackupTanggalSatu(new Date(2026, 11, 1, 8, 0));
  assert.equal(awalDesember.kunci, "2026-11");
  assert.equal(awalDesember.nama, "November");
  assert.equal(awalDesember.label, "November 2026");
  assert.equal(awalDesember.namaFile, "Absen-November-2026.xlsx");
  assert.equal(awalDesember.hariIniTanggalSatu, true);

  const awalJanuari = Laporan.bulanBackupTanggalSatu(new Date(2027, 0, 1, 8, 0));
  assert.equal(awalJanuari.kunci, "2026-12");
  assert.equal(awalJanuari.namaFile, "Absen-Desember-2026.xlsx");

  const tanggalBiasa = Laporan.bulanBackupTanggalSatu(new Date(2026, 11, 12, 8, 0));
  assert.equal(tanggalBiasa.hariIniTanggalSatu, false);
  assert.equal(tanggalBiasa.kunci, "2026-11");
});

test("halaman Export hanya memuat catatan backup otomatis tanpa unduh manual", () => {
  const html = bacaFile("export.html");
  [
    "Catatan Backup Otomatis Bulanan",
    "tidak perlu menekan tombol unduh",
    "tanggal 1 pukul 01.00 WIB",
    "Absen-NamaBulan-Tahun.xlsx",
    'id="jadwal-backup-berikutnya"',
    "Laporan.bulanBackupTanggalSatu(now)",
    "1nS7WqpzWy1jPIVQbDX4Df1yFyII_7llq",
  ].forEach((bagian) => {
    assert.equal(html.includes(bagian), true, "Catatan backup otomatis belum menyambung " + bagian);
  });

  [
    'id="backup-bulan"',
    'id="btn-backup-bulanan"',
    "Unduh Backup Excel",
    "irma_backup_bulanan",
    "simpanCatatanBackup(",
    "perbaruiStatusBackup()",
  ].forEach((bagian) => {
    assert.equal(html.includes(bagian), false, "Backup manual tidak boleh tetap ada: " + bagian);
  });

  const dashboard = bacaFile("assets/js/dashboard-page.js");
  assert.equal(dashboard.includes("tampilkanPengingatBackup"), true);
  assert.equal(dashboard.includes("tidak perlu unduh manual"), true);
  assert.equal(dashboard.includes("irma_backup_bulanan"), false);

  const readme = bacaFile("README.md");
  assert.equal(readme.includes("Absen-NamaBulan-Tahun.xlsx"), true);
  assert.equal(readme.includes("1nS7WqpzWy1jPIVQbDX4Df1yFyII_7llq"), true);
  assert.equal(readme.includes("Project Settings"), true);
  assert.equal(readme.includes("Script Properties"), true);
  assert.equal(readme.includes("SUPABASE_KEY"), true);
});

test("logo masjid memakai logo.png dan favicon memakai favicon.png di semua halaman", () => {
  const halaman = [
    "index.html", "dashboard.html", "siswa.html", "tambah.html", "rekap.html",
    "kegiatan.html", "export.html", "struktur.html", "dokumen.html", "users.html",
  ];
  halaman.forEach((nama) => {
    const html = bacaFile(nama);
    assert.equal(html.includes('src="assets/img/logo.png"'), true, nama + " belum memakai logo.png");
    assert.equal(html.includes('href="assets/img/favicon.png"'), true, nama + " belum memakai favicon.png");
    assert.equal(html.includes("🕌"), false, nama + " masih memakai emoji masjid");
    assert.equal(html.includes("🌐"), false, nama + " masih memakai emoji bola dunia");
  });
});

test("PresensiAktif menyatukan petugas aktif per akun dengan format Indonesia", () => {
  const Presensi = require("../assets/js/presensi-aktif.js");
  const akun = [
    { id: "u1", nama_petugas: "Aisyah", email: "aisyah@irma.id" },
    { id: "u2", nama_petugas: "Budi", email: "budi@irma.id" },
    { id: "u3", nama_petugas: "Siti", email: "siti@irma.id" },
  ];
  const sekarang = new Date("2026-12-25T10:00:00.000Z");
  const mentah = [
    { user_id: "u2", nama_petugas: "Lama", online_sejak: "2026-12-25T09:00:00.000Z" },
    { user_id: "u1", nama_petugas: "Aisyah", online_sejak: "2026-12-25T08:30:00.000Z" },
    { user_id: "u1", nama_petugas: "Aisyah", online_sejak: "2026-12-25T08:45:00.000Z" },
  ];
  const aktif = Presensi.daftarPetugasAktif(mentah, akun, sekarang);
  assert.equal(aktif.length, 2);
  assert.deepEqual(aktif.map((item) => item.nama_petugas), ["Aisyah", "Budi"]);
  assert.equal(aktif[0].email, "aisyah@irma.id");
  assert.equal(aktif[1].online_sejak, "2026-12-25T09:00:00.000Z");

  const log = [
    { user_id: "u3", waktu: "2026-12-25T09:59:00.000Z" },
    { user_id: "u2", waktu: "2026-12-24T09:00:00.000Z" },
  ];
  const gabungan = Presensi.gabungkanDenganLog(mentah, log, akun, sekarang, 10);
  assert.deepEqual(gabungan.map((item) => item.nama_petugas), ["Aisyah", "Budi", "Siti"]);
  assert.equal(Presensi.daftarPetugasAktif(log, akun, sekarang, 10).length, 1);
});

test("status titik login berubah dari hijau ke merah saat petugas logout", () => {
  const Presensi = require("../assets/js/presensi-aktif.js");
  const akun = [
    { id: "u1", nama_petugas: "Aisyah", email: "aisyah@irma.id" },
    { id: "u2", nama_petugas: "Budi", email: "budi@irma.id" },
  ];
  const sekarang = new Date("2026-12-25T10:00:00.000Z");
  const aktif = [{ user_id: "u1", online_sejak: "2026-12-25T09:00:00.000Z" }];
  const terakhir = {
    u1: { user_id: "u1", online_sejak: "2026-12-25T09:00:00.000Z", terakhir_dilihat: "2026-12-25T09:59:00.000Z" },
    u2: { user_id: "u2", online_sejak: "2026-12-25T09:10:00.000Z", terakhir_dilihat: "2026-12-25T09:55:00.000Z" },
  };

  const status = Presensi.susunStatusLogin(aktif, terakhir, akun, sekarang);
  assert.equal(status.length, 2);
  assert.equal(Presensi.statusUntuk("u1", status), "online");
  assert.equal(Presensi.statusUntuk("u2", status), "logout");
  assert.equal(status.find((s) => s.user_id === "u1").titik, "hijau");
  assert.equal(status.find((s) => s.user_id === "u1").label_status, "Sedang login");
  assert.equal(status.find((s) => s.user_id === "u2").titik, "merah");
  assert.equal(status.find((s) => s.user_id === "u2").label_status, "Sudah logout");
  assert.equal(status[0].user_id, "u1"); // yang online tampil lebih dulu

  const denganLog = Presensi.gabungkanStatusDenganLog(status, [
    { user_id: "u2", waktu: "2026-12-25T09:56:00.000Z" },
    { user_id: "u3", waktu: "2026-12-25T09:58:00.000Z" },
  ], akun.concat({ id: "u3", nama_petugas: "Siti", email: "siti@irma.id" }), sekarang, 10);
  assert.equal(Presensi.statusUntuk("u2", denganLog), "logout", "log login terbaru tidak boleh mengubah status logout");
  assert.equal(Presensi.statusUntuk("u3", denganLog), "online");
});

test("halaman Akun memantau status login petugas secara realtime dengan titik hijau/merah", () => {
  const html = bacaFile("users.html");
  [
    'id="panel-presensi-aktif"',
    'id="tabel-presensi-aktif-body"',
    'id="kartu-presensi-aktif"',
    "PresensiAktif.mulai(session, () =>",
    "PresensiAktif.daftarStatus(semuaAkunCache)",
    "PresensiAktif.gabungkanStatusDenganLog(",
    "PresensiAktif.statusUntuk(akun.id, statusDaftar)",
    "Sudah logout",
    "titik-status",
    "renderPresensiAktif()",
  ].forEach((bagian) => {
    assert.equal(html.includes(bagian), true, "Panel realtime belum menyambung " + bagian);
  });

  const css = bacaFile("assets/css/style.css");
  assert.equal(css.includes(".titik-status.online"), true);
  assert.equal(css.includes(".titik-status.logout"), true);

  const klien = bacaFile("assets/js/supabase-client.js");
  assert.equal(klien.includes("PresensiAktif.mulai(session)"), true);
  assert.equal(klien.includes("PresensiAktif.hentikan()"), true);

  [
    "index.html", "dashboard.html", "siswa.html", "tambah.html", "rekap.html",
    "kegiatan.html", "export.html", "struktur.html", "dokumen.html", "users.html",
  ].forEach((nama) => {
    assert.equal(bacaFile(nama).includes('src="assets/js/presensi-aktif.js"'), true, nama + " belum memuat presensi");
  });
});

test("App Script backup otomatis tidak diunggah ke repository", () => {
  const ignore = bacaFile(".gitignore");
  assert.equal(ignore.includes("apps-script/"), true, ".gitignore belum mengabaikan apps-script/");

  const readme = bacaFile("README.md");
  assert.equal(readme.includes("Google Apps Script"), true);
  assert.equal(readme.includes("tidak diunggah ke GitHub"), true);
  assert.equal(readme.includes("Script Properties"), true);

  // Tidak ada source App Script (.gs) yang ikut ter-commit di repository.
  const { execFileSync } = require("node:child_process");
  const terlacak = execFileSync("git", ["ls-files", "*.gs"], { cwd: akarProject, encoding: "utf8" }).trim();
  assert.equal(terlacak, "", "Berkas .gs tidak boleh terlacak di git");

  // Bila file lokal tersedia, pastikan isinya memuat fungsi jadwal dan format nama file.
  const lokal = path.join(akarProject, "apps-script", "backup_absen.gs");
  if (fs.existsSync(lokal)) {
    const skrip = fs.readFileSync(lokal, "utf8");
    [
      "backupAbsenBulanan", "pasangTriggerBulanan", "onMonthDay(1)", "Absen-", ".xlsx",
      "FOLDER_ID", "SUPABASE_KEY", "SUPABASE_URL_DEFAULT", "FOLDER_ID_DEFAULT",
      "1nS7WqpzWy1jPIVQbDX4Df1yFyII_7llq", "tampilkanPetunjuk", "Script Properties",
    ].forEach((bagian) => {
      assert.equal(skrip.includes(bagian), true, "Skrip lokal belum menyambung " + bagian);
    });
  }
});
