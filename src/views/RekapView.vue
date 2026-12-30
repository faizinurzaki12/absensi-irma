<script setup>
import { computed, onMounted, ref } from "vue";
import { cariRekapAbsensi, formatTanggalIndonesiaRekap } from "../scripts/app-utils.js";
import * as OfflineStore from "../scripts/offline-store.js";
import StatusJaringan from "../components/StatusJaringan.vue";
import InfoAntrean from "../components/InfoAntrean.vue";
import SkeletonShimmer from "../components/SkeletonShimmer.vue";

const memuat = ref(true);
const semuaRekap = ref([]);
const kataCari = ref("");
const modalEdit = ref(false);
const editId = ref("");
const editTanggal = ref("");
const editStatus = ref("Hadir");

const warnaStatus = {
  Hadir: "bg-emerald-100 text-emerald-800",
  Sakit: "bg-amber-100 text-amber-800",
  Izin: "bg-blue-100 text-blue-800",
  Alfa: "bg-red-100 text-red-800",
};

const dataTampil = computed(() => cariRekapAbsensi(semuaRekap.value, kataCari.value));
const sedangMencari = computed(() => kataCari.value.trim().length > 0);

async function muat() {
  try {
    const [absensi, siswa] = await Promise.all([
      OfflineStore.dbSelect("tabel_absensi"),
      OfflineStore.dbSelect("tabel_siswa"),
    ]);
    const petaSiswa = {};
    siswa.forEach((s) => (petaSiswa[s.id] = s));
    semuaRekap.value = absensi.map((a) => ({ ...a, tabel_siswa: petaSiswa[a.siswa_id] || null }));
  } finally {
    memuat.value = false;
  }
}

function bukaEdit(item) {
  editId.value = item.id;
  editTanggal.value = item.tanggal_kegiatan || "";
  editStatus.value = item.status_kehadiran || "Hadir";
  modalEdit.value = true;
}

async function simpanEdit() {
  await OfflineStore.dbUpdate("tabel_absensi", editId.value, {
    tanggal_kegiatan: editTanggal.value,
    status_kehadiran: editStatus.value,
  });
  modalEdit.value = false;
  await muat();
}

async function hapus(id) {
  if (!confirm("Hapus data absensi ini?")) return;
  await OfflineStore.dbDelete("tabel_absensi", id);
  await muat();
}

onMounted(muat);
</script>

<template>
  <main class="max-w-5xl mx-auto px-3 py-5 sm:px-4 sm:py-8">
    <div class="flex items-center justify-between mb-6 flex-wrap gap-2">
      <h1 class="text-xl sm:text-2xl font-bold text-gray-800">Rekap Absensi</h1>
      <StatusJaringan />
    </div>

    <InfoAntrean />

    <div v-if="modalEdit" class="fixed inset-0 bg-black/40 flex items-center justify-center px-4 z-10">
      <div class="bg-white rounded-2xl shadow-xl p-5 sm:p-6 w-full max-w-sm">
        <h2 class="font-semibold text-gray-700 mb-4">Edit Absensi</h2>
        <form class="space-y-3" @submit.prevent="simpanEdit">
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">Tanggal</label>
            <input v-model="editTanggal" type="date" required class="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-emerald-600" />
          </div>
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">Status</label>
            <select v-model="editStatus" class="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-emerald-600">
              <option value="Hadir">Hadir</option>
              <option value="Sakit">Sakit</option>
              <option value="Izin">Izin</option>
              <option value="Alfa">Alfa</option>
            </select>
          </div>
          <div class="flex gap-2 pt-2">
            <button type="submit" class="flex-1 min-h-[44px] bg-emerald-600 hover:bg-emerald-700 text-white font-semibold py-2 rounded-lg transisi">Update</button>
            <button type="button" class="flex-1 min-h-[44px] bg-gray-200 hover:bg-gray-300 text-gray-700 font-semibold py-2 rounded-lg transisi" @click="modalEdit = false">Batal</button>
          </div>
        </form>
      </div>
    </div>

    <div class="bg-white rounded-2xl shadow border border-gray-100 p-4 mb-4">
      <div class="rekap-cari">
        <label for="cari-rekap">Cari Rekap</label>
        <input id="cari-rekap" v-model="kataCari" type="search" placeholder="Cari tanggal, nama, kelas, atau status..." autocomplete="off" />
        <span v-if="sedangMencari" class="rekap-cari-info">{{ dataTampil.length }} dari {{ semuaRekap.length }} data cocok</span>
      </div>
    </div>

    <div class="bg-white rounded-2xl shadow border border-gray-100 overflow-hidden">
      <SkeletonShimmer v-if="memuat" tipe="tabel" :jumlah="5" />
      <div v-else class="overflow-x-auto">
        <table class="rekap-tabel w-full text-sm">
          <thead class="bg-emerald-50 text-emerald-800">
            <tr>
              <th class="text-left px-4 py-3 font-semibold">Tanggal</th>
              <th class="text-left px-4 py-3 font-semibold">Nama Siswa</th>
              <th class="text-left px-4 py-3 font-semibold">Kelas</th>
              <th class="text-left px-4 py-3 font-semibold">Status</th>
              <th class="text-right px-4 py-3 font-semibold">Aksi</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-gray-100">
            <tr v-if="dataTampil.length === 0">
              <td colspan="5" class="text-center py-6 text-gray-400">
                {{ semuaRekap.length === 0 ? "Belum ada data absensi." : "Tidak ada data yang cocok dengan pencarian." }}
              </td>
            </tr>
            <tr v-for="a in dataTampil" :key="a.id">
              <td class="px-4 py-3 rekap-tanggal">{{ formatTanggalIndonesiaRekap(a.tanggal_kegiatan) || "-" }}</td>
              <td class="px-4 py-3">{{ a.tabel_siswa?.nama_siswa || "-" }} <span v-if="a._pending" class="text-xs text-amber-600">(belum sinkron)</span></td>
              <td class="px-4 py-3">{{ a.tabel_siswa?.kelas || "-" }}</td>
              <td class="px-4 py-3">
                <span class="rekap-status px-2.5 py-1 rounded-full text-xs font-semibold" :class="warnaStatus[a.status_kehadiran] || ''">{{ a.status_kehadiran }}</span>
              </td>
              <td class="rekap-aksi px-4 py-3 text-right space-x-2">
                <button type="button" class="text-emerald-700 font-semibold hover:underline" @click="bukaEdit(a)">Edit</button>
                <button type="button" class="text-red-600 font-semibold hover:underline" @click="hapus(a.id)">Hapus</button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </main>
</template>
