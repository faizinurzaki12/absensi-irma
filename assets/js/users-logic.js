// ==========================================================
// assets/js/users-logic.js
// Logika murni untuk halaman Akun: validasi tambah/edit akun,
// data bersama, dan informasi akun yang sedang login.
// Tidak menyentuh DOM/Supabase supaya bisa diuji dengan Node.js.
// ==========================================================

(function (global) {
  "use strict";

  var ADMIN = 1;
  var PENGURUS = 2;

  /** Bersihkan teks form. */
  function teks(nilai) {
    return nilai === null || nilai === undefined ? "" : String(nilai).trim();
  }

  /** Cek format email sederhana yang cukup untuk form frontend. */
  function emailValid(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  }

  /** Normalisasi role: 1 = admin, 2 = pengurus ( bawaan ). */
  function roleValue(nilai) {
    var angka = Number(nilai);
    return angka === ADMIN ? ADMIN : PENGURUS;
  }

  /** Label role yang ditampilkan di tabel/kartu. */
  function peranTampil(role) {
    return roleValue(role) === ADMIN ? "Admin" : "Pengurus";
  }

  /**
   * Validasi form akun. Mode "tambah" meminta email dan password;
   * mode "edit" hanya mengubah nama petugas dan (untuk admin) role.
   */
  function validasiAkun(input, mode) {
    var tambah = mode !== "edit";
    var data = {
      id: teks(input && input.id),
      email: teks(input && input.email).toLowerCase(),
      password: input && input.password ? String(input.password) : "",
      nama_petugas: teks(input && input.nama_petugas),
      role: roleValue(input && input.role),
    };
    var errors = {};

    if (tambah) {
      if (!data.email) errors.email = "Email login wajib diisi.";
      else if (!emailValid(data.email)) errors.email = "Format email tidak valid.";
      if (data.password.length < 6) errors.password = "Password minimal 6 karakter.";
    }

    if (!data.nama_petugas) errors.nama_petugas = "Nama petugas wajib diisi.";
    if (data.nama_petugas.length > 100) errors.nama_petugas = "Nama petugas maksimal 100 karakter.";

    return {
      valid: Object.keys(errors).length === 0,
      errors: errors,
      data: data,
    };
  }

  /** Admin boleh menghapus akun lain; akun sendiri tidak boleh dihapus. */
  function bolehHapus(roleSaya, idSaya, akun) {
    if (roleValue(roleSaya) !== ADMIN) return false;
    if (!akun) return false;
    return String(akun.id) !== String(idSaya);
  }

  /**
   * Admin boleh mengubah siapa saja. Pengurus hanya boleh mengubah
   * pengurus lain (termasuk profilnya sendiri), bukan admin.
   */
  function bolehEdit(roleSaya, akun) {
    if (!akun) return false;
    if (roleValue(roleSaya) === ADMIN) return true;
    return roleValue(akun.role) !== ADMIN;
  }

  /** Salin daftar akun supaya pemanggil tidak mengubah data aslinya. */
  function dataBersama(daftar) {
    return (Array.isArray(daftar) ? daftar : []).map(function (akun) {
      return Object.assign({}, akun);
    });
  }

  /** Cari satu akun berdasarkan id. */
  function cariAkun(daftar, id) {
    if (id === null || id === undefined || String(id) === "") return null;
    return (
      (Array.isArray(daftar) ? daftar : []).find(function (akun) {
        return String(akun && akun.id) === String(id);
      }) || null
    );
  }

  /** Nama yang ditampilkan pada tabel maupun kartu. */
  function namaTampil(akun) {
    return teks(akun && akun.nama_petugas) || teks(akun && akun.email) || "Petugas";
  }

  /** Email yang ditampilkan; jatuh ke email sesi untuk akun sendiri. */
  function emailTampil(akun, sesiUser) {
    var tersimpan = teks(akun && akun.email);
    if (tersimpan) return tersimpan;
    if (sesiUser && String(akun && akun.id) === String(sesiUser.id)) {
      return teks(sesiUser.email) || "-";
    }
    return "-";
  }

  /** Urutkan akun: akun sendiri lebih dulu, lalu berdasarkan nama. */
  function urutkanAkun(daftar, idSaya) {
    return dataBersama(daftar).sort(function (a, b) {
      var aSaya = String(a.id) === String(idSaya) ? 0 : 1;
      var bSaya = String(b.id) === String(idSaya) ? 0 : 1;
      if (aSaya !== bSaya) return aSaya - bSaya;
      return namaTampil(a).localeCompare(namaTampil(b));
    });
  }

  /** Ringkasan akun yang sedang login untuk ditampilkan di halaman. */
  function infoAkunSaya(daftar, sesiUser) {
    var sesi = sesiUser || {};
    var akun = cariAkun(daftar, sesi.id) || {};
    return {
      id: teks(sesi.id),
      nama: namaTampil(Object.assign({}, akun, { nama_petugas: teks(akun.nama_petugas) || teks(sesi.user_metadata && sesi.user_metadata.nama_petugas) })),
      email: emailTampil(akun, sesi),
    };
  }

  /** Inisial nama untuk avatar akun. */
  function inisial(nama) {
    var kata = teks(nama).split(/\s+/).filter(Boolean);
    if (kata.length === 0) return "P";
    return (kata[0][0] + (kata[1] ? kata[1][0] : "")).toUpperCase();
  }

  var api = {
    ADMIN: ADMIN,
    PENGURUS: PENGURUS,
    roleValue: roleValue,
    peranTampil: peranTampil,
    bolehHapus: bolehHapus,
    bolehEdit: bolehEdit,
    validasiAkun: validasiAkun,
    dataBersama: dataBersama,
    cariAkun: cariAkun,
    namaTampil: namaTampil,
    emailTampil: emailTampil,
    urutkanAkun: urutkanAkun,
    infoAkunSaya: infoAkunSaya,
    inisial: inisial,
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }

  if (global) {
    global.UsersLogic = api;
  }
})(typeof window !== "undefined" ? window : globalThis);
