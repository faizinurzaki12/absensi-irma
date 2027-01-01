// ==========================================================
// tests/dokumen.test.js
// Pengujian untuk fitur dokumen, dashboard, export Excel,
// dan perbaikan kelas XI, aktivitas, loading, serta redirect.
// Dijalankan dengan: bun test
// ==========================================================

import { test } from "bun:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { execFileSync, execSync } from "node:child_process";

import * as Laporan from "../src/scripts/laporan-logic.js";
import * as Logic from "../src/scripts/kegiatan-logic.js";
import * as App from "../src/scripts/app-utils.js";
import * as Users from "../src/scripts/users-logic.js";
import * as LoginLog from "../src/scripts/login-log.js";
import * as Presensi from "../src/scripts/presensi-aktif.js";

const akarProject = path.join(import.meta.dir, "..");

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
  const berkasLogika = path.join(akarProject, "src/scripts/laporan-logic.js");
  const skrip =
    "import * as L from " + JSON.stringify("file://" + berkasLogika) + ";" +
    "process.stdout.write(L.formatTanggalRingkas('2026-11-08T17:30:00Z'));";

  const hasil = execFileSync(process.execPath, ["-e", skrip], {
    cwd: akarProject,
    env: { ...process.env, TZ: "Asia/Jakarta" },
    encoding: "utf8",
  });

  assert.equal(hasil, "9 November 2026");
});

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
  const rekap = bacaFile("src/views/RekapView.vue");
  const utils = bacaFile("src/scripts/app-utils.js");
  const exportView = bacaFile("src/views/ExportView.vue");

  assert.equal(rekap.includes("formatTanggalIndonesiaRekap(a.tanggal_kegiatan)"), true);
  assert.equal(rekap.includes('class="px-4 py-3">${a.tanggal_kegiatan}'), false);
  assert.equal(utils.includes('Tanggal: formatTanggalIndonesiaRekap(item.tanggal_kegiatan) || "-"'), true);
  assert.equal(exportView.includes("formatTanggalIndonesiaRekap"), true);
});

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
  const vue = bacaFile("src/views/RekapView.vue");
  const css = bacaFile("src/styles/style.css");

  assert.equal(vue.includes('id="cari-rekap"'), true);
  assert.equal(vue.includes('class="rekap-cari-info"'), true);
  assert.equal(vue.includes('type="search"'), true);
  assert.equal(vue.includes("cariRekapAbsensi(semuaRekap.value, kataCari.value)"), true);
  assert.equal(css.includes(".kegiatan-cari,\n.rekap-cari,\n.siswa-cari,\n.dokumen-cari {"), true);
  assert.equal(css.includes(".kegiatan-input-cari,\n.rekap-cari input,\n.siswa-cari input,\n.dokumen-cari input {"), true);
});

test("halaman kegiatan memiliki aksi lihat, edit, hapus, dan modal", () => {
  const vue = bacaFile("src/views/KegiatanView.vue");
  const baris = Logic.renderTabelKegiatan([{ id: "1", judul_kumpulan: "Judul", tanggal_kegiatan: "2026-11-17", isi_kegiatan: "Isi" }]);

  assert.equal(vue.includes('v-if="modalLihat"'), true);
  assert.equal(vue.includes('v-if="modalEdit"'), true);
  assert.equal(vue.includes('v-if="modalHapus"'), true);
  assert.equal(vue.includes("unduhDokumenDoc"), true);
  assert.equal(vue.includes("exportKeGoogleDokumen"), true);
  assert.equal(baris.includes("data-lihat-kegiatan"), true);
  assert.equal(baris.includes("data-edit-kegiatan"), true);
  assert.equal(baris.includes("data-hapus-kegiatan"), true);
});

test("tombol kirim kegiatan menampilkan spinner dan teks tunggu saat mengirim", () => {
  const vue = bacaFile("src/views/KegiatanView.vue");
  const css = bacaFile("src/styles/style.css");

  assert.equal(vue.includes('class="kegiatan-tombol-kirim"'), true);
  assert.equal(vue.includes(':disabled="mengirim"'), true);
  assert.equal(/Tunggu bentar\.\.\.\./i.test(vue), true);
  assert.equal(vue.includes("kegiatan-spinner"), true);
  assert.equal(vue.includes("finally"), true);
  assert.equal(css.includes(".kegiatan-spinner"), true);
});

test("halaman export memakai dua kolom dan terajin XI serta X", () => {
  const vue = bacaFile("src/views/ExportView.vue");
  assert.equal(vue.includes("lg:grid-cols-2"), true);
  assert.equal(vue.includes("TERAJIN KELAS XI"), true);
  assert.equal(vue.includes("TERAJIN KELAS X"), true);
  assert.equal(vue.includes("TERAJIN KELAS XII"), false);
  assert.equal(vue.includes("topXiPeriode"), true);
  assert.equal(vue.includes("topXPeriode"), true);
  assert.equal(vue.includes("Laporan.bangunBarisExcelKehadiran"), true);
});

test("halaman dashboard tersedia dan tautannya ada di semua halaman", () => {
  const dashboard = bacaFile("src/views/DashboardView.vue");
  const header = bacaFile("src/components/AppHeader.vue");

  assert.equal(dashboard.includes("ringkas.totalSiswa"), true);
  assert.equal(dashboard.includes("Paling Rajin Kelas XI"), true);
  assert.equal(dashboard.includes("Paling Rajin Kelas X"), true);
  assert.equal(dashboard.includes("Paling Rajin Kelas XII"), false);
  assert.equal(dashboard.includes("Aktivitas Terbaru"), true);
  assert.equal(header.includes('{ label: "Dashboard", to: "/dashboard" }'), true);
});

test("setelah login pengguna diarahkan ke dashboard", () => {
  const login = bacaFile("src/views/LoginView.vue");
  const router = bacaFile("src/router/index.js");

  assert.equal(login.includes('await router.replace("/dashboard")'), true);
  assert.equal(login.includes('router.replace("/siswa")'), false);
  assert.equal(router.includes('if (to.meta.tamu && aktif) return { name: "dashboard" };'), true);
  assert.equal(router.includes('"dashboard"'), true);
});

test("navigasi halaman Tailwind menyiapkan tab bar tanpa scroll horizontal", () => {
  const css = bacaFile("src/styles/style.css");
  const header = bacaFile("src/components/AppHeader.vue");

  assert.equal(css.includes(".nav-scroll > a"), true);
  assert.equal(header.includes("nav-scroll min-w-0 whitespace-nowrap"), true);
  assert.equal(header.includes("overflow-x-auto"), false);
});

test("CSS menata modal dan dashboard untuk layar HP", () => {
  const css = bacaFile("src/styles/style.css");

  assert.equal(css.includes("flex-wrap: nowrap"), true);
  assert.equal(css.includes("align-items: flex-end"), true);
  assert.equal(css.includes("border-radius: 14px 14px 0 0"), true);
  assert.equal(css.includes(".dashboard-grid:not(.dashboard-grid-dua)"), true);
  assert.equal(css.includes("repeat(2, minmax(0, 1fr))"), true);
  assert.equal(css.includes("overflow-wrap: anywhere"), true);
});

test("tampilan aktivitas dashboard memakai penanda status kehadiran", () => {
  const vue = bacaFile("src/views/DashboardView.vue");

  assert.equal(vue.includes("dashboard-item-status"), true);
  assert.equal(vue.includes("item.status"), true);
  assert.equal(vue.includes("item.tanggal"), true);
});

test("layout tidak offset dan rekap kegiatan memakai kartu di HP", () => {
  const css = bacaFile("src/styles/style.css");
  const vue = bacaFile("src/views/KegiatanView.vue");

  assert.equal(css.includes("box-sizing: border-box"), true);
  assert.equal(css.includes(".dashboard-card {\n  min-width: 0;"), true);
  assert.equal(css.includes(".dashboard-cepat .kegiatan-tombol-export {\n  min-width: 0;"), true);
  assert.equal(css.includes("@media (min-width: 641px)"), true);
  assert.equal(css.includes(".kegiatan-item-atas {\n    flex-wrap: wrap;"), true);
  assert.equal(vue.includes('class="kegiatan-tabel-wrap"'), true);
  assert.equal(vue.includes('class="kegiatan-kartu-list"'), true);
});

test("teks rekap panjang tidak keluar dari kartu export", () => {
  const vue = bacaFile("src/views/ExportView.vue");
  assert.equal(vue.includes('class="text-sm font-bold text-gray-800 break-words"'), true);
  assert.equal(vue.includes('class="text-xs text-gray-500 mt-1 break-words"'), true);
});

test("navbar HP memakai tab bar bawah di seluruh halaman", () => {
  const css = bacaFile("src/styles/style.css");
  const app = bacaFile("src/App.vue");
  const header = bacaFile("src/components/AppHeader.vue");

  assert.equal(css.includes(".kegiatan-nav {"), true);
  assert.equal(css.includes("nav.nav-scroll {"), true);
  assert.equal(css.includes(".halaman-tabbar {"), true);
  assert.equal(css.includes("bottom: 0;"), true);
  assert.equal(css.includes("env(safe-area-inset-bottom)"), true);
  assert.equal(app.includes("halaman-kegiatan"), true);
  assert.equal(app.includes("halaman-tabbar"), true);
  assert.equal(header.includes('class="kegiatan-nav"'), true);
});

test("file dan folder terlarang diabaikan git", () => {
  const ignore = bacaFile(".gitignore");
  ["Agent.md", "TASKS.md", "sql/", "doks/", "apps-script/", ".env"].forEach((nama) => {
    assert.equal(ignore.includes(nama), true, nama + " belum ada di .gitignore");
  });

  const terlacak = execSync("git ls-files", { cwd: akarProject, encoding: "utf8" })
    .split("\n")
    .filter(Boolean);

  ["Agent.md", "TASKS.md", "sql/", "doks/", "apps-script/", ".env"].forEach((nama) => {
    assert.equal(
      terlacak.some((item) =>
        nama === ".env" ? item === ".env" : item === nama || item.startsWith(nama),
      ),
      false,
      nama + " masih terlacak di git"
    );
  });
  assert.equal(terlacak.includes(".env.example"), true);
});

test("modul navbar.js dimuat di seluruh halaman petugas", () => {
  const router = bacaFile("src/router/index.js");
  const app = bacaFile("src/App.vue");

  assert.equal(router.includes('path: "/dashboard"'), true);
  assert.equal(router.includes('path: "/kegiatan"'), true);
  assert.equal(router.includes('path: "/export"'), true);
  assert.equal(router.includes('path: "/siswa"'), true);
  assert.equal(router.includes('path: "/tambah"'), true);
  assert.equal(router.includes('path: "/rekap"'), true);
  assert.equal(router.includes('path: "/users"'), true);
  assert.equal(router.includes('path: "/struktur"'), true);
  assert.equal(router.includes('path: "/dokumen"'), true);
  assert.equal(app.includes('<AppHeader v-if="butuhHeader"'), true);
});

test("tab bar memakai menu utama dan tombol Lainnya tanpa scroll horizontal", () => {
  const header = bacaFile("src/components/AppHeader.vue");
  const css = bacaFile("src/styles/style.css");

  assert.equal(header.includes('const MENU_UTAMA = ["Dashboard", "Siswa", "Input Absensi", "Kegiatan", "Export"];'), true);
  assert.equal(header.includes('className'), false);
  assert.equal(header.includes('class="tabbar-menu"'), true);
  assert.equal(header.includes('class="tabbar-dropdown"'), true);
  assert.equal(header.includes(':aria-expanded="bukaDropdown ? \'true\' : \'false\'"'), true);
  assert.equal(header.includes('event.key === "Escape"'), true);
  assert.equal(css.includes("min-height: 72px"), true);
  assert.equal(css.includes("overflow: visible"), true);
  assert.equal(css.includes(".tabbar-menu-ikon"), true);
  assert.equal(css.includes(".tabbar-dropdown.buka"), true);
  assert.equal(css.includes("bottom: calc(72px + env(safe-area-inset-bottom))"), true);
});

test("semua elemen dibuat responsif untuk tampilan HP", () => {
  const css = bacaFile("src/styles/style.css");

  assert.equal(css.includes("overflow-x: hidden"), true);
  assert.equal(css.includes("overflow-wrap: break-word"), true);
  assert.match(css, /main\s*\{[^}]*max-width:\s*100%/);
  assert.match(css, /input,\s*textarea,\s*select\s*\{[^}]*max-width:\s*100%/);
});

test("modal hapus kegiatan menyediakan export dokumen untuk seluruh rekap", () => {
  const vue = bacaFile("src/views/KegiatanView.vue");

  assert.equal(vue.includes('v-if="modalHapus"'), true);
  assert.equal(vue.includes("judulHapus"), true);
  assert.equal(vue.includes("dokumenDariSemuaKegiatan"), true);
  assert.equal(vue.includes("Laporan.bangunDokumenProker(semuaKegiatan.value"), true);
  assert.equal(vue.includes("unduhDokumenDoc"), true);
  assert.equal(vue.includes("window.confirm"), false);
});

test("halaman rekap memakai satu tabel responsif di semua layar", () => {
  const vue = bacaFile("src/views/RekapView.vue");
  const css = bacaFile("src/styles/style.css");

  assert.equal(vue.includes('class="rekap-tabel w-full text-sm"'), true);
  assert.equal(vue.includes("card-tabel-rekap"), false);
  assert.equal(vue.includes('class="hidden sm:block overflow-x-auto"'), false);
  assert.equal(vue.includes("rekap-status"), true);
  assert.equal(css.includes(".rekap-tabel {"), true);
  assert.equal(css.includes(".rekap-tabel th,\n  .rekap-tabel td {"), true);
  assert.equal(css.includes("padding: 6px 4px;"), true);
});

test("halaman struktur organisasi tersedia dan semua halaman punya menunya", () => {
  const header = bacaFile("src/components/AppHeader.vue");
  const vue = bacaFile("src/views/StrukturView.vue");
  const logika = bacaFile("src/scripts/struktur-logic.js");

  assert.equal(header.includes('{ label: "Struktur", to: "/struktur" }'), true);
  ['id="jabatan"', 'id="nama_pengurus"', "Daftar Pengurus", "Total jabatan terisi", "daftar-kartu"].forEach((bagian) => {
    assert.equal(vue.includes(bagian), true, "Struktur tidak punya " + bagian);
  });
  ["isiFormEdit(", "async function hapus(", "resetForm"].forEach((bagian) => {
    assert.equal(vue.includes(bagian), true, "Struktur belum mendukung edit/hapus: " + bagian);
  });
  ["Ketua IRMA", "Wakil Ketua IRMA", "Sekretaris", "Bendahara", "Dakwah dan Pendidikan", "Media", "Seni", "Koordinator"].forEach((jabatan) => {
    assert.equal(logika.includes(jabatan), true, "Logika struktur tidak menyebut " + jabatan);
  });
});

test("semua halaman petugas memiliki menu Dokumen", () => {
  const header = bacaFile("src/components/AppHeader.vue");
  assert.equal(header.includes('{ label: "Dokumen", to: "/dokumen" }'), true);
});

test("halaman dokumen mendukung unggah, edit berkas, pencarian, dan unduh", () => {
  const vue = bacaFile("src/views/DokumenView.vue");

  [
    'id="file-dokumen"',
    'id="cari-dokumen"',
    'id="file-edit"',
    'class="dokumen-cari',
    'class="w-full text-sm dokumen-tabel"',
    "daftar-kartu",
    "DokumenLogic.NAMA_BUCKET",
    "async function unggah(",
    "async function simpanEdit(",
    "async function hapus(",
    ':download="DokumenLogic.namaTampil(d)"',
    "DokumenLogic.cariDokumen",
  ].forEach((bagian) => {
    assert.equal(vue.includes(bagian), true, "Dokumen tidak punya " + bagian);
  });

  assert.equal(vue.includes('id="nama-dokumen"'), false);
  assert.equal(vue.includes("simpanRename("), false);
  assert.equal(vue.includes("Ganti Nama"), false);

  const css = bacaFile("src/styles/style.css");
  assert.equal(css.includes(".dokumen-tabel {"), true);
  assert.equal(css.includes(".dokumen-aksi {"), true);
  assert.equal(css.includes(".dokumen-cari {"), true);
});

test("form unggah dokumen menumpuk input file di atas tombol", () => {
  const vue = bacaFile("src/views/DokumenView.vue");
  const form = vue.match(/<form class="flex flex-col gap-3"[^>]*>/);

  assert.equal(form && form[0].includes("flex flex-col gap-3"), true);
  assert.equal(form && form[0].includes("sm:grid-cols-2"), false);
  assert.equal(vue.indexOf('id="file-dokumen"') < vue.indexOf('{{ selesaiUnggah ? "Selesai 100% ✓"'), true);
  assert.equal(vue.includes('id="file-edit" type="file" class="w-full"'), true);
});

test("input file memiliki gaya khusus yang responsif", () => {
  const css = bacaFile("src/styles/style.css");

  ['input[type="file"] {', 'input[type="file"]::file-selector-button {', 'input[type="file"]:focus {'].forEach((bagian) => {
    assert.equal(css.includes(bagian), true, "CSS belum menata " + bagian);
  });
  assert.equal(css.includes('input[type="file"] {\n  display: block;\n  width: 100%;'), true);
  assert.equal(css.includes('input[type="file"]::file-selector-button:hover {'), true);
  assert.equal(css.includes('  input[type="file"] {\n    padding: 9px 10px;'), true);
});

test("halaman siswa memiliki kolom pencarian yang responsif", () => {
  const vue = bacaFile("src/views/SiswaView.vue");

  ["id=\"cari-siswa\"", "infoCari", 'class="siswa-cari', "cariSiswa(", "semuaSiswa", "daftarTampil"].forEach((bagian) => {
    assert.equal(vue.includes(bagian), true, "Siswa tidak punya " + bagian);
  });

  assert.equal(App.cariSiswa([{ nama_siswa: "Budi", kelas: "XI RPL 1" }], "budi").length, 1);
});

test("halaman akun menampilkan total akun petugas", () => {
  const vue = bacaFile("src/views/UsersView.vue");
  assert.equal(vue.includes("Total Akun Petugas"), true);
  assert.equal(vue.includes("{{ semuaAkun.length }}"), true);
});

test("halaman akun menampilkan daftar akun, sesi login, dan tombol tambah", () => {
  const vue = bacaFile("src/views/UsersView.vue");

  [
    "infoAkun.nama",
    "infoAkun.email",
    'class="akun-avatar"',
    "Total Akun Petugas",
    'class="w-full text-sm akun-tabel"',
    "akun-aksi",
    "daftar-kartu",
    "bukaTambahAkun",
    "v-if=\"modalAkun\"",
    'id="akun_email"',
    'id="akun_password"',
    'id="akun_nama"',
    'id="akun_role"',
    "UsersLogic.bolehHapus(",
    "UsersLogic.bolehEdit(",
    "UsersLogic.roleValue(",
  ].forEach((bagian) => {
    assert.equal(vue.includes(bagian), true, "Akun tidak punya " + bagian);
  });

  [
    "buatKlienSementara(",
    "dbUpsert(\"tabel_users\"",
    "dbUpdate(\"tabel_users\"",
    "supabase.rpc(\"hapus_akun\"",
  ].forEach((bagian) => {
    assert.equal(vue.includes(bagian), true, "Akun belum menyambung " + bagian);
  });

  const css = bacaFile("src/styles/style.css");
  assert.equal(css.includes(".akun-tabel {"), true);
  assert.equal(css.includes(".akun-aksi {"), true);
  assert.equal(css.includes(".akun-avatar {"), true);

  const store = bacaFile("src/scripts/offline-store.js");
  assert.equal(store.includes("export async function dbDeleteHard("), true);
  assert.equal(
    /export async function dbDeleteHard\([\s\S]*?_deleted/.test(store),
    false,
    "dbDeleteHard tidak boleh memakai penanda _deleted"
  );
});

test("hapus akun permanen memakai RPC dan membersihkan cache lokal", () => {
  const vue = bacaFile("src/views/UsersView.vue");
  const store = bacaFile("src/scripts/offline-store.js");

  assert.equal(vue.includes('supabase.rpc("hapus_akun", { target: akun.id })'), true);
  assert.equal(vue.includes('await OfflineStore.dbDeleteHard("tabel_users", akun.id)'), true);
  assert.equal(vue.includes("Akun dan profilnya berhasil dihapus permanen."), true);
  assert.equal(store.includes("setCache(table, cache.filter((r) => String(r.id) !== String(id)));"), true);
  assert.equal(bacaFile("src/scripts/supabase-client.js").includes("persistSession: false"), true);
});

test("logika akun memvalidasi tambah dan edit serta menyiapkan tampilan", () => {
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
    "src/views/DashboardView.vue",
    "src/scripts/laporan-logic.js",
    "src/views/KegiatanView.vue",
    "src/views/ExportView.vue",
    "src/scripts/dokumen-logic.js",
    "src/scripts/users-logic.js",
    "src/views/UsersView.vue",
    "src/components/AppHeader.vue",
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
  const vue = bacaFile("src/views/ExportView.vue");
  assert.equal(vue.includes("Laporan.bangunSheetSiswa(daftarSiswaMentah.value)"), true);
  assert.equal(vue.includes('Laporan.bangunBarisExcelKehadiran(\n'), true);
  assert.equal(vue.includes("data_absensi_irma_semua_bulan_"), true);
  assert.equal(vue.includes("Rekap Absensi"), true);
});

test("semua halaman memasang animasi umpan balik pada tombol", () => {
  const js = bacaFile("src/scripts/button-feedback.js");
  const css = bacaFile("src/styles/style.css");
  const main = bacaFile("src/main.js");
  assert.equal(js.includes('"tombol-klik-animasi"'), true);
  assert.equal(js.includes('target.closest("button")'), true);
  assert.equal(css.includes("button.tombol-klik-animasi"), true);
  assert.equal(css.includes("@keyframes tombolKlikTekan"), true);
  assert.equal(css.includes("@keyframes tombolKlikKilau"), true);
  assert.equal(main.includes('import "./scripts/button-feedback.js";'), true);
});

test("logika catatan login mendukung filter jam ini, hari ini, dan format Indonesia", () => {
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
  const vue = bacaFile("src/views/UsersView.vue");
  [
    'v-if="apakahAdmin"',
    "Riwayat Login Petugas",
    "filterLog",
    "daftarRiwayatLogin",
    "LoginLog.muatDariServer()",
    "LoginLog.filterLogin(",
  ].forEach((bagian) => {
    assert.equal(vue.includes(bagian), true, "Panel riwayat login tidak lengkap: " + bagian);
  });

  assert.equal(bacaFile("src/scripts/supabase-client.js").includes("catatAksesPetugas(session)"), true);
  assert.equal(bacaFile("src/views/LoginView.vue").includes("LoginLog.catatDiPerangkat("), true);
});

test("Update 12 merapikan teks, elemen, dan ukuran sentuh di tampilan mobile", () => {
  const css = bacaFile("src/styles/style.css");
  [
    "-webkit-text-size-adjust: 100%;",
    "font-size: 16px;",
    "min-height: 44px;",
    "min-height: 76px;",
    "92dvh",
    "grid-column: 1 / -1;",
    ".daftar-kartu {",
    ".daftar-kartu .kartu-isi {",
    ".daftar-kartu .kartu-ket {",
    ".daftar-kartu .kartu-aksi {",
    ".halaman-tabbar .rekap-tabel .rekap-aksi button {",
  ].forEach((bagian) => {
    assert.equal(css.includes(bagian), true, "Perapian mobile CSS belum ada: " + bagian);
  });

  [
    "src/views/SiswaView.vue",
    "src/views/TambahAbsensiView.vue",
    "src/views/RekapView.vue",
    "src/views/UsersView.vue",
    "src/views/StrukturView.vue",
    "src/views/DokumenView.vue",
    "src/views/ExportView.vue",
  ].forEach((nama) => {
    const vue = bacaFile(nama);
    assert.equal(vue.includes("px-3 py-5 sm:px-4 sm:py-8"), true, nama + " belum merapikan padding mobile");
    assert.match(vue, /min-h-\[(44|46|48)px\]/, nama + " belum memperbesar tombol sentuh mobile");
    assert.equal(vue.includes("text-xl sm:text-2xl font-bold"), true, nama + " belum merapikan ukuran brand mobile");
  });

  ["src/views/SiswaView.vue", "src/views/RekapView.vue", "src/views/UsersView.vue", "src/views/DokumenView.vue"].forEach((nama) => {
    assert.equal(bacaFile(nama).includes("p-5 sm:p-6"), true, nama + " belum merapikan padding modal mobile");
  });

  ["src/views/SiswaView.vue", "src/views/StrukturView.vue", "src/views/DokumenView.vue", "src/views/UsersView.vue", "src/views/ExportView.vue"].forEach((nama) => {
    assert.equal(bacaFile(nama).includes("daftar-kartu"), true, nama + " belum memakai kartu mobile yang rapi");
  });

  const login = bacaFile("src/views/LoginView.vue");
  ["p-5 sm:p-8", 'autocomplete="email"', 'autocomplete="current-password"', "min-h-[46px]"].forEach((bagian) => {
    assert.equal(login.includes(bagian), true, "Form login belum rapi di mobile: " + bagian);
  });
});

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
  const vue = bacaFile("src/views/ExportView.vue");
  [
    "Catatan Backup Otomatis Bulanan",
    "tidak perlu menekan tombol unduh",
    "tanggal 1 pukul 01.00 WIB",
    "Absen-NamaBulan-Tahun.xlsx",
    "Laporan.bulanBackupTanggalSatu",
    "1nS7WqpzWy1jPIVQbDX4Df1yFyII_7llq",
  ].forEach((bagian) => {
    assert.equal(vue.includes(bagian), true, "Catatan backup otomatis belum menyambung " + bagian);
  });

  [
    'id="backup-bulan"',
    'id="btn-backup-bulanan"',
    "Unduh Backup Excel",
    "irma_backup_bulanan",
    "simpanCatatanBackup(",
    "perbaruiStatusBackup()",
  ].forEach((bagian) => {
    assert.equal(vue.includes(bagian), false, "Backup manual tidak boleh tetap ada: " + bagian);
  });

  const dashboard = bacaFile("src/views/DashboardView.vue");
  assert.equal(dashboard.includes("Laporan.bulanBackupTanggalSatu"), true);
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
  const index = bacaFile("index.html");
  assert.equal(index.includes('href="/img/favicon.png"'), true);
  assert.equal(index.includes("/img/favicon.png"), true);

  ["src/components/AppHeader.vue", "src/views/LoginView.vue"].forEach((nama) => {
    const vue = bacaFile(nama);
    assert.equal(vue.includes('src="/img/logo.png"'), true, nama + " belum memakai logo.png");
    assert.equal(vue.includes("🕌"), false, nama + " masih memakai emoji masjid");
    assert.equal(vue.includes("🌐"), false, nama + " masih memakai emoji bola dunia");
  });

  assert.equal(fs.existsSync(path.join(akarProject, "public/img/logo.png")), true);
  assert.equal(fs.existsSync(path.join(akarProject, "public/img/favicon.png")), true);
});

test("PresensiAktif menyatukan petugas aktif per akun dengan format Indonesia", () => {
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
  assert.equal(status[0].user_id, "u1");

  const denganLog = Presensi.gabungkanStatusDenganLog(status, [
    { user_id: "u2", waktu: "2026-12-25T09:56:00.000Z" },
    { user_id: "u3", waktu: "2026-12-25T09:58:00.000Z" },
  ], akun.concat({ id: "u3", nama_petugas: "Siti", email: "siti@irma.id" }), sekarang, 10);
  assert.equal(Presensi.statusUntuk("u2", denganLog), "logout", "log login terbaru tidak boleh mengubah status logout");
  assert.equal(Presensi.statusUntuk("u3", denganLog), "online");
});

test("halaman Akun memantau status login petugas secara realtime dengan titik hijau/merah", () => {
  const vue = bacaFile("src/views/UsersView.vue");
  [
    "Status Login Petugas",
    "PresensiAktif.daftarStatus(semuaAkun.value)",
    "PresensiAktif.gabungkanStatusDenganLog(",
    "PresensiAktif.statusUntuk(akun.id, daftarStatusLogin.value)",
    "Sudah logout",
    'class="titik-status"',
    "daftarStatusLogin",
  ].forEach((bagian) => {
    assert.equal(vue.includes(bagian), true, "Panel realtime belum menyambung " + bagian);
  });

  const css = bacaFile("src/styles/style.css");
  assert.equal(css.includes(".titik-status.online"), true);
  assert.equal(css.includes(".titik-status.logout"), true);

  const klien = bacaFile("src/scripts/supabase-client.js");
  assert.equal(klien.includes("PresensiAktif.pasangKlien(supabase)"), true);
  assert.equal(klien.includes("PresensiAktif.mulai(session)"), true);
  assert.equal(klien.includes("PresensiAktif.hentikan()"), true);
  assert.equal(vue.includes("PresensiAktif.mulai(sesi.value)"), true);
});

test("App Script backup otomatis tidak diunggah ke repository", () => {
  const ignore = bacaFile(".gitignore");
  assert.equal(ignore.includes("apps-script/"), true, ".gitignore belum mengabaikan apps-script/");

  const readme = bacaFile("README.md");
  assert.equal(readme.includes("Google Apps Script"), true);
  assert.equal(readme.includes("tidak diunggah ke GitHub"), true);
  assert.equal(readme.includes("Script Properties"), true);

  const terlacak = execFileSync("git", ["ls-files", "*.gs"], { cwd: akarProject, encoding: "utf8" }).trim();
  assert.equal(terlacak, "", "Berkas .gs tidak boleh terlacak di git");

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

test("Update 15 memakai Tailwind CDN tanpa paket Tailwind lokal", () => {
  const index = bacaFile("index.html");
  const css = bacaFile("src/styles/style.css");
  const pkg = JSON.parse(bacaFile("package.json"));

  assert.equal(index.includes('<script src="https://cdn.tailwindcss.com"></script>'), true);
  assert.equal(css.includes("@tailwind"), false);
  assert.equal(pkg.devDependencies.tailwindcss, undefined);
  assert.equal(pkg.devDependencies.postcss, undefined);
  assert.equal(pkg.devDependencies.autoprefixer, undefined);
  assert.equal(fs.existsSync(path.join(akarProject, "tailwind.config.js")), false);
  assert.equal(fs.existsSync(path.join(akarProject, "postcss.config.js")), false);
});

test("animasi skeleton shimmer dipakai saat memuat data di seluruh halaman", () => {
  const css = bacaFile("src/styles/style.css");
  const komponen = bacaFile("src/components/SkeletonShimmer.vue");

  ["@keyframes skeletonShimmer", ".skeleton-shimmer", ".skeleton-kartu", ".skeleton-baris"].forEach((bagian) => {
    assert.equal(css.includes(bagian), true, "CSS skeleton belum menyambung " + bagian);
  });
  assert.equal(komponen.includes('aria-busy="true"'), true);

  [
    "DashboardView.vue",
    "SiswaView.vue",
    "TambahAbsensiView.vue",
    "RekapView.vue",
    "KegiatanView.vue",
    "ExportView.vue",
    "UsersView.vue",
    "StrukturView.vue",
    "DokumenView.vue",
  ].forEach((nama) => {
    const vue = bacaFile("src/views/" + nama);
    assert.equal(vue.includes('import SkeletonShimmer from "../components/SkeletonShimmer.vue"'), true, nama + " belum memasang skeleton");
    assert.equal(vue.includes("<SkeletonShimmer"), true, nama + " belum memakai skeleton shimmer");
    assert.equal(vue.includes("memuat = ref(true)"), true, nama + " belum punya status memuat");
    assert.equal(vue.includes("memuat.value = false"), true, nama + " belum mengakhiri status memuat");
  });
});

test("halaman Dokumen menampilkan progress ring fill segera setelah berkas dipilih", () => {
  const css = bacaFile("src/styles/style.css");
  const ring = bacaFile("src/components/ProgressRing.vue");
  const vue = bacaFile("src/views/DokumenView.vue");

  ["@keyframes progressRingFill", ".progress-ring", ".progress-ring-isian", ".progress-ring-teks"].forEach((bagian) => {
    assert.equal(css.includes(bagian), true, "CSS progress ring belum menyambung " + bagian);
  });
  assert.equal(ring.includes('role="progressbar"'), true);
  assert.equal(ring.includes(":stroke-dashoffset=\"potongan\""), true);

  [
    'import ProgressRing from "../components/ProgressRing.vue"',
    "persenSiap = ref(0)",
    "persenUnggah = ref(0)",
    "namaUnggah = ref(\"\")",
    '@change="pilihBerkas"',
    'const files = Array.from(event.target.files || [])',
    "event.target.value = \"\"",
    "timerSiap = animasiSiap(persenSiap, () => { timerSiap = null; })",
    '<ProgressRing :persen="persenSiap" gaya="panel" :selesai="persenSiap >= 100" />',
    '<ProgressRing :persen="persenUnggah" gaya="panel" :selesai="selesaiUnggah" />',
    "setInterval(",
    "clearInterval(timer)",
    "persenUnggah.value = 100",
  ].forEach((bagian) => {
    assert.equal(vue.includes(bagian), true, "Dokumen belum menyambung " + bagian);
  });

  assert.equal(vue.includes('<ProgressRing v-if="mengunggah"'), false);
  assert.equal(vue.includes('<ProgressRing v-if="menyimpanEdit"'), false);
  assert.equal(vue.indexOf('id="file-dokumen"') < vue.indexOf('<ProgressRing :persen="persenSiap" gaya="panel" :selesai="persenSiap >= 100" />'), true);
});

test("berkas ditahan di memori setelah dipilih dan baru terunggah saat tombol Unggah Dokumen diklik", () => {
  const vue = bacaFile("src/views/DokumenView.vue");

  [
    'const siapUnggah = ref(false)',
    'const berkasTerpilih = ref([])',
    "if (files.length > 0) unggah();",
    "if (berkas) simpanEdit();",
    '<form class="flex flex-col gap-3" @submit.prevent="unggah">',
    ':disabled="mengunggah || selesaiUnggah || berkasTerpilih.length === 0 || persenSiap < 100"',
    "hentikanSiapUnggah();",
    "hentikanSiapEdit();",
    "onUnmounted(",
    "persenSiapEdit = ref(0)",
    "timerSiapEdit = animasiSiap(persenSiapEdit, () => { timerSiapEdit = null; })",
    '<ProgressRing :persen="persenSiapEdit" gaya="panel" :selesai="persenSiapEdit >= 100" />',
  ].forEach((bagian) => {
    if (bagian.includes("if (files.length > 0) unggah();") || bagian.includes("if (berkas) simpanEdit();")) {
      assert.equal(vue.includes(bagian), false, "Unggah masih berjalan otomatis: " + bagian);
    } else {
      assert.equal(vue.includes(bagian), true, "Alur tahan di memori belum menyambung " + bagian);
    }
  });

  const fungsiPilih = vue.slice(vue.indexOf("function pilihBerkas("), vue.indexOf("async function unggah("));
  assert.equal(fungsiPilih.includes("unggah("), false);
  const fungsiPilihEdit = vue.slice(vue.indexOf("function pilihBerkasEdit("), vue.indexOf("async function unggah("));
  assert.equal(fungsiPilihEdit.includes("simpanEdit("), false);
});

test("halaman Input Absensi memakai combobox pencarian siswa", () => {
  const vue = bacaFile("src/views/TambahAbsensiView.vue");
  const css = bacaFile("src/styles/style.css");

  [
    'id="cari-siswa-combobox"',
    'role="combobox"',
    'aria-controls="combobox-siswa"',
    'id="combobox-siswa"',
    'role="listbox"',
    'role="option"',
    "cariSiswa(daftarSiswa.value, kataCariSiswa.value)",
    "function bukaCombobox(",
    "function tekanTombol(",
    'event.key === "ArrowDown"',
    'event.key === "Escape"',
    'event.key === "Enter"',
    "function pilihSiswa(",
  ].forEach((bagian) => {
    assert.equal(vue.includes(bagian), true, "Combobox belum menyambung " + bagian);
  });
  assert.equal(css.includes(".combobox-daftar {"), true);
});

test("setiap route halaman petugas punya menu di header", () => {
  const router = bacaFile("src/router/index.js");
  const header = bacaFile("src/components/AppHeader.vue");

  const rute = [...router.matchAll(/path: "(\/[a-z]+)"/g)].map((m) => m[1]);
  const menu = [...header.matchAll(/to: "(\/[a-z]+)"/g)].map((m) => m[1]);

  assert.equal(rute.length, 9);
  rute.forEach((path) => {
    assert.equal(menu.includes(path), true, path + " tidak punya menu di header");
  });
  assert.equal(header.includes('{ label: "Input Absensi", to: "/tambah" }'), true);
});

test("halaman login menampilkan nomor versi major dan minor saja", () => {
  const vue = bacaFile("src/views/LoginView.vue");
  const pkg = JSON.parse(bacaFile("package.json"));
  const versi = pkg.version.split(".").slice(0, 2).join(".");

  assert.equal(vue.includes('import pkg from "../../package.json"'), true);
  assert.equal(vue.includes('pkg.version.split(".").slice(0, 2).join(".")'), true);
  assert.equal(vue.includes("Versi {{ versiAplikasi }}"), true);
  assert.match(versi, /^\d+\.\d+$/);
  assert.equal(versi.includes("." + pkg.version.split(".")[2]), false);
});

test("riwayat login petugas tampil semua waktu secara bawaan termasuk catatan kemarin", () => {
  const vue = bacaFile("src/views/UsersView.vue");

  assert.equal(vue.includes('const filterLog = ref("semua");'), true);
  assert.equal(vue.includes('LoginLog.filterLogin(semuaLogLogin.value, filterLog.value)'), true);
  assert.equal(vue.includes('LoginLog.gabungkanLogin(lokal, serverLogCache.value)'), true);
  assert.equal(vue.indexOf('<option value="semua">Semua Waktu</option>') < vue.indexOf('<option value="hari_ini">Hari Ini</option>'), true);

  const kemarin = "2026-12-29T08:15:00.000Z";
  const hariIni = "2026-12-30T10:30:00.000Z";
  const daftar = LoginLog.gabungkanLogin(
    [{ id: "l1", user_id: "u1", nama_petugas: "Aisyah", waktu: kemarin }],
    [{ id: "l2", user_id: "u2", nama_petugas: "Budi", waktu: hariIni }],
  );
  const semua = LoginLog.filterLogin(daftar, "semua", hariIni);
  assert.equal(semua.length, 2);
  assert.equal(semua.some((item) => item.waktu === kemarin), true);
  assert.equal(LoginLog.filterLogin(daftar, "hari_ini", hariIni).length, 1);
});

test("Perbaikan unggah memperlihatkan progress sampai 100% dan status selesai sebelum direset", () => {
  const vue = bacaFile("src/views/DokumenView.vue");
  const ring = bacaFile("src/components/ProgressRing.vue");
  const css = bacaFile("src/styles/style.css");

  [
    'const selesaiUnggah = ref(false)',
    'const jumlahSelesaiUnggah = ref(0)',
    "persenUnggah.value = 100",
    "selesaiUnggah.value = true",
    "jumlahSelesaiUnggah.value = daftarHasil.length",
    "Selesai 100% — unggah berhasil",
    "Selesai 100% ✓",
    `:selesai="selesaiUnggah"`,
    "timerSelesai = setTimeout(",
    "hentikanSelesaiUnggah();",
    "hentikanSelesaiEdit();",
    "role=\"status\" aria-live=\"polite\"",
    'const selesaiEdit = ref(false)',
    'const pesanEdit = ref("")',
    "selesaiEdit.value = true",
    "Selesai 100% — perubahan tersimpan",
    ":selesai=\"selesaiEdit\"",
    "function tutupEdit()",
  ].forEach((bagian) => {
    assert.equal(vue.includes(bagian), true, "Status selesai 100% belum menyambung " + bagian);
  });

  assert.equal(ring.includes('selesai: { type: Boolean, default: false }'), true);
  assert.equal(ring.includes(':class="{ panel: gaya === \'panel\', selesai }"'), true);
  assert.equal(css.includes(".progress-ring.panel.selesai .progress-ring-isian {\n  animation: none;"), true);
  assert.equal(vue.indexOf("persenUnggah.value = 100") < vue.indexOf("selesaiUnggah.value = true"), true);
  assert.equal(vue.indexOf("selesaiUnggah.value = true") < vue.indexOf("timerSelesai = setTimeout("), true);
});

test("Perbaikan unggah 1 progress saat memilih berkas naik sekali sampai 100% tanpa kembali", () => {
  const vue = bacaFile("src/views/DokumenView.vue");

  [
    "pasang.value = 5;",
    "pasang.value = Math.min(100, pasang.value + 5);",
    "if (pasang.value >= 100) {",
    "clearInterval(timer);",
    "if (saatSelesai) saatSelesai();",
    '{{ persenSiap >= 100 ? `${berkasTerpilih.length} berkas siap diunggah 100%` : `Menyiapkan berkas... ${Math.round(persenSiap)}%` }}',
    '|| persenSiap < 100"',
    ':selesai="persenSiap >= 100"',
    '{{ persenSiapEdit >= 100 ? `${berkasPengganti?.name} siap disimpan 100%` : `Menyiapkan berkas... ${Math.round(persenSiapEdit)}%` }}',
    '|| persenSiapEdit < 100"',
    ':selesai="persenSiapEdit >= 100"',
  ].forEach((bagian) => {
    assert.equal(vue.includes(bagian), true, "Progress sekali jalan ke 100% belum menyambung " + bagian);
  });

  assert.equal(vue.includes("pasang.value >= 92 ? 8"), false);
  assert.equal(vue.includes("persenSiap.value = Math.min(92"), false);
});

test("halaman login memakai kembali card bawaan tanpa teks login pertama wajib online", () => {
  const vue = bacaFile("src/views/LoginView.vue");

  assert.equal(vue.includes("Login pertama wajib online"), false);
  assert.equal(vue.includes("sesi tetap aktif walau offline"), false);
  assert.equal(vue.includes("Versi {{ versiAplikasi }}"), true);
  assert.equal(vue.includes('class="kartu-login w-full max-w-sm md:max-w-lg mx-auto bg-white rounded-2xl shadow-xl border-t-4 border-emerald-600 p-5 sm:p-8"'), true);
  assert.equal(bacaFile("src/styles/style.css").includes(".kartu-login {\n  width: 100%;\n  max-width: 384px;"), true);
  assert.equal(vue.includes('class="text-center mb-6"'), true);
  assert.equal(vue.includes('class="w-16 h-16 bg-white border border-emerald-100 rounded-full flex items-center justify-center mx-auto mb-3 shadow-sm overflow-hidden"'), true);
  assert.equal(vue.includes('class="w-12 h-12 object-contain"'), true);
  assert.equal(vue.includes('class="text-xl font-bold text-gray-800"'), true);
  assert.equal(vue.includes('class="block text-sm font-medium text-gray-700 mb-1"'), true);
  assert.equal(vue.includes('class="w-full min-h-[46px] text-base border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-emerald-600 transisi"'), true);
  assert.equal(vue.includes('class="text-xs text-gray-400 text-center mt-3"'), true);
  assert.equal(vue.includes("rounded-xl"), false);

  const template = vue.slice(vue.indexOf("<template>"));
  const paragraf = [...template.matchAll(/<p\b[^>]*>([\s\S]*?)<\/p>/g)].map((m) => m[1].trim());
  assert.equal(paragraf.length, 3);
  assert.equal(paragraf[0], "Ikatan Remaja Masjid");
  assert.equal(paragraf[1].includes("{{ pesanError }}"), true);
  assert.equal(paragraf[2], "Versi {{ versiAplikasi }}");
});

test("Layout 3 membedakan lebar (width) card login desktop dan mobile tanpa mengubah tinggi", () => {
  const vue = bacaFile("src/views/LoginView.vue");
  const css = bacaFile("src/styles/style.css");
  const app = bacaFile("src/App.vue");

  assert.equal(vue.includes("kartu-login w-full max-w-sm md:max-w-lg mx-auto"), true);
  assert.equal(vue.includes("p-5 sm:p-8"), true);
  assert.equal(css.includes(".kartu-login {\n  width: 100%;\n  max-width: 384px;"), true);
  assert.equal(css.includes("@media (min-width: 768px) {\n  .kartu-login {\n    max-width: 512px;"), true);
  assert.equal(app.includes("flex items-center justify-center px-4 py-6"), true);

  ["md:p-10", "md:mb-8", "md:w-20", "md:h-20", "md:text-2xl", "md:space-y-5", "md:py-3", "md:mt-5", "md:px-8", "md:py-10"].forEach((bagian) => {
    assert.equal(vue.includes(bagian), false, "Perubahan tinggi masih ada: " + bagian);
    assert.equal(app.includes(bagian), false, "Perubahan jarak luar masih ada: " + bagian);
  });
});

test("badge bawaan Netlify disembunyikan lewat CSS global utama", () => {
  const main = bacaFile("src/main.js");
  const css = bacaFile("src/styles/style.css");

  assert.equal(main.includes('import "./styles/style.css"'), true);
  const aturan = 'iframe#nl-badge-frame,\niframe[src*="netlify"] {\n  display: none !important;\n  visibility: hidden !important;\n  pointer-events: none !important;\n}';
  assert.equal(css.includes(aturan), true);
  assert.equal(css.trimEnd().endsWith(aturan), true);
  assert.equal(fs.readdirSync(path.join(akarProject, "src")).some((nama) => nama.endsWith(".vue") && fs.readFileSync(path.join(akarProject, "src", nama), "utf8").includes("<style scoped")), false);
});
