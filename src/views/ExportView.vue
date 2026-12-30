<script setup>
import { computed, onMounted, ref } from "vue";
import { formatTanggalIndonesiaRekap, unduhWorkbook } from "../scripts/app-utils.js";
import * as Laporan from "../scripts/laporan-logic.js";
import * as OfflineStore from "../scripts/offline-store.js";
import { jumlahAntrean, online } from "../composables/useAplikasi.js";
import StatusJaringan from "../components/StatusJaringan.vue";
import SkeletonShimmer from "../components/SkeletonShimmer.vue";

const memuat = ref(true);
const sekarang = new Date();
const daftarAbsensiMentah = ref([]);
const daftarSiswaMentah = ref([]);
const filterBulan = ref(
  `${sekarang.getFullYear()}-${String(sekarang.getMonth() + 1).padStart(2, "0")}`,
);
const pesanExport = ref("");
const labelBackup = ref("");
const sumber = ref([]);

const semuaData = computed(() => {
  const petaSiswa = {};
  daftarSiswaMentah.value.forEach((s) => (petaSiswa[s.id] = s));
  return daftarAbsensiMentah.value.map((a) => {
    const dataSiswa = petaSiswa[a.siswa_id] || {};
    return {
      ...a,
      nama_siswa: dataSiswa.nama_siswa || a.nama_siswa || a.nama || "Tanpa Nama",
      kelas: dataSiswa.kelas || a.kelas || "-",
    };
  });
});

const bagianBulan = computed(() => {
  const [tahun, bulan] = (filterBulan.value || "").split("-");
  const indeks = Number(bulan) - 1;
  return {
    tahun,
    bulan,
    nama: Laporan.NAMA_BULAN[indeks] || "",
  };
});

const labelBulan = computed(() =>
  bagianBulan.value.nama ? `Hadir (${bagianBulan.value.nama} ${bagianBulan.value.tahun})` : "Hadir Pilihan",
);

const judulRekapBulanan = computed(() =>
  bagianBulan.value.nama
    ? `Rekap Bulanan Kehadiran (${bagianBulan.value.nama} ${bagianBulan.value.tahun} - Kelas XI & X)`
    : "Rekap Bulanan Kehadiran (Kelas XI & X)",
);

const rekapPeriode = computed(() => {
  const peta = {};
  semuaData.value.forEach((item) => {
    const statusVal = item.status_kehadiran || item.status || "";
    if (statusVal.toLowerCase() !== "hadir") return;
    const kelas = item.kelas || "";
    if (!Laporan.kelasTermasuk(kelas, "X") && !Laporan.kelasTermasuk(kelas, "XI")) return;
    const nama = item.nama_siswa;
    const key = `${nama}_${kelas}`;
    if (!peta[key]) peta[key] = { nama, kelas, total: 0 };
    peta[key].total += 1;
  });
  return Object.values(peta).sort((a, b) => b.total - a.total);
});

const dataBulanIni = computed(() => {
  const { tahun, bulan, nama } = bagianBulan.value;
  if (!tahun || !bulan) return [];
  return semuaData.value.filter((item) => {
    const tglStr = item.tanggal_kegiatan || item.tanggal || item.created_at || "";
    if (!tglStr) return false;
    const cocokFormatAngka = tglStr.includes(`${tahun}-${bulan}`);
    const cocokNamaBulan = tglStr.toLowerCase().includes(nama.toLowerCase()) && tglStr.includes(tahun);
    const statusVal = item.status_kehadiran || item.status || "";
    return (cocokFormatAngka || cocokNamaBulan) && statusVal.toLowerCase() === "hadir";
  });
});

const rekapBulanan = computed(() => {
  const peta = {};
  dataBulanIni.value.forEach((item) => {
    const kelas = item.kelas || "";
    if (!Laporan.kelasTermasuk(kelas, "X") && !Laporan.kelasTermasuk(kelas, "XI")) return;
    const nama = item.nama_siswa;
    const key = `${nama}_${kelas}`;
    if (!peta[key]) peta[key] = { nama, kelas, totalHadir: 0 };
    peta[key].totalHadir += 1;
  });
  return Object.values(peta).sort((a, b) => b.totalHadir - a.totalHadir);
});

const rincianUmum = computed(() => {
  const peta = {};
  dataBulanIni.value.forEach((item) => {
    const nama = item.nama_siswa;
    const kelas = item.kelas;
    const key = `${nama}_${kelas}`;
    if (!peta[key]) peta[key] = { nama, kelas, totalHadir: 0 };
    peta[key].totalHadir += 1;
  });
  return Object.values(peta).sort((a, b) => b.totalHadir - a.totalHadir);
});

function formatTerajin(hasil, kelas) {
  return hasil
    ? `${hasil.nama} (${hasil.kelas}) - ${hasil.total}x Hadir`
    : `Belum ada data Kelas ${kelas}`;
}

const topXi = computed(() =>
  formatTerajin(Laporan.hitungTerajin(daftarAbsensiMentah.value, daftarSiswaMentah.value, "XI", filterBulan.value), "XI"),
);
const topX = computed(() =>
  formatTerajin(Laporan.hitungTerajin(daftarAbsensiMentah.value, daftarSiswaMentah.value, "X", filterBulan.value), "X"),
);
const topXiPeriode = computed(() =>
  "Seluruh periode: " + formatTerajin(Laporan.hitungTerajin(daftarAbsensiMentah.value, daftarSiswaMentah.value, "XI", ""), "XI"),
);
const topXPeriode = computed(() =>
  "Seluruh periode: " + formatTerajin(Laporan.hitungTerajin(daftarAbsensiMentah.value, daftarSiswaMentah.value, "X", ""), "X"),
);

function exportSiswa() {
  if (!navigator.onLine) {
    alert("Export laporan butuh koneksi internet. Sambungkan ke internet dulu, ya.");
    return;
  }
  if (daftarSiswaMentah.value.length === 0) {
    alert("Belum ada data siswa untuk diekspor.");
    return;
  }
  const tanggalSekarang = new Date().toISOString().slice(0, 10);
  const namaFile = `data_siswa_irma_${tanggalSekarang}.xlsx`;
  unduhWorkbook(namaFile, [
    {
      nama: "Data Siswa",
      baris: Laporan.bangunSheetSiswa(daftarSiswaMentah.value),
      cols: [{ wch: 30 }, { wch: 14 }],
    },
  ]);
  pesanExport.value = `File "${namaFile}" berhasil diunduh.`;
}

function exportAbsensi() {
  if (!navigator.onLine) {
    alert("Export laporan butuh koneksi internet. Sambungkan ke internet dulu, ya.");
    return;
  }
  if (daftarAbsensiMentah.value.length === 0) {
    alert("Belum ada data absensi untuk diekspor.");
    return;
  }
  const barisExcel = Laporan.bangunBarisExcelKehadiran(
    daftarAbsensiMentah.value,
    daftarSiswaMentah.value,
    "",
  );
  if (barisExcel.length === 0) {
    alert("Belum ada data absensi untuk diekspor.");
    return;
  }
  const tanggalSekarang = new Date().toISOString().slice(0, 10);
  const namaFile = `data_absensi_irma_semua_bulan_${tanggalSekarang}.xlsx`;
  unduhWorkbook(namaFile, [
    {
      nama: "Rekap Absensi",
      baris: barisExcel,
      cols: [{ wch: 28 }, { wch: 14 }, { wch: 14 }, { wch: 28 }],
    },
  ]);
  pesanExport.value = `File "${namaFile}" berhasil diunduh.`;
}

onMounted(async () => {
  labelBackup.value = Laporan.bulanBackupTanggalSatu(sekarang).label;
  try {
    const [absensi, siswa] = await Promise.all([
      OfflineStore.dbSelect("tabel_absensi"),
      OfflineStore.dbSelect("tabel_siswa"),
    ]);
    daftarAbsensiMentah.value = Array.isArray(absensi) ? absensi : [];
    daftarSiswaMentah.value = Array.isArray(siswa) ? siswa : [];
    sumber.value = semuaData.value;
  } finally {
    memuat.value = false;
  }
});
</script>

<template>
  <main class="max-w-5xl mx-auto px-3 py-5 sm:px-4 sm:py-8">
    <div class="flex items-center justify-between mb-6 flex-wrap gap-2">
      <h1 class="text-xl sm:text-2xl font-bold text-gray-800">Export Laporan Absensi</h1>
      <StatusJaringan gaya="polos" />
    </div>

    <div class="bg-white rounded-2xl shadow p-4 sm:p-6 border border-gray-100">
      <div class="mb-5 bg-emerald-50/50 p-4 rounded-xl border border-emerald-100">
        <label for="filter-bulan" class="block text-xs font-semibold text-emerald-800 uppercase tracking-wide mb-1.5">Pilih Bulan & Tahun Statistik</label>
        <input id="filter-bulan" v-model="filterBulan" type="month" class="w-full px-3 py-2 bg-white border border-emerald-300 rounded-lg text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-emerald-600" />
      </div>

      <SkeletonShimmer v-if="memuat" tipe="kartu" :jumlah="4" />
      <template v-else>
      <div class="grid grid-cols-2 gap-3 sm:gap-4 mb-6">
        <div class="bg-emerald-50 rounded-xl p-3 sm:p-4 text-center">
          <p class="text-2xl sm:text-3xl font-bold text-emerald-700 mb-1">{{ semuaData.length }}</p>
          <p class="text-xs text-gray-500">Total Seluruh Data</p>
        </div>
        <div class="bg-emerald-50 rounded-xl p-3 sm:p-4 text-center">
          <p class="text-2xl sm:text-3xl font-bold text-emerald-700 mb-1">{{ dataBulanIni.length }}</p>
          <p class="text-xs text-gray-500">{{ labelBulan }}</p>
        </div>
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4 mb-6">
        <div class="bg-emerald-50/60 border border-emerald-100 rounded-xl p-3.5 sm:p-4 text-left">
          <p class="text-xs font-semibold text-emerald-800 uppercase tracking-wide mb-1">TERAJIN KELAS XI</p>
          <p class="text-sm font-bold text-gray-800 break-words">{{ topXi }}</p>
          <p class="text-xs text-gray-500 mt-1 break-words">{{ topXiPeriode }}</p>
        </div>
        <div class="bg-emerald-50/60 border border-emerald-100 rounded-xl p-4 text-left">
          <p class="text-xs font-semibold text-emerald-800 uppercase tracking-wide mb-1">TERAJIN KELAS X</p>
          <p class="text-sm font-bold text-gray-800 break-words">{{ topX }}</p>
          <p class="text-xs text-gray-500 mt-1 break-words">{{ topXPeriode }}</p>
        </div>
      </div>
      </template>

      <div class="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6 mb-6">
        <div>
          <h3 class="text-xs sm:text-sm font-bold text-gray-700 mb-2 leading-snug">Rekap Total Kehadiran (Kelas XI & X - Seluruh Periode)</h3>
          <div class="block sm:hidden daftar-kartu max-h-60 overflow-y-auto pr-1">
            <p v-if="rekapPeriode.length === 0" class="text-xs text-gray-400 text-center py-2">Belum ada data kehadiran Kelas XI & X.</p>
            <div v-for="item in rekapPeriode" :key="`kp_${item.nama}_${item.kelas}`" class="bg-emerald-50/40 border border-emerald-100 p-2.5 rounded-lg flex justify-between items-center">
              <div>
                <p class="text-xs font-bold text-gray-800">{{ item.nama }}</p>
                <p class="text-[11px] text-gray-500">Kelas: {{ item.kelas }}</p>
              </div>
              <span class="text-xs font-bold text-emerald-700 bg-emerald-100/70 px-2 py-1 rounded-md">{{ item.total }}x Hadir</span>
            </div>
          </div>
          <div class="hidden sm:block overflow-x-auto border border-gray-100 rounded-xl max-h-60 overflow-y-auto">
            <table class="w-full text-sm text-left">
              <thead class="bg-emerald-700 text-white sticky top-0">
                <tr>
                  <th class="px-3 py-2 font-medium">Nama Siswa</th>
                  <th class="px-3 py-2 font-medium">Kelas</th>
                  <th class="px-3 py-2 font-medium text-center">Total Hadir</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-gray-100">
                <tr v-if="rekapPeriode.length === 0"><td colspan="3" class="px-3 py-4 text-center text-gray-400">Belum ada data kehadiran untuk Kelas XI & X.</td></tr>
                <tr v-for="item in rekapPeriode" :key="`tp_${item.nama}_${item.kelas}`" class="hover:bg-emerald-50/50">
                  <td class="px-3 py-2 font-medium text-gray-800">{{ item.nama }}</td>
                  <td class="px-3 py-2 text-gray-600">{{ item.kelas }}</td>
                  <td class="px-3 py-2 text-center font-bold text-emerald-700">{{ item.total }}x Hadir</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <div>
          <h3 class="text-xs sm:text-sm font-bold text-gray-700 mb-2 leading-snug">{{ judulRekapBulanan }}</h3>
          <div class="block sm:hidden daftar-kartu max-h-60 overflow-y-auto pr-1">
            <p v-if="rekapBulanan.length === 0" class="text-xs text-gray-400 text-center py-2">Tidak ada data kehadiran Kelas XI & X di bulan ini.</p>
            <div v-for="item in rekapBulanan" :key="`kb_${item.nama}_${item.kelas}`" class="bg-emerald-50/40 border border-emerald-100 p-2.5 rounded-lg flex justify-between items-center">
              <div>
                <p class="text-xs font-bold text-gray-800">{{ item.nama }}</p>
                <p class="text-[11px] text-gray-500">Kelas: {{ item.kelas }}</p>
              </div>
              <span class="text-xs font-bold text-emerald-700 bg-emerald-100/70 px-2 py-1 rounded-md">{{ item.totalHadir }}x Hadir</span>
            </div>
          </div>
          <div class="hidden sm:block overflow-x-auto border border-gray-100 rounded-xl max-h-60 overflow-y-auto">
            <table class="w-full text-sm text-left">
              <thead class="bg-emerald-600 text-white sticky top-0">
                <tr>
                  <th class="px-3 py-2 font-medium">Nama Siswa</th>
                  <th class="px-3 py-2 font-medium">Kelas</th>
                  <th class="px-3 py-2 font-medium text-center">Jumlah Hadir</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-gray-100">
                <tr v-if="rekapBulanan.length === 0"><td colspan="3" class="px-3 py-4 text-center text-gray-400">Tidak ada data kehadiran Kelas XI & X di bulan ini.</td></tr>
                <tr v-for="item in rekapBulanan" :key="`tb_${item.nama}_${item.kelas}`" class="hover:bg-emerald-50/50">
                  <td class="px-3 py-2 font-medium text-gray-800">{{ item.nama }}</td>
                  <td class="px-3 py-2 text-gray-600">{{ item.kelas }}</td>
                  <td class="px-3 py-2 text-center font-bold text-emerald-700">{{ item.totalHadir }}x Hadir</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div class="mb-6">
        <h3 class="text-xs sm:text-sm font-bold text-gray-700 mb-2 leading-snug">Semua Rincian Data (Bulan Terpilih)</h3>
        <div class="block sm:hidden daftar-kartu max-h-60 overflow-y-auto pr-1">
          <p v-if="rincianUmum.length === 0" class="text-xs text-gray-400 text-center py-2">Tidak ada data di periode ini.</p>
          <div v-for="item in rincianUmum" :key="`kr_${item.nama}_${item.kelas}`" class="bg-gray-50 border border-gray-200 p-2.5 rounded-lg flex justify-between items-center">
            <div>
              <p class="text-xs font-bold text-gray-800">{{ item.nama }}</p>
              <p class="text-[11px] text-gray-500">Kelas: {{ item.kelas }}</p>
            </div>
            <span class="text-xs font-semibold text-gray-700 bg-gray-200/60 px-2 py-1 rounded-md">Hadir ({{ item.totalHadir }}x)</span>
          </div>
        </div>
        <div class="hidden sm:block overflow-x-auto border border-gray-100 rounded-xl max-h-60 overflow-y-auto">
          <table class="w-full text-sm text-left">
            <thead class="bg-gray-700 text-white sticky top-0">
              <tr>
                <th class="px-3 py-2 font-medium">Nama Siswa</th>
                <th class="px-3 py-2 font-medium">Kelas</th>
                <th class="px-3 py-2 font-medium text-center">Status</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-gray-100">
              <tr v-if="rincianUmum.length === 0"><td colspan="3" class="px-3 py-4 text-center text-gray-400">Tidak ada data di periode ini.</td></tr>
              <tr v-for="item in rincianUmum" :key="`tr_${item.nama}_${item.kelas}`" class="hover:bg-gray-50">
                <td class="px-3 py-2 font-medium text-gray-800">{{ item.nama }}</td>
                <td class="px-3 py-2 text-gray-600">{{ item.kelas }}</td>
                <td class="px-3 py-2 text-center font-semibold text-gray-700">Hadir ({{ item.totalHadir }}x)</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <p v-if="jumlahAntrean > 0" class="text-xs text-amber-600 mb-5 text-center">Termasuk data yang belum sinkron ke server</p>

      <div v-if="!online" class="mb-4 bg-red-50 text-red-600 text-sm px-4 py-2 rounded-lg border border-red-200 text-left">
        Export laporan butuh koneksi internet. Sambungkan kembali ke internet untuk mengunduh.
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <button type="button" :disabled="!online" class="w-full min-h-[48px] text-sm sm:text-base bg-white border border-emerald-600 text-emerald-700 hover:bg-emerald-50 font-semibold py-3 rounded-lg transisi disabled:bg-gray-100 disabled:text-gray-400 disabled:border-gray-200 disabled:cursor-not-allowed" @click="exportSiswa">Download Data Siswa</button>
        <button type="button" :disabled="!online" class="w-full min-h-[48px] text-sm sm:text-base bg-emerald-600 hover:bg-emerald-700 text-white font-semibold py-3 rounded-lg transisi disabled:bg-gray-300 disabled:cursor-not-allowed" @click="exportAbsensi">Download Data Absensi</button>
      </div>
      <p class="text-xs text-gray-500 mt-2 text-center">Data absensi diekspor sebagai rekap seluruh bulan dengan kolom Nama, Kelas, Keterangan, serta Tanggal dan hari.</p>
      <p v-if="pesanExport" class="text-sm text-emerald-600 font-medium mt-3 text-center">{{ pesanExport }}</p>

      <div class="mt-6 bg-emerald-50 border border-emerald-200 rounded-xl p-4 sm:p-5 text-left">
        <div class="flex items-start justify-between flex-wrap gap-2">
          <div>
            <h3 class="text-sm sm:text-base font-bold text-emerald-900">Catatan Backup Otomatis Bulanan</h3>
            <p class="text-xs text-emerald-800 mt-1 leading-relaxed">
              Backup berjalan <strong>otomatis</strong> lewat Google Apps Script setiap <strong>tanggal 1 pukul 01.00 WIB</strong>.
              File Excel <strong>Absen-NamaBulan-Tahun.xlsx</strong> langsung masuk ke folder Google Drive yang sudah disiapkan,
              jadi <strong>tidak perlu menekan tombol unduh</strong> di aplikasi ini.
            </p>
          </div>
          <span class="text-xs font-semibold text-emerald-800 bg-white border border-emerald-200 rounded-full px-2.5 py-1 whitespace-nowrap">Otomatis</span>
        </div>
        <p class="text-xs text-emerald-900 mt-3 leading-relaxed">
          Bulan terakhir yang dicatat: <strong>{{ labelBackup }}</strong>.
          <a href="https://drive.google.com/drive/folders/1nS7WqpzWy1jPIVQbDX4Df1yFyII_7llq?hl=ID" target="_blank" rel="noopener" class="font-semibold underline">Buka folder backup di Google Drive</a>.
        </p>
      </div>
    </div>
  </main>
</template>
