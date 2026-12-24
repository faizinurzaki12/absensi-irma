// ==========================================================
// assets/js/login-log.js
// Pencatatan waktu login petugas. Log disimpan di perangkat
// (localStorage) agar tetap berjalan offline, dan bila tersedia
// tabel tabel_login_log di Supabase, catatan juga dikirim ke
// server agar admin bisa melihat login dari perangkat lain.
// Fungsi murninya dapat diuji langsung lewat Node.js.
// ==========================================================

(function (global) {
  "use strict";

  var KUNCI_STORAGE = "irma_log_login";
  var BATAS_DUPLIKAT_MS = 5 * 60 * 1000;
  var NAMA_BULAN = [
    "Januari", "Februari", "Maret", "April", "Mei", "Juni",
    "Juli", "Agustus", "September", "Oktober", "November", "Desember",
  ];

  function teks(nilai) {
    return nilai === null || nilai === undefined ? "" : String(nilai).trim();
  }

  function duaAngka(nilai) {
    return String(nilai).padStart(2, "0");
  }

  /** Ubah cap waktu menjadi tanggal lokal (objek Date). */
  function keTanggal(nilai) {
    if (nilai instanceof Date) return isNaN(nilai.getTime()) ? null : nilai;
    var sumber = teks(nilai);
    if (!sumber) return null;
    var tanggal = new Date(sumber);
    return isNaN(tanggal.getTime()) ? null : tanggal;
  }

  /** Format tanggal + jam Indonesia, mis. "17 Desember 2026, 14.30". */
  function formatWaktuLogin(nilai) {
    var tanggal = keTanggal(nilai);
    if (!tanggal) return "-";
    return (
      tanggal.getDate() + " " + NAMA_BULAN[tanggal.getMonth()] + " " + tanggal.getFullYear() +
      ", " + duaAngka(tanggal.getHours()) + "." + duaAngka(tanggal.getMinutes())
    );
  }

  /** Kunci hari lokal "YYYY-MM-DD". */
  function kunciHari(nilai) {
    var tanggal = keTanggal(nilai);
    if (!tanggal) return "";
    return tanggal.getFullYear() + "-" + duaAngka(tanggal.getMonth() + 1) + "-" + duaAngka(tanggal.getDate());
  }

  /** Kunci jam lokal "YYYY-MM-DD HH". */
  function kunciJam(nilai) {
    var tanggal = keTanggal(nilai);
    if (!tanggal) return "";
    return kunciHari(tanggal) + " " + duaAngka(tanggal.getHours());
  }

  /** Urutkan catatan terbaru lebih dulu. */
  function urutkanLogin(daftar) {
    return (Array.isArray(daftar) ? daftar : []).slice().sort(function (a, b) {
      return teks(b.waktu).localeCompare(teks(a.waktu));
    });
  }

  /**
   * Catat satu login. Login berulang oleh user yang sama dalam jeda
   * singkat tidak dibuatkan baris ganda (mencegah duplikat saat
   * berpindah halaman).
   */
  function catatLogin(entri, daftar, sekarang) {
    var waktu = teks(entri && entri.waktu) || teks(sekarang) || new Date().toISOString();
    var userId = teks(entri && entri.user_id);
    var daftarSekarang = Array.isArray(daftar) ? daftar : [];
    var acuan = keTanggal(waktu) || new Date();
    var terakhir = null;

    for (var i = 0; i < daftarSekarang.length; i++) {
      var item = daftarSekarang[i];
      if (userId && teks(item.user_id) === userId) {
        terakhir = item;
        break;
      }
    }

    if (terakhir && Math.abs(acuan.getTime() - (keTanggal(terakhir.waktu) || acuan).getTime()) <= BATAS_DUPLIKAT_MS) {
      var diperbarui = daftarSekarang.map(function (item) {
        if (item === terakhir) {
          return {
            id: item.id,
            user_id: userId || teks(item.user_id),
            email: teks(entri && entri.email) || teks(item.email),
            nama_petugas: teks(entri && entri.nama_petugas) || teks(item.nama_petugas),
            waktu: item.waktu,
            terakhir_dilihat: waktu,
          };
        }
        return item;
      });
      return { daftar: urutkanLogin(diperbarui), entri: terakhir, baru: false };
    }

    var barisBaru = {
      id: teks(entri && entri.id) || "login_" + acuan.getTime() + "_" + Math.random().toString(36).slice(2, 8),
      user_id: userId,
      email: teks(entri && entri.email),
      nama_petugas: teks(entri && entri.nama_petugas),
      waktu: waktu,
      terakhir_dilihat: waktu,
    };
    return { daftar: urutkanLogin(daftarSekarang.concat([barisBaru])), entri: barisBaru, baru: true };
  }

  /** Filter catatan: "jam_ini", "hari_ini", atau "semua". */
  function filterLogin(daftar, filter, sekarang) {
    var acuan = sekarang || new Date().toISOString();
    var semua = urutkanLogin(daftar);
    if (filter === "jam_ini") {
      var jam = kunciJam(acuan);
      return semua.filter(function (item) { return kunciJam(item.waktu) === jam; });
    }
    if (filter === "hari_ini" || !filter) {
      var hari = kunciHari(acuan);
      return semua.filter(function (item) { return kunciHari(item.waktu) === hari; });
    }
    return semua;
  }

  /** Lengkapi nama & email dari daftar akun tabel_users. */
  function lengkapiNama(daftar, daftarAkun) {
    var peta = {};
    (Array.isArray(daftarAkun) ? daftarAkun : []).forEach(function (akun) {
      peta[String(akun.id)] = akun;
    });
    return urutkanLogin(daftar).map(function (item) {
      var akun = peta[String(item.user_id)] || {};
      return {
        id: item.id,
        user_id: item.user_id,
        nama_petugas: teks(akun.nama_petugas || item.nama_petugas) || "Petugas",
        email: teks(akun.email || item.email),
        waktu: item.waktu,
        terakhir_dilihat: item.terakhir_dilihat || item.waktu,
        waktu_tampil: formatWaktuLogin(item.waktu),
      };
    });
  }

  /** Gabungkan dua daftar catatan berdasarkan id tanpa duplikat. */
  function gabungkanLogin(daftarA, daftarB) {
    var peta = {};
    urutkanLogin(daftarA).concat(urutkanLogin(daftarB)).forEach(function (item) {
      var kunci = teks(item.id) || (teks(item.user_id) + "|" + teks(item.waktu));
      if (!peta[kunci]) peta[kunci] = item;
    });
    return urutkanLogin(Object.keys(peta).map(function (k) { return peta[k]; }));
  }

  // ---------- Bagian browser (localStorage + Supabase opsional) ----------
  function bacaLokal() {
    try {
      if (typeof localStorage === "undefined") return [];
      var mentah = localStorage.getItem(KUNCI_STORAGE);
      var hasil = mentah ? JSON.parse(mentah) : [];
      return Array.isArray(hasil) ? hasil : [];
    } catch (e) {
      return [];
    }
  }

  function simpanLokal(daftar) {
    try {
      if (typeof localStorage !== "undefined") {
        localStorage.setItem(KUNCI_STORAGE, JSON.stringify(daftar));
      }
    } catch (e) {
      /* penyimpanan penuh atau diblokir; abaikan */
    }
  }

  function catatDiPerangkat(entri) {
    var hasil = catatLogin(entri, bacaLokal());
    simpanLokal(hasil.daftar);
    if (typeof supabase !== "undefined" && supabase && supabase.from && hasil.baru) {
      try {
        supabase.from("tabel_login_log").insert({
          id: hasil.entri.id,
          user_id: hasil.entri.user_id,
          email: hasil.entri.email,
          nama_petugas: hasil.entri.nama_petugas,
          waktu: hasil.entri.waktu,
        }).then(function () {}, function () {});
      } catch (e) {
        /* tabel belum dibuat -> lokal tetap tercatat */
      }
    }
    return hasil.entri;
  }

  function muatDariServer() {
    if (typeof supabase === "undefined" || !supabase || typeof supabase.from !== "function") {
      return Promise.resolve([]);
    }
    try {
      return supabase.from("tabel_login_log").select("*").then(function (res) {
        return res && !res.error && Array.isArray(res.data) ? res.data : [];
      }, function () {
        return [];
      });
    } catch (e) {
      return Promise.resolve([]);
    }
  }

  var api = {
    KUNCI_STORAGE: KUNCI_STORAGE,
    formatWaktuLogin: formatWaktuLogin,
    kunciHari: kunciHari,
    kunciJam: kunciJam,
    urutkanLogin: urutkanLogin,
    catatLogin: catatLogin,
    filterLogin: filterLogin,
    lengkapiNama: lengkapiNama,
    gabungkanLogin: gabungkanLogin,
    bacaLokal: bacaLokal,
    simpanLokal: simpanLokal,
    catatDiPerangkat: catatDiPerangkat,
    muatDariServer: muatDariServer,
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }
  if (global) {
    global.LoginLog = api;
  }
})(typeof window !== "undefined" ? window : globalThis);
