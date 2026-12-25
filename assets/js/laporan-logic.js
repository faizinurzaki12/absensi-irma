// ==========================================================
// assets/js/laporan-logic.js
// Logika murni untuk rekap dokumen, Excel bulanan, dan ringkasan
// dashboard. Tidak menyentuh DOM/Supabase supaya mudah diuji.
// Di browser diekspos sebagai window.LaporanLogic.
// ==========================================================

(function (global) {
  "use strict";

  var NAMA_BULAN = [
    "Januari", "Februari", "Maret", "April", "Mei", "Juni",
    "Juli", "Agustus", "September", "Oktober", "November", "Desember",
  ];

  /** Samakan nilai menjadi teks bersih. */
  function teks(nilai) {
    return nilai === null || nilai === undefined ? "" : String(nilai).trim();
  }

  /** Amankan teks sebelum masuk ke HTML dokumen. */
  function escapeHtml(nilai) {
    return teks(nilai)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  /**
   * Cek apakah sebuah kelas termasuk jenjang yang diminta.
   * Regex dengan batas spasi/angka diakhir mencegah "XI" ikut
   * terhitung sebagai "X", dan "XII" ikut terhitung sebagai "XI".
   */
  function kelasTermasuk(kelas, target) {
    var nilai = teks(kelas).toUpperCase();
    if (target === "XII") return /^XII(\s|$|-)/.test(nilai);
    if (target === "XI") return /^XI(\s|$|-)/.test(nilai);
    if (target === "X") return /^X(\s|$|-)/.test(nilai);
    return false;
  }

  /** Gabungkan absensi dengan data siswa supaya nama & kelas tersedia. */
  function gabungkanAbsensiSiswa(absensiList, siswaList) {
    var petaSiswa = {};
    (Array.isArray(siswaList) ? siswaList : []).forEach(function (siswa) {
      petaSiswa[String(siswa.id)] = siswa;
    });

    return (Array.isArray(absensiList) ? absensiList : []).map(function (absensi) {
      var siswa = petaSiswa[String(absensi.siswa_id)] || {};
      return {
        nama_siswa: teks(siswa.nama_siswa || absensi.nama_siswa) || "Tanpa Nama",
        kelas: teks(siswa.kelas || absensi.kelas) || "-",
        tanggal_kegiatan: teks(absensi.tanggal_kegiatan || absensi.tanggal),
        status_kehadiran: teks(absensi.status_kehadiran || absensi.status),
        created_at: teks(absensi.created_at),
      };
    });
  }

  /** Cek apakah tanggal berada pada filter bulan "YYYY-MM". */
  function cocokBulan(tanggal, filterBulan) {
    if (!filterBulan) return true;
    return teks(tanggal).indexOf(filterBulan) === 0;
  }

  /** Label bulan Indonesia dari kunci "YYYY-MM". */
  function labelBulan(kunci) {
    var bagian = teks(kunci).split("-");
    var index = Number(bagian[1]) - 1;
    if (!bagian[0] || index < 0 || index > 11) return kunci || "-";
    return NAMA_BULAN[index] + " " + bagian[0];
  }

  /**
   * Urai tanggal mentah menjadi tahun, bulan (0-11), dan hari.
   * Cap waktu ISO dikonversi ke tanggal lokal agar tidak bergeser sehari
   * ketika disimpan dalam UTC (misalnya "2026-11-08T17:30:00Z").
   */
  function pecahTanggal(nilai) {
    var sumber = teks(nilai);
    if (!sumber) return null;

    var tahun;
    var bulan;
    var hari;

    if (sumber.indexOf("T") !== -1) {
      var parsed = new Date(sumber);
      if (isNaN(parsed.getTime())) return null;
      tahun = parsed.getFullYear();
      bulan = parsed.getMonth();
      hari = parsed.getDate();
    } else {
      var bagian = sumber.slice(0, 10).split("-");
      if (bagian.length !== 3) return null;
      tahun = Number(bagian[0]);
      bulan = Number(bagian[1]) - 1;
      hari = Number(bagian[2]);
    }

    if (!tahun || bulan < 0 || bulan > 11 || !hari) return null;
    return { tahun: tahun, bulan: bulan, hari: hari };
  }

  /** Susun teks tanggal lengkap, misalnya "17 November 2026". */
  function susunTanggal(bagian) {
    return bagian.hari + " " + NAMA_BULAN[bagian.bulan] + " " + bagian.tahun;
  }

  /** Format tanggal Indonesia untuk seluruh tampilan, tabel, dan dokumen. */
  function formatTanggalIndonesia(nilai) {
    var bagian = pecahTanggal(nilai);
    return bagian ? susunTanggal(bagian) : "-";
  }

  /**
   * Format tanggal ringkas untuk aktivitas dashboard. Tanggal hari ini
   * ditampilkan sebagai "Hari ini" agar cap waktu ISO seperti
   * "2026-11-09T12:34:56" tidak muncul di layar.
   */
  function formatTanggalRingkas(nilai) {
    var bagian = pecahTanggal(nilai);
    if (!bagian) return "-";

    var sekarang = new Date();
    var hariIni = Date.UTC(sekarang.getFullYear(), sekarang.getMonth(), sekarang.getDate());
    var tanggal = Date.UTC(bagian.tahun, bagian.bulan, bagian.hari);
    if (tanggal === hariIni) return "Hari ini";

    return susunTanggal(bagian);
  }

  var NAMA_HARI = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];

  /** Nama hari Indonesia dari tanggal. */
  function namaHari(nilai) {
    var sumber = teks(nilai);
    if (!sumber) return "-";
    var tanggal;
    if (sumber.indexOf("T") !== -1) {
      tanggal = new Date(sumber);
    } else {
      var bagian = sumber.slice(0, 10).split("-");
      if (bagian.length !== 3) return "-";
      tanggal = new Date(Number(bagian[0]), Number(bagian[1]) - 1, Number(bagian[2]));
    }
    if (isNaN(tanggal.getTime())) return "-";
    return NAMA_HARI[tanggal.getDay()];
  }

  /** Format tanggal lengkap beserta nama hari, misalnya "Senin, 17 November 2026". */
  function formatTanggalHari(nilai) {
    var tanggal = formatTanggalIndonesia(nilai);
    var hari = namaHari(nilai);
    if (tanggal === "-" || hari === "-") return tanggal;
    return hari + ", " + tanggal;
  }

  /** Urutan jenjang kelas agar X, XI, XII tersusun benar. */
  function urutanJenjang(kelas) {
    var nilai = teks(kelas).toUpperCase();
    if (/^XII(\s|$|-)/.test(nilai)) return 3;
    if (/^XI(\s|$|-)/.test(nilai)) return 2;
    if (/^X(\s|$|-)/.test(nilai)) return 1;
    return 9;
  }

  /** Ambil daftar bulan yang ada pada data, atau bulan yang sedang difilter. */
  function daftarBulan(absensiList, siswaList, filterBulan) {
    if (filterBulan) return [{ kunci: filterBulan, label: labelBulan(filterBulan) }];

    var kunci = {};
    gabungkanAbsensiSiswa(absensiList, siswaList).forEach(function (row) {
      var bulan = row.tanggal_kegiatan.slice(0, 7);
      if (bulan) kunci[bulan] = true;
    });

    return Object.keys(kunci).sort().map(function (item) {
      return { kunci: item, label: labelBulan(item) };
    });
  }

  /**
   * Bangun satu sheet Excel berisi daftar lengkap semua siswa.
   * Diurutkan dari kelas X, XI, lalu XII; kolom ID tidak disertakan.
   */
  function bangunSheetSiswa(siswaList) {
    var data = (Array.isArray(siswaList) ? siswaList : []).slice();
    data.sort(function (a, b) {
      var ja = urutanJenjang(a.kelas);
      var jb = urutanJenjang(b.kelas);
      if (ja !== jb) return ja - jb;
      var ka = teks(a.kelas).localeCompare(teks(b.kelas), "id", { numeric: true, sensitivity: "base" });
      if (ka !== 0) return ka;
      return teks(a.nama_siswa).localeCompare(teks(b.nama_siswa), "id", { sensitivity: "base" });
    });
    return data.map(function (s) {
      return {
        Nama: teks(s.nama_siswa) || "Tanpa Nama",
        Kelas: teks(s.kelas) || "-"
      };
    });
  }

  /**
   * Cari siswa paling rajin (status Hadir terbanyak) untuk satu jenjang.
   * filterBulan boleh kosong untuk seluruh periode.
   */
  function hitungTerajin(absensiList, siswaList, targetKelas, filterBulan) {
    var rekap = {};

    gabungkanAbsensiSiswa(absensiList, siswaList).forEach(function (row) {
      if (!kelasTermasuk(row.kelas, targetKelas)) return;
      if (row.status_kehadiran.toLowerCase() !== "hadir") return;
      if (!cocokBulan(row.tanggal_kegiatan, filterBulan)) return;

      var kunci = row.nama_siswa + "|" + row.kelas;
      if (!rekap[kunci]) {
        rekap[kunci] = { nama: row.nama_siswa, kelas: row.kelas, total: 0 };
      }
      rekap[kunci].total += 1;
    });

    var daftar = Object.keys(rekap).map(function (kunci) {
      return rekap[kunci];
    });

    daftar.sort(function (a, b) {
      if (b.total !== a.total) return b.total - a.total;
      return a.nama.localeCompare(b.nama);
    });

    return daftar.length > 0 ? daftar[0] : null;
  }

  /**
   * Rekap seluruh absensi untuk Excel: satu baris per catatan absensi.
   * Kolom: Nama, Kelas, Keterangan, Tanggal dan hari.
   * Diurutkan berdasarkan tanggal (terbaru dulu), lalu kelas (X-XII), lalu nama.
   */
  function bangunBarisExcelKehadiran(absensiList, siswaList, filterBulan) {
    var gabungan = gabungkanAbsensiSiswa(absensiList, siswaList);
    var baris = [];

    gabungan.forEach(function (row) {
      if (!cocokBulan(row.tanggal_kegiatan, filterBulan)) return;
      baris.push({
        Nama: row.nama_siswa,
        Kelas: row.kelas,
        Keterangan: row.status_kehadiran || "-",
        "Tanggal dan hari": formatTanggalHari(row.tanggal_kegiatan),
        _tanggal: teks(row.tanggal_kegiatan),
      });
    });

    baris.sort(function (a, b) {
      if (a._tanggal !== b._tanggal) return b._tanggal.localeCompare(a._tanggal);
      var ja = urutanJenjang(a.Kelas);
      var jb = urutanJenjang(b.Kelas);
      if (ja !== jb) return ja - jb;
      var ka = teks(a.Kelas).localeCompare(teks(b.Kelas), "id", { numeric: true, sensitivity: "base" });
      if (ka !== 0) return ka;
      return teks(a.Nama).localeCompare(teks(b.Nama), "id", { sensitivity: "base" });
    });

    return baris.map(function (row) {
      return {
        Nama: row.Nama,
        Kelas: row.Kelas,
        Keterangan: row.Keterangan,
        "Tanggal dan hari": row["Tanggal dan hari"],
      };
    });
  }

  /**
   * Susun dokumen Proker IRMA berawal dari struktur file
   "PROKER IRMA 2024.docx": pendahuluan, tujuan, sasaran, target,
   BAB II perencanaan dengan tabel kegiatan, lalu BAB III penutup.
   */
  function bangunDokumenProker(kegiatanList, opsi) {
    var pengaturan = opsi || {};
    var tahun = pengaturan.tahun || new Date().getFullYear();
    var daftar = Array.isArray(kegiatanList) ? kegiatanList : [];
    var grup = {};

    daftar.forEach(function (item) {
      var tanggal = teks(item.tanggal_kegiatan);
      var kunci = tanggal ? labelBulan(tanggal.slice(0, 7)) : "Tanpa Tanggal";
      if (!grup[kunci]) grup[kunci] = [];
      grup[kunci].push(item);
    });

    var bagianKegiatan = Object.keys(grup).map(function (namaBulan) {
      var baris = grup[namaBulan].map(function (item, index) {
        return (
          "<tr>" +
          "<td>" + (index + 1) + "</td>" +
          "<td>" + escapeHtml(item.judul_kumpulan) + "</td>" +
          "<td>" + formatTanggalIndonesia(item.tanggal_kegiatan) + "</td>" +
          "<td>" + escapeHtml(item.isi_kegiatan).replace(/\n/g, "<br />") + "</td>" +
          "</tr>"
        );
      }).join("");

      return (
        "<h3>Rekap Kegiatan: " + escapeHtml(namaBulan) + "</h3>" +
        '<table border="1" cellpadding="6" cellspacing="0">' +
        "<thead><tr><th>No</th><th>Judul Kumpulan</th><th>Tanggal</th><th>Isi Kegiatan</th></tr></thead>" +
        "<tbody>" + baris + "</tbody></table>"
      );
    }).join("");

    if (!bagianKegiatan) {
      bagianKegiatan = "<p>Belum ada kegiatan yang tercatat.</p>";
    }

    return (
      "<!DOCTYPE html><html><head><meta charset='UTF-8' />" +
      "<title>Proker IRMA " + tahun + "</title>" +
      "<style>body{font-family:Arial,sans-serif;font-size:12pt;line-height:1.5;}" +
      "h1,h2,h3{text-align:center;}h2{text-align:left;margin-top:24px;}" +
      "table{width:100%;border-collapse:collapse;margin-bottom:16px;}" +
      "th,td{border:1px solid #000;padding:6px;vertical-align:top;}" +
      "th{background:#ecfdf5;}p{text-align:justify;}</style></head><body>" +
      "<h1>PROGRAM KERJA EKSTRAKURIKULER IRMA</h1>" +
      "<h1>SMK NEGERI 4 TASIKMALAYA</h1>" +
      "<h2>TAHUN " + tahun + "</h2>" +
      "<h2>Pendahuluan</h2>" +
      "<p>Dokumen ini disusun sebagai acuan pelaksanaan program kerja ekstrakurikuler Ikatan Remaja Masjid (IRMA). " +
      "Isian kegiatan di bawah ini diambil langsung dari data yang tercatat pada sistem absensi IRMA.</p>" +
      "<h2>Tujuan</h2>" +
      "<p>Mengembangkan potensi anggota, memperkuat koordinasi pengurus, serta menyediakan laporan kegiatan yang rapi dan dapat dipertanggungjawabkan.</p>" +
      "<h2>Sasaran</h2>" +
      "<p>Seluruh anggota ekstrakurikuler IRMA, pengurus, pembina, dan pemangku kepentingan di lingkungan sekolah.</p>" +
      "<h2>Indikator Keberhasilan (Target)</h2>" +
      "<p>Terencananya dan terlaksananya kegiatan IRMA, serta tersedianya rekap kehadiran dan dokumentasi setiap kegiatan.</p>" +
      "<h2>BAB II PERENCANAAN</h2>" +
      "<h2>Rencana Kegiatan</h2>" +
      bagianKegiatan +
      "<h2>Rencana Anggaran (Biaya)</h2>" +
      "<p>Menyesuaikan Rencana Kegiatan dan Anggaran Sekolah (RKAS) pada tahun berjalan.</p>" +
      "<h2>BAB III PENUTUP</h2>" +
      "<p>Program kerja ini menjadi pedoman pelaksanaan kegiatan dan dapat dikembangkan lebih lanjut sesuai kondisi sekolah.</p>" +
      "</body></html>"
    );
  }

  /** Ringkasan angka dan aktivitas terbaru untuk halaman dashboard. */
  function ringkasanSistem(data) {
    var sumber = data || {};
    var siswa = Array.isArray(sumber.siswa) ? sumber.siswa : [];
    var absensi = Array.isArray(sumber.absensi) ? sumber.absensi : [];
    var kegiatan = Array.isArray(sumber.kegiatan) ? sumber.kegiatan : [];
    var users = Array.isArray(sumber.users) ? sumber.users : [];

    var absensiLengkap = gabungkanAbsensiSiswa(absensi, siswa);

    var totalHadir = absensiLengkap.filter(function (item) {
      return item.status_kehadiran.toLowerCase() === "hadir";
    }).length;

    var aktivitas = [];
    absensiLengkap.forEach(function (item) {
      var hadir = item.status_kehadiran.toLowerCase() === "hadir";
      var waktu = teks(item.created_at || item.tanggal_kegiatan);

      // Nama dan kelas tetap jadi label; status kehadiran dipisah agar
      // mudah ditampilkan sebagai penanda di dashboard.
      aktivitas.push({
        waktu: waktu,
        tanggal: formatTanggalRingkas(waktu),
        label: item.nama_siswa + " (" + item.kelas + ")",
        status: hadir ? "Hadir" : "Tidak Hadir",
        hadir: hadir,
      });
    });
    kegiatan.forEach(function (item) {
      var waktu = teks(item.created_at || item.tanggal_kegiatan);
      aktivitas.push({
        waktu: waktu,
        tanggal: formatTanggalRingkas(waktu),
        label: "Kegiatan " + teks(item.judul_kumpulan),
        status: "",
        hadir: null,
      });
    });
    aktivitas.sort(function (a, b) { return b.waktu.localeCompare(a.waktu); });

    return {
      totalSiswa: siswa.length,
      totalAbsensi: absensi.length,
      totalHadir: totalHadir,
      totalKegiatan: kegiatan.length,
      totalPetugas: users.length,
      aktivitasTerbaru: aktivitas.slice(0, 8),
    };
  }

  /**
   * Nama file backup bulanan sesuai permintaan: "Absen-NamaBulan-Tahun.xlsx".
   * Contoh: "Absen-November-2026.xlsx".
   */
  function namaFileBackup(bulanKunci) {
    var bagian = pecahTanggal(teks(bulanKunci) + "-01");
    if (!bagian) return "Absen-Bulan-Tahun.xlsx";
    return "Absen-" + NAMA_BULAN[bagian.bulan] + "-" + bagian.tahun + ".xlsx";
  }

  /**
   * Bulan yang wajib di-backup pada tanggal 1: bulan yang baru saja
   * berlalu. Dipakai untuk pengingat backup bulanan rutin.
   */
  function bulanBackupTanggalSatu(sekarang) {
    var acuan = sekarang instanceof Date ? sekarang : new Date();
    var tahun = acuan.getFullYear();
    var bulan = acuan.getMonth() - 1;
    if (bulan < 0) {
      bulan = 11;
      tahun -= 1;
    }
    var kunci = tahun + "-" + duaAngkaBulan(bulan + 1);
    return {
      kunci: kunci,
      bulan: bulan,
      tahun: tahun,
      nama: NAMA_BULAN[bulan],
      label: NAMA_BULAN[bulan] + " " + tahun,
      namaFile: namaFileBackup(kunci),
      hariIniTanggalSatu: acuan.getDate() === 1,
    };
  }

  function duaAngkaBulan(nilai) {
    return String(nilai).padStart(2, "0");
  }

  var api = {
    NAMA_BULAN: NAMA_BULAN,
    namaFileBackup: namaFileBackup,
    bulanBackupTanggalSatu: bulanBackupTanggalSatu,
    teks: teks,
    escapeHtml: escapeHtml,
    kelasTermasuk: kelasTermasuk,
    gabungkanAbsensiSiswa: gabungkanAbsensiSiswa,
    cocokBulan: cocokBulan,
    labelBulan: labelBulan,
    pecahTanggal: pecahTanggal,
    susunTanggal: susunTanggal,
    formatTanggalIndonesia: formatTanggalIndonesia,
    formatTanggalHari: formatTanggalHari,
    formatTanggalRingkas: formatTanggalRingkas,
    daftarBulan: daftarBulan,
    hitungTerajin: hitungTerajin,
    bangunSheetSiswa: bangunSheetSiswa,
    bangunBarisExcelKehadiran: bangunBarisExcelKehadiran,
    bangunDokumenProker: bangunDokumenProker,
    ringkasanSistem: ringkasanSistem,
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }
  if (global) {
    global.LaporanLogic = api;
  }
})(typeof window !== "undefined" ? window : globalThis);
