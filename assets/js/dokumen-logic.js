// ==========================================================
// assets/js/dokumen-logic.js
// Logika murni untuk halaman Dokumen IRMA: validasi unggah/edit,
// pencarian, format ukuran berkas, nama tampilan, dan path penyimpanan.
// Tidak menyentuh DOM/Supabase supaya bisa diuji dengan Node.js.
// ==========================================================

(function (global) {
  "use strict";

  var NAMA_BUCKET = "dokumen_irma";

  /** Bersihkan teks form. */
  function teks(nilai) {
    return nilai === null || nilai === undefined ? "" : String(nilai).trim();
  }

  /** Validasi form unggah dokumen. */
  function validasiDokumen(input) {
    var file = input && input.file ? input.file : null;
    var namaBerkas = file ? teks(file.name) : "";
    var data = {
      nama_dokumen: teks(input && input.nama_dokumen) || namaBerkas,
      file: file,
    };
    var errors = {};

    if (!data.nama_dokumen) errors.nama_dokumen = "Pilih berkas untuk diunggah.";
    if (data.nama_dokumen.length > 150) errors.nama_dokumen = "Nama berkas maksimal 150 karakter.";
    if (!namaBerkas) errors.file = "Pilih berkas untuk diunggah.";

    return {
      valid: Object.keys(errors).length === 0,
      errors: errors,
      data: data,
    };
  }

  /** Validasi form edit berkas dokumen. */
  function validasiEditDokumen(input) {
    var data = {
      id: teks(input && input.id),
      file: input && input.file ? input.file : null,
    };
    var errors = {};

    if (!data.id) errors.id = "Dokumen tidak ditemukan.";
    if (!data.file || !teks(data.file.name)) errors.file = "Pilih berkas pengganti.";

    return {
      valid: Object.keys(errors).length === 0,
      errors: errors,
      data: data,
    };
  }

  /** Tampilkan ukuran berkas dengan satuan yang mudah dibaca. */
  function formatUkuran(byte) {
    var angka = Number(byte);
    if (!isFinite(angka) || angka < 0) angka = 0;
    if (angka < 1024) return angka + " B";

    var kb = angka / 1024;
    if (kb < 1024) return kb.toFixed(1).replace(/\.0$/, "") + " KB";
    return (kb / 1024).toFixed(1).replace(/\.0$/, "") + " MB";
  }

  /** Ambil ekstensi berkas dalam huruf kapital. */
  function ekstensiDokumen(nama) {
    var bersih = teks(nama);
    var titik = bersih.lastIndexOf(".");
    if (titik === -1 || titik === bersih.length - 1) return "-";
    return bersih.slice(titik + 1).toUpperCase();
  }

  /** Nama yang dipakai pada daftar dokumen. */
  function namaTampil(dokumen) {
    if (!dokumen) return "Dokumen";
    return teks(dokumen.nama_dokumen) || teks(dokumen.nama_file) || "Dokumen";
  }

  /** Cari satu dokumen berdasarkan id untuk keperluan edit/hapus. */
  function cariDokumenById(daftar, id) {
    if (id === null || id === undefined || String(id) === "") return null;
    return (
      (Array.isArray(daftar) ? daftar : []).find((baris) => String(baris && baris.id) === String(id)) || null
    );
  }

  /**
   * Cari daftar dokumen berdasarkan nama dokumen, nama berkas, jenis,
   * atau ekstensi. Beberapa kata kunci harus semuanya cocok.
   */
  function cariDokumen(daftar, kataKunci) {
    var semua = dataBersama(daftar);
    var kunci = teks(kataKunci).toLowerCase();
    var urutTerbaru = function (a, b) {
      return String(b && b.created_at || "").localeCompare(String(a && a.created_at || ""));
    };

    if (!kunci) return semua.sort(urutTerbaru);

    var kata = kunci.split(/\s+/);
    return semua
      .filter(function (dokumen) {
        var item = dokumen || {};
        var gabungan = [
          namaTampil(item),
          teks(item.nama_file),
          teks(item.tipe_mime),
          ekstensiDokumen(item.nama_file || namaTampil(item)),
        ]
          .join(" ")
          .toLowerCase();
        return kata.every(function (bagian) {
          return gabungan.indexOf(bagian) !== -1;
        });
      })
      .sort(urutTerbaru);
  }

  /** Data dokumen bersifat bersama untuk seluruh akun petugas. */
  function dataBersama(daftar) {
    return Array.isArray(daftar) ? daftar.slice() : [];
  }

  /** Susun path storage yang aman dan unik per akun. */
  function susunPath(pengguna, namaFile, capWaktu) {
    var aman = teks(namaFile)
      .replace(/[^a-zA-Z0-9._-]+/g, "_")
      .replace(/^_+|_+$/g, "");
    var uid = teks(pengguna) || "umum";
    var cap = teks(capWaktu) || String(Date.now());
    return uid + "/" + cap + "_" + (aman || "dokumen");
  }

  var api = {
    NAMA_BUCKET: NAMA_BUCKET,
    validasiDokumen: validasiDokumen,
    validasiEditDokumen: validasiEditDokumen,
    formatUkuran: formatUkuran,
    ekstensiDokumen: ekstensiDokumen,
    namaTampil: namaTampil,
    cariDokumen: cariDokumen,
    cariDokumenById: cariDokumenById,
    dataBersama: dataBersama,
    susunPath: susunPath,
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }

  if (global) {
    global.DokumenLogic = api;
  }
})(typeof window !== "undefined" ? window : globalThis);
