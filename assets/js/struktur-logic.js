// ==========================================================
// assets/js/struktur-logic.js
// Logika murni untuk struktur organisasi IRMA dan aturan akses
// data bersama antar akun petugas. Tidak menyentuh DOM/Supabase
// supaya bisa diuji langsung dengan Node.js.
// ==========================================================

(function (global) {
  "use strict";

  /** Jabatan wajib yang harus tersedia pada struktur organisasi. */
  var JABATAN = [
    { kunci: "ketua_irma", label: "Ketua IRMA", urutan: 1 },
    { kunci: "wakil_ketua_irma", label: "Wakil Ketua IRMA", urutan: 2 },
    { kunci: "sekretaris", label: "Sekretaris", urutan: 3 },
    { kunci: "bendahara", label: "Bendahara", urutan: 4 },
    { kunci: "dakwah_pendidikan", label: "Dakwah dan Pendidikan", urutan: 5 },
    { kunci: "media", label: "Media", urutan: 6 },
    { kunci: "seni", label: "Seni", urutan: 7 },
    { kunci: "koordinator", label: "Koordinator", urutan: 8 },
  ];

  /** Ambil daftar jabatan dalam urutan organisasi. */
  function daftarJabatan() {
    return JABATAN.slice();
  }

  /**
   * Data bersama tidak pernah difilter berdasarkan akun yang login.
   * Fungsi ini memastikan akun mana pun mendapat isi yang sama.
   */
  function dataBersama(daftar) {
    return Array.isArray(daftar) ? daftar.slice() : [];
  }

  /** Bersihkan teks form. */
  function teks(nilai) {
    return nilai === null || nilai === undefined ? "" : String(nilai).trim();
  }

  /** Validasi form struktur organisasi. */
  function validasiStruktur(input) {
    var data = {
      jabatan: teks(input && input.jabatan),
      nama_pengurus: teks(input && input.nama_pengurus),
      kelas: teks(input && input.kelas),
      periode: teks(input && input.periode),
    };
    var errors = {};

    if (!data.jabatan) errors.jabatan = "Jabatan wajib dipilih.";
    if (!data.nama_pengurus) errors.nama_pengurus = "Nama pengurus wajib diisi.";
    if (data.nama_pengurus.length > 150) errors.nama_pengurus = "Nama pengurus maksimal 150 karakter.";
    if (data.kelas.length > 50) errors.kelas = "Kelas maksimal 50 karakter.";
    if (data.periode.length > 50) errors.periode = "Periode maksimal 50 karakter.";

    return {
      valid: Object.keys(errors).length === 0,
      errors: errors,
      data: data,
    };
  }

  /** Ambil satu baris pengurus untuk keperluan edit. */
  function dataEditStruktur(daftar, id) {
    if (id === null || id === undefined || String(id) === "") return null;
    return (
      (Array.isArray(daftar) ? daftar : []).find((baris) => String(baris && baris.id) === String(id)) || null
    );
  }

  /** Urutkan struktur berdasarkan urutan jabatan, bukan waktu input. */
  function urutanStruktur(daftar) {
    var peta = {};
    JABATAN.forEach(function (jabatan) {
      peta[jabatan.label] = jabatan.urutan;
      peta[jabatan.kunci] = jabatan.urutan;
    });

    return (Array.isArray(daftar) ? daftar.slice() : []).sort(function (a, b) {
      var uA = peta[a.jabatan] || a.urutan || 99;
      var uB = peta[b.jabatan] || b.urutan || 99;
      return uA - uB;
    });
  }

  var api = {
    JABATAN: JABATAN,
    daftarJabatan: daftarJabatan,
    dataBersama: dataBersama,
    validasiStruktur: validasiStruktur,
    dataEditStruktur: dataEditStruktur,
    urutanStruktur: urutanStruktur,
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }

  if (global) {
    global.StrukturLogic = api;
  }
})(typeof window !== "undefined" ? window : globalThis);
