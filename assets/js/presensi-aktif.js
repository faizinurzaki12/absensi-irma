// ==========================================================
// assets/js/presensi-aktif.js
// Kehadiran petugas secara realtime memakai Supabase Presence.
// Setiap perangkat yang membuka aplikasi bergabung ke satu channel
// bersama, sehingga admin dapat melihat petugas yang sedang login
// dari HP/perangkat lain tanpa menunggu muat ulang halaman.
// Fungsi murninya dapat diuji langsung lewat Node.js.
// ==========================================================

(function (global) {
  "use strict";

  var NAMA_CHANNEL = "irma-presensi-petugas";
  var BATAS_AKTIF_MENIT = 10;
  var NAMA_BULAN = [
    "Januari", "Februari", "Maret", "April", "Mei", "Juni",
    "Juli", "Agustus", "September", "Oktober", "November", "Desember",
  ];

  var kanal = null;
  var penggunaChannel = null;
  var dataPresensi = [];
  var pendengar = [];

  function teks(nilai) {
    return nilai === null || nilai === undefined ? "" : String(nilai).trim();
  }

  function duaAngka(nilai) {
    return String(nilai).padStart(2, "0");
  }

  function keTanggal(nilai) {
    if (nilai instanceof Date) return isNaN(nilai.getTime()) ? null : nilai;
    var sumber = teks(nilai);
    if (!sumber) return null;
    var tanggal = new Date(sumber);
    return isNaN(tanggal.getTime()) ? null : tanggal;
  }

  /** Format waktu Indonesia, mis. "25 Desember 2026, 08.30". */
  function formatWaktu(nilai) {
    var tanggal = keTanggal(nilai);
    if (!tanggal) return "-";
    return (
      tanggal.getDate() + " " + NAMA_BULAN[tanggal.getMonth()] + " " + tanggal.getFullYear() +
      ", " + duaAngka(tanggal.getHours()) + "." + duaAngka(tanggal.getMinutes())
    );
  }

  function petaAkun(daftarAkun) {
    var peta = {};
    (Array.isArray(daftarAkun) ? daftarAkun : []).forEach(function (akun) {
      if (akun && akun.id !== undefined && akun.id !== null) peta[String(akun.id)] = akun;
    });
    return peta;
  }

  /**
   * Normalisasi state Presence / baris log menjadi daftar petugas aktif
   * yang unik per user_id, lengkap dengan nama, email, dan waktu mulai.
   * Batas menit dipakai bila sumber berasal dari log yang tidak otomatis
   * hilang saat perangkat ditutup.
   */
  function daftarPetugasAktif(daftarMentah, daftarAkun, sekarang, batasMenit) {
    var acuan = keTanggal(sekarang) || new Date();
    var peta = petaAkun(daftarAkun);
    var hasil = {};

    (Array.isArray(daftarMentah) ? daftarMentah : []).forEach(function (entri) {
      if (!entri) return;
      var userId = teks(entri.user_id);
      if (!userId) return;

      var akun = peta[userId] || {};
      var waktu = teks(entri.online_sejak) || teks(entri.waktu) || teks(entri.terakhir_dilihat);
      var tanggal = keTanggal(waktu);
      if (batasMenit && (!tanggal || acuan.getTime() - tanggal.getTime() > batasMenit * 60 * 1000)) {
        return;
      }

      var nama = teks(akun.nama_petugas || entri.nama_petugas) || "Petugas";
      var email = teks(akun.email || entri.email);
      if (!hasil[userId]) {
        hasil[userId] = {
          user_id: userId,
          nama_petugas: nama,
          email: email,
          online_sejak: waktu,
          online_sejak_tampil: formatWaktu(waktu),
        };
      } else if (tanggal && keTanggal(hasil[userId].online_sejak) && tanggal < keTanggal(hasil[userId].online_sejak)) {
        hasil[userId].online_sejak = waktu;
        hasil[userId].online_sejak_tampil = formatWaktu(waktu);
      }
    });

    return Object.keys(hasil).map(function (k) { return hasil[k]; }).sort(function (a, b) {
      return a.nama_petugas.localeCompare(b.nama_petugas, "id", { sensitivity: "base" });
    });
  }

  /** Gabungkan Presence realtime dengan fallback log login terbaru. */
  function gabungkanDenganLog(daftarPresensi, daftarLog, daftarAkun, sekarang, batasMenit) {
    var batas = typeof batasMenit === "number" ? batasMenit : BATAS_AKTIF_MENIT;
    var dariPresensi = daftarPetugasAktif(daftarPresensi, daftarAkun, sekarang);
    var dariLog = daftarPetugasAktif(daftarLog, daftarAkun, sekarang, batas);
    var sudah = {};
    dariPresensi.forEach(function (item) { sudah[item.user_id] = true; });
    return dariPresensi.concat(dariLog.filter(function (item) { return !sudah[item.user_id]; }))
      .sort(function (a, b) {
        return a.nama_petugas.localeCompare(b.nama_petugas, "id", { sensitivity: "base" });
      });
  }

  // ---------- Bagian browser (Supabase Realtime Presence) ----------
  function ambilStatePresensi() {
    if (!kanal || typeof kanal.presenceState !== "function") return [];
    var state = kanal.presenceState() || {};
    return Object.keys(state).reduce(function (akumulasi, kunci) {
      return akumulasi.concat(state[kunci] || []);
    }, []);
  }

  function bicara() {
    var daftar = daftarPetugasAktif(dataPresensi);
    pendengar.slice().forEach(function (cb) {
      try { cb(daftar); } catch (e) { /* abaikan listener rusak */ }
    });
  }

  function perbaruiDariPresensi() {
    dataPresensi = ambilStatePresensi();
    bicara();
  }

  /** Mulai melacak kehadiran perangkat ini di channel bersama. */
  function mulai(session, onPerubahan) {
    if (typeof onPerubahan === "function") {
      pendengar.push(onPerubahan);
      onPerubahan(daftarPetugasAktif(dataPresensi));
    }
    if (!session || !session.user) return;
    if (typeof supabase === "undefined" || !supabase || typeof supabase.channel !== "function") return;
    if (typeof navigator !== "undefined" && navigator.onLine === false) return;

    var user = session.user;
    var meta = {
      user_id: user.id,
      email: user.email || "",
      nama_petugas: (user.user_metadata && user.user_metadata.nama_petugas) || "",
      online_sejak: new Date().toISOString(),
    };

    if (kanal && penggunaChannel === user.id) return;
    if (kanal) hentikan();

    penggunaChannel = user.id;
    kanal = supabase.channel(NAMA_CHANNEL, {
      config: { presence: { key: user.id } },
    });

    kanal
      .on("presence", { event: "sync" }, perbaruiDariPresensi)
      .on("presence", { event: "join" }, perbaruiDariPresensi)
      .on("presence", { event: "leave" }, perbaruiDariPresensi)
      .subscribe(function (status) {
        if (status === "SUBSCRIBED" && kanal && typeof kanal.track === "function") {
          kanal.track(meta);
        }
      });
  }

  /** Hentikan pelacakan saat logout / menutup halaman. */
  function hentikan() {
    if (kanal && typeof supabase !== "undefined" && supabase && typeof supabase.removeChannel === "function") {
      try {
        if (typeof kanal.untrack === "function") kanal.untrack();
        supabase.removeChannel(kanal);
      } catch (e) {
        /* abaikan bila koneksi sudah terputus */
      }
    }
    kanal = null;
    penggunaChannel = null;
    dataPresensi = [];
    bicara();
  }

  function daftarHadir(daftarAkun, sekarang) {
    return daftarPetugasAktif(dataPresensi, daftarAkun, sekarang);
  }

  var api = {
    NAMA_CHANNEL: NAMA_CHANNEL,
    BATAS_AKTIF_MENIT: BATAS_AKTIF_MENIT,
    formatWaktu: formatWaktu,
    daftarPetugasAktif: daftarPetugasAktif,
    gabungkanDenganLog: gabungkanDenganLog,
    mulai: mulai,
    hentikan: hentikan,
    daftarHadir: daftarHadir,
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }
  if (global) {
    global.PresensiAktif = api;
  }
})(typeof window !== "undefined" ? window : globalThis);
