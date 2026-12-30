import * as XLSX from "xlsx";

const NAMA_BULAN_REKAP = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
];

function teksRekap(nilai) {
  return nilai === null || nilai === undefined ? "" : String(nilai);
}

export function formatTanggalIndonesiaRekap(nilai) {
  const bagian = teksRekap(nilai).slice(0, 10).split("-");
  if (bagian.length !== 3) return "";

  const index = Number(bagian[1]) - 1;
  if (!bagian[0] || index < 0 || index > 11 || !bagian[2]) return "";
  return Number(bagian[2]) + " " + NAMA_BULAN_REKAP[index] + " " + bagian[0];
}

export function cariRekapAbsensi(data, kataKunci) {
  const daftar = Array.isArray(data) ? data.slice() : [];
  const kunci = teksRekap(kataKunci).trim().toLowerCase();
  const urutTanggal = (a, b) =>
    teksRekap(b.tanggal_kegiatan).localeCompare(teksRekap(a.tanggal_kegiatan));

  if (!kunci) return daftar.sort(urutTanggal);

  const kata = kunci.split(/\s+/);
  return daftar
    .filter((item) => {
      const siswa = item && item.tabel_siswa ? item.tabel_siswa : {};
      const gabungan = [
        item && item.tanggal_kegiatan,
        formatTanggalIndonesiaRekap(item && item.tanggal_kegiatan),
        siswa.nama_siswa,
        siswa.kelas,
        item && item.status_kehadiran,
      ]
        .map(teksRekap)
        .join(" ")
        .toLowerCase();

      return kata.every((bagian) => gabungan.indexOf(bagian) !== -1);
    })
    .sort(urutTanggal);
}

export function cariSiswa(data, kataKunci) {
  const daftar = Array.isArray(data) ? data.slice() : [];
  const kunci = teksRekap(kataKunci).trim().toLowerCase();
  const urutNama = (a, b) => teksRekap(a.nama_siswa).localeCompare(teksRekap(b.nama_siswa));

  if (!kunci) return daftar.sort(urutNama);

  const kata = kunci.split(/\s+/);
  return daftar
    .filter((siswa) => {
      const gabungan = [teksRekap(siswa && siswa.nama_siswa), teksRekap(siswa && siswa.kelas)]
        .join(" ")
        .toLowerCase();
      return kata.every((bagian) => gabungan.indexOf(bagian) !== -1);
    })
    .sort(urutNama);
}

export function unduhExcel(namaFile, dataAbsensi) {
  const formattedData = dataAbsensi.map((item, index) => ({
    No: index + 1,
    Tanggal: formatTanggalIndonesiaRekap(item.tanggal_kegiatan) || "-",
    "Nama Siswa": item.tabel_siswa?.nama_siswa || "-",
    Kelas: item.tabel_siswa?.kelas || "-",
    "Status Kehadiran": item.status_kehadiran || "-",
  }));

  const worksheet = XLSX.utils.json_to_sheet(formattedData);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, "Laporan Absensi");

  worksheet["!cols"] = [
    { wch: 6 },
    { wch: 20 },
    { wch: 25 },
    { wch: 12 },
    { wch: 18 },
  ];

  XLSX.writeFile(workbook, namaFile);
}

export function unduhWorkbook(namaFile, sheetDefs) {
  const wb = XLSX.utils.book_new();
  sheetDefs.forEach(({ nama, baris, cols }) => {
    const ws = XLSX.utils.json_to_sheet(baris);
    if (cols) ws["!cols"] = cols;
    XLSX.utils.book_append_sheet(wb, ws, nama);
  });
  XLSX.writeFile(wb, namaFile);
}
