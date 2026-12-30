// ==========================================================
// tests/kegiatan.test.js
// Pengujian otomatis untuk fitur kegiatan kumpulan IRMA.
// Dijalankan dengan: bun test
// ==========================================================

import { test } from "bun:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

import * as Logic from "../src/scripts/kegiatan-logic.js";
import * as Struktur from "../src/scripts/struktur-logic.js";
import * as Dokumen from "../src/scripts/dokumen-logic.js";
import * as App from "../src/scripts/app-utils.js";

const akarProject = path.join(import.meta.dir, "..");

function bacaFile(relativePath) {
  return fs.readFileSync(path.join(akarProject, relativePath), "utf8");
}

test("validasi menerima data lengkap dan memangkas spasi", () => {
  const hasil = Logic.validasiKegiatan({
    judul_kumpulan: "  Kumpulan Irma November  ",
    tanggal_kegiatan: "2026-11-17",
    isi_kegiatan: "  Mengaji bareng dan evaluasi absensi.  ",
  });

  assert.equal(hasil.valid, true);
  assert.deepEqual(hasil.errors, {});
  assert.equal(hasil.data.judul_kumpulan, "Kumpulan Irma November");
  assert.equal(hasil.data.isi_kegiatan, "Mengaji bareng dan evaluasi absensi.");
});

test("validasi menolak field yang kosong", () => {
  const hasil = Logic.validasiKegiatan({});

  assert.equal(hasil.valid, false);
  assert.ok(hasil.errors.judul_kumpulan);
  assert.ok(hasil.errors.tanggal_kegiatan);
  assert.ok(hasil.errors.isi_kegiatan);
  assert.match(Logic.pesanPertama(hasil.errors), /Judul kumpulan wajib/);
});

test("validasi menolak tanggal yang tidak benar", () => {
  const tanggalSalah = Logic.validasiKegiatan({
    judul_kumpulan: "Kegiatan",
    tanggal_kegiatan: "2026-02-30",
    isi_kegiatan: "Isi kegiatan",
  });
  const formatSalah = Logic.validasiKegiatan({
    judul_kumpulan: "Kegiatan",
    tanggal_kegiatan: "17/11/2026",
    isi_kegiatan: "Isi kegiatan",
  });

  assert.equal(Logic.tanggalValid("2026-02-30"), false);
  assert.equal(Logic.tanggalValid("2026-11-17"), true);
  assert.equal(tanggalSalah.valid, false);
  assert.match(tanggalSalah.errors.tanggal_kegiatan, /tidak valid/);
  assert.equal(formatSalah.valid, false);
});

test("validasi membatasi panjang judul dan isi", () => {
  const hasil = Logic.validasiKegiatan({
    judul_kumpulan: "x".repeat(151),
    tanggal_kegiatan: "2026-11-17",
    isi_kegiatan: "y".repeat(5001),
  });

  assert.equal(hasil.valid, false);
  assert.match(hasil.errors.judul_kumpulan, /150 karakter/);
  assert.match(hasil.errors.isi_kegiatan, /5000 karakter/);
});

// ---------- FORMAT & KEAMANAN ----------

test("format tanggal memakai bahasa Indonesia", () => {
  assert.equal(Logic.formatTanggalIndonesia("2026-11-17"), "17 November 2026");
  assert.equal(Logic.formatTanggalIndonesia("2026-01-05"), "5 Januari 2026");
  assert.equal(Logic.formatTanggalIndonesia("2026-11-17T00:00:00Z"), "17 November 2026");
  assert.equal(Logic.formatTanggalIndonesia(""), "-");
  assert.equal(Logic.formatTanggalIndonesia("17/11/2026"), "-");
});

test("escapeHtml mencegah skrip ikut terbaca sebagai HTML", () => {
  const hasil = Logic.escapeHtml('<script>alert("x")</script>');
  assert.equal(hasil.includes("<script>"), false);
  assert.equal(hasil.includes("&lt;script&gt;"), true);
});

test("ringkasIsi memotong teks panjang", () => {
  assert.equal(Logic.ringkasIsi("pendek", 10), "pendek");
  assert.equal(Logic.ringkasIsi("abcdefghijkl", 5), "abcde...");
});

// ---------- URUTAN & RENDER ----------

test("urutanKegiatan menampilkan tanggal terbaru lebih dulu", () => {
  const data = [
    { id: 1, tanggal_kegiatan: "2026-10-01", created_at: "2026-10-01T08:00:00Z" },
    { id: 2, tanggal_kegiatan: "2026-11-17", created_at: "2026-11-17T08:00:00Z" },
    { id: 3, tanggal_kegiatan: "2026-11-17", created_at: "2026-11-17T09:00:00Z" },
  ];

  assert.deepEqual(
    Logic.urutanKegiatan(data).map((item) => item.id),
    [3, 2, 1]
  );
});

test("renderTabelKegiatan lolos dari injeksi HTML dan memuat tombol hapus", () => {
  const html = Logic.renderTabelKegiatan([
    {
      id: "42",
      judul_kumpulan: "<b>Judul</b>",
      tanggal_kegiatan: "2026-11-17",
      isi_kegiatan: "Isi & <script>alert(1)</script>",
      _pending: true,
    },
  ]);

  assert.equal(html.includes("<b>Judul</b>"), false);
  assert.equal(html.includes("&lt;b&gt;Judul&lt;/b&gt;"), true);
  assert.equal(html.includes("<script>"), false);
  assert.equal(html.includes("17 November 2026"), true);
  assert.equal(html.includes("data-hapus-kegiatan=\"42\""), true);
  assert.equal(html.includes("belum tersinkron"), true);
});

test("renderKartuKegiatan menghasilkan kartu untuk layar HP", () => {
  const html = Logic.renderKartuKegiatan([
    {
      id: "7",
      judul_kumpulan: "Kumpulan Akhir Bulan",
      tanggal_kegiatan: "2026-11-30",
      isi_kegiatan: "Evaluasi kegiatan bulanan.",
    },
  ]);

  assert.equal(html.includes("kegiatan-item"), true);
  assert.equal(html.includes("Kumpulan Akhir Bulan"), true);
  assert.equal(html.includes("30 November 2026"), true);
  assert.equal(html.includes("data-hapus-kegiatan=\"7\""), true);
});

// ---------- PENCARIAN KEGIATAN ----------

const kegiatanCariContoh = [
  {
    id: 1,
    judul_kumpulan: "Kumpulan Rutin November",
    tanggal_kegiatan: "2026-11-17",
    isi_kegiatan: "Mengaji bareng dan evaluasi absensi.",
  },
  {
    id: 2,
    judul_kumpulan: "Raker Pengurus",
    tanggal_kegiatan: "2026-10-05",
    isi_kegiatan: "Menyusun program kerja tahunan.",
  },
];

test("cariKegiatan mencocokkan judul, isi, dan kedua format tanggal", () => {
  const cari = (kata) => Logic.cariKegiatan(kegiatanCariContoh, kata).map((item) => item.id);

  assert.deepEqual(cari("rutin"), [1]);
  assert.deepEqual(cari("evaluasi"), [1]);
  assert.deepEqual(cari("2026-10-05"), [2]);
  assert.deepEqual(cari("5 Oktober 2026"), [2]);
  assert.deepEqual(cari("RUTIN"), [1]);
});

test("cariKegiatan mengharuskan semua kata kunci cocok", () => {
  assert.deepEqual(Logic.cariKegiatan(kegiatanCariContoh, "kumpulan evaluasi").map((item) => item.id), [1]);
  assert.deepEqual(Logic.cariKegiatan(kegiatanCariContoh, "kumpulan program"), []);
  assert.deepEqual(Logic.cariKegiatan(kegiatanCariContoh, "  Kumpulan   EVALUASI  ").map((item) => item.id), [1]);
});

test("cariKegiatan tanpa kata kunci mengembalikan semua data terurut", () => {
  assert.deepEqual(Logic.cariKegiatan(kegiatanCariContoh, "").map((item) => item.id), [1, 2]);
  assert.deepEqual(Logic.cariKegiatan(kegiatanCariContoh, "   ").map((item) => item.id), [1, 2]);
  assert.deepEqual(Logic.cariKegiatan(null, ""), []);
});

test("jabatan struktur organisasi lengkap dan terurut", () => {
  const daftar = Struktur.daftarJabatan();

  assert.deepEqual(daftar.map((j) => j.label), [
    "Ketua IRMA",
    "Wakil Ketua IRMA",
    "Sekretaris",
    "Bendahara",
    "Dakwah dan Pendidikan",
    "Media",
    "Seni",
    "Koordinator",
  ]);
});

test("validasi struktur meminta jabatan dan nama pengurus", () => {
  const kosong = Struktur.validasiStruktur({});
  assert.equal(kosong.valid, false);
  assert.ok(kosong.errors.jabatan);
  assert.ok(kosong.errors.nama_pengurus);

  const lengkap = Struktur.validasiStruktur({
    jabatan: "Ketua IRMA",
    nama_pengurus: "  Budi  ",
    kelas: " XI RPL 1 ",
    periode: " 2026/2027 ",
  });
  assert.equal(lengkap.valid, true);
  assert.equal(lengkap.data.nama_pengurus, "Budi");
  assert.equal(lengkap.data.kelas, "XI RPL 1");
});

test("data bersama tidak dibatasi akun yang login", () => {
  const data = [{ id: 1, nama: "Budi" }, { id: 2, nama: "Siti" }];
  assert.deepEqual(Struktur.dataBersama(data), data);
  assert.equal(Struktur.dataBersama(data) === data, false);
  assert.deepEqual(Struktur.dataBersama(null), []);
});

test("urutanStruktur menampilkan ketua lebih dulu", () => {
  const hasil = Struktur.urutanStruktur([
    { jabatan: "Bendahara", nama_pengurus: "D" },
    { jabatan: "Ketua IRMA", nama_pengurus: "A" },
    { jabatan: "Sekretaris", nama_pengurus: "C" },
  ]);
  assert.deepEqual(hasil.map((s) => s.nama_pengurus), ["A", "C", "D"]);
});

test("dataEditStruktur mengambil pengurus yang tepat", () => {
  const daftar = [
    { id: 1, jabatan: "Ketua IRMA", nama_pengurus: "A" },
    { id: 2, jabatan: "Media", nama_pengurus: "B" },
  ];
  assert.equal(Struktur.dataEditStruktur(daftar, 2).nama_pengurus, "B");
  assert.equal(Struktur.dataEditStruktur(daftar, "1").nama_pengurus, "A");
  assert.equal(Struktur.dataEditStruktur(daftar, 9), null);
  assert.equal(Struktur.dataEditStruktur(daftar, ""), null);
});

// ---------- PENCARIAN SISWA ----------

test("cariSiswa mencocokkan nama dan kelas tanpa membedakan huruf", () => {
  const data = [
    { nama_siswa: "Budi Santoso", kelas: "XI RPL 1" },
    { nama_siswa: "Siti Aminah", kelas: "X IPA 2" },
    { nama_siswa: "Andi Pratama", kelas: "XI RPL 2" },
  ];

  assert.deepEqual(App.cariSiswa(data, "siti").map((s) => s.nama_siswa), ["Siti Aminah"]);
  assert.deepEqual(App.cariSiswa(data, "xi rpl").map((s) => s.nama_siswa), ["Andi Pratama", "Budi Santoso"]);
  assert.deepEqual(App.cariSiswa(data, "andi rpl 2").map((s) => s.nama_siswa), ["Andi Pratama"]);
  assert.deepEqual(App.cariSiswa(data, "tidak ada"), []);
  assert.deepEqual(App.cariSiswa(data, "  ").map((s) => s.nama_siswa), ["Andi Pratama", "Budi Santoso", "Siti Aminah"]);
  assert.equal(App.cariSiswa(data, "") === data, false);
});

// ---------- DOKUMEN ----------

test("validasi dokumen meminta nama dan berkas", () => {
  const kosong = Dokumen.validasiDokumen({});
  assert.equal(kosong.valid, false);
  assert.ok(kosong.errors.nama_dokumen);
  assert.ok(kosong.errors.file);

  const lengkap = Dokumen.validasiDokumen({
    nama_dokumen: "  Proker IRMA  ",
    file: { name: "proker.docx", size: 2048, type: "application/msword" },
  });
  assert.equal(lengkap.valid, true);
  assert.equal(lengkap.data.nama_dokumen, "Proker IRMA");

  const dariBerkas = Dokumen.validasiDokumen({ file: { name: "proker.docx", size: 2048 } });
  assert.equal(dariBerkas.valid, true);
  assert.equal(dariBerkas.data.nama_dokumen, "proker.docx");
});

test("validasi edit dokumen meminta id dan berkas pengganti", () => {
  const kosong = Dokumen.validasiEditDokumen({});
  assert.equal(kosong.valid, false);
  assert.ok(kosong.errors.id);
  assert.ok(kosong.errors.file);

  const lengkap = Dokumen.validasiEditDokumen({
    id: 7,
    file: { name: "proker-baru.pdf", size: 4096 },
  });
  assert.equal(lengkap.valid, true);
  assert.equal(lengkap.data.id, "7");
});

test("formatUkuran dan ekstensi dokumen mudah dibaca", () => {
  assert.equal(Dokumen.formatUkuran(512), "512 B");
  assert.equal(Dokumen.formatUkuran(2048), "2 KB");
  assert.equal(Dokumen.formatUkuran(1536), "1.5 KB");
  assert.equal(Dokumen.formatUkuran(2 * 1024 * 1024), "2 MB");
  assert.equal(Dokumen.ekstensiDokumen("PROKER IRMA.docx"), "DOCX");
  assert.equal(Dokumen.ekstensiDokumen("tanpa-ekstensi"), "-");
});

test("susunPath dokumen aman dan unik", () => {
  const path1 = Dokumen.susunPath("user-1", "Proker IRMA 2026.docx", "1700000000000");
  const path2 = Dokumen.susunPath("user-1", "foto/../data.pdf", "1700000000001");
  assert.equal(path1, "user-1/1700000000000_Proker_IRMA_2026.docx");
  assert.equal(path2, "user-1/1700000000001_foto_.._data.pdf");
});

test("namaTampil dan cariDokumenById memakai data bersama", () => {
  const data = [
    { id: 1, nama_dokumen: "Proker", nama_file: "proker.docx" },
    { id: 2, nama_file: "absensi.pdf" },
  ];
  assert.equal(Dokumen.namaTampil(data[0]), "Proker");
  assert.equal(Dokumen.namaTampil(data[1]), "absensi.pdf");
  assert.equal(Dokumen.cariDokumenById(data, "2").nama_file, "absensi.pdf");
  assert.equal(Dokumen.cariDokumenById(data, "9"), null);
  assert.deepEqual(Dokumen.dataBersama(data), data);
  assert.equal(Dokumen.dataBersama(data) === data, false);
});

test("cariDokumen mencari nama, berkas, dan jenis dengan beberapa kata kunci", () => {
  const data = [
    { id: 1, nama_dokumen: "Proker IRMA", nama_file: "proker.docx", tipe_mime: "application/msword", created_at: "2026-12-01" },
    { id: 2, nama_dokumen: "Absensi", nama_file: "absensi.pdf", tipe_mime: "application/pdf", created_at: "2026-12-02" },
  ];

  assert.deepEqual(Dokumen.cariDokumen(data, "proker").map((d) => d.id), [1]);
  assert.deepEqual(Dokumen.cariDokumen(data, "pdf").map((d) => d.id), [2]);
  assert.deepEqual(Dokumen.cariDokumen(data, "absensi pdf").map((d) => d.id), [2]);
  assert.deepEqual(Dokumen.cariDokumen(data, "docx msword").map((d) => d.id), [1]);
  assert.deepEqual(Dokumen.cariDokumen(data, "tidak ada"), []);
  assert.deepEqual(Dokumen.cariDokumen(data, "").map((d) => d.id), [2, 1]);
  assert.equal(Dokumen.cariDokumen(data, "") === data, false);
});

// ---------- STRUKTUR FILE & ANTARMUKA ----------

// ---------- STRUKTUR FILE & ANTARMUKA VUE ----------

test("view kegiatan menghubungkan kolom pencarian ke logika dan export penuh", () => {
  const vue = bacaFile("src/views/KegiatanView.vue");
  const css = bacaFile("src/styles/style.css");

  assert.equal(vue.includes('id="cari-kegiatan"'), true);
  assert.equal(vue.includes('type="search"'), true);
  assert.equal(vue.includes("KegiatanLogic.cariKegiatan(semuaKegiatan.value, kataCari.value)"), true);
  assert.equal(vue.includes("Laporan.bangunDokumenProker(semuaKegiatan.value"), true);
  assert.equal(vue.includes("unduhDokumenDoc"), true);
  assert.equal(vue.includes("exportKeGoogleDokumen"), true);

  assert.equal(css.includes(".kegiatan-cari,\n.rekap-cari,\n.siswa-cari,\n.dokumen-cari {"), true);
  assert.equal(css.includes(".kegiatan-input-cari,\n.rekap-cari input,\n.siswa-cari input,\n.dokumen-cari input {"), true);
});

test("aplikasi Vue memakai Tailwind CDN dan memuat field kegiatan yang diminta", () => {
  const index = bacaFile("index.html");
  const vue = bacaFile("src/views/KegiatanView.vue");
  const css = bacaFile("src/styles/style.css");

  assert.equal(index.includes("cdn.tailwindcss"), true);
  assert.equal(css.includes("@tailwind"), false);
  assert.equal(index.includes("/src/main.js"), true);
  assert.equal(vue.includes('id="judul_kumpulan"'), true);
  assert.equal(vue.includes('id="tanggal_kegiatan"'), true);
  assert.equal(vue.includes('id="isi_kegiatan"'), true);
  assert.equal(vue.includes('class="kegiatan-tabel-wrap"'), true);
  assert.equal(vue.includes('class="kegiatan-kartu-list"'), true);
});

test("router dan header menyediakan menu Kegiatan untuk seluruh halaman petugas", () => {
  const router = bacaFile("src/router/index.js");
  const header = bacaFile("src/components/AppHeader.vue");

  assert.equal(router.includes('path: "/kegiatan"'), true);
  assert.equal(header.includes('{ label: "Kegiatan", to: "/kegiatan" }'), true);
});

test("source Vue dan HTML tidak memakai emoji atau ikon", () => {
  const daftar = [
    "index.html",
    "src/App.vue",
    "src/components/AppHeader.vue",
    "src/views/KegiatanView.vue",
    "src/views/UsersView.vue",
    "src/scripts/kegiatan-logic.js",
    "src/scripts/users-logic.js",
    "src/styles/style.css",
  ];
  const polaEmoji = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u;

  daftar.forEach((nama) => {
    assert.equal(polaEmoji.test(bacaFile(nama)), false, nama + " masih mengandung emoji");
  });
});
