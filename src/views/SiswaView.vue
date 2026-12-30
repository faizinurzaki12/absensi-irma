<script setup>
import { computed, onMounted, onUnmounted, ref } from "vue";
import { cariSiswa } from "../scripts/app-utils.js";
import { supabase } from "../scripts/supabase-client.js";
import * as OfflineStore from "../scripts/offline-store.js";
import StatusJaringan from "../components/StatusJaringan.vue";
import InfoAntrean from "../components/InfoAntrean.vue";
import SkeletonShimmer from "../components/SkeletonShimmer.vue";

const memuat = ref(true);
const semuaSiswa = ref([]);
const kataCari = ref("");
const nama = ref("");
const kelas = ref("");
const modalEdit = ref(false);
const editId = ref("");
const editNama = ref("");
const editKelas = ref("");
let kanal = null;

const daftarTampil = computed(() => cariSiswa(semuaSiswa.value, kataCari.value));
const infoCari = computed(() =>
  kataCari.value.trim()
    ? `${daftarTampil.value.length} siswa ditemukan`
    : `${daftarTampil.value.length} siswa`,
);

async function muat() {
  try {
    semuaSiswa.value = await OfflineStore.dbSelect("tabel_siswa");
  } finally {
    memuat.value = false;
  }
}

async function tambah() {
  await OfflineStore.dbInsert("tabel_siswa", {
    nama_siswa: nama.value.trim(),
    kelas: kelas.value.trim(),
  });
  nama.value = "";
  kelas.value = "";
  await muat();
}

function bukaEdit(siswa) {
  editId.value = siswa.id;
  editNama.value = siswa.nama_siswa || "";
  editKelas.value = siswa.kelas || "";
  modalEdit.value = true;
}

async function simpanEdit() {
  await OfflineStore.dbUpdate("tabel_siswa", editId.value, {
    nama_siswa: editNama.value.trim(),
    kelas: editKelas.value.trim(),
  });
  modalEdit.value = false;
  await muat();
}

async function hapus(id) {
  if (!confirm("Hapus data siswa ini? Data absensi terkait juga akan terhapus.")) return;
  await OfflineStore.dbDelete("tabel_siswa", id);
  await muat();
}

onMounted(async () => {
  await muat();
  if (navigator.onLine) {
    kanal = supabase
      .channel("realtime-siswa")
      .on("postgres_changes", { event: "*", schema: "public", table: "tabel_siswa" }, muat)
      .subscribe();
  }
});

onUnmounted(() => {
  if (kanal) supabase.removeChannel(kanal);
});
</script>

<template>
  <main class="max-w-4xl mx-auto px-3 py-5 sm:px-4 sm:py-8">
    <div class="flex items-center justify-between mb-6 flex-wrap gap-2">
      <h1 class="text-xl sm:text-2xl font-bold text-gray-800">Manajemen Data Siswa</h1>
      <StatusJaringan />
    </div>

    <InfoAntrean />

    <div class="bg-white rounded-2xl shadow p-4 sm:p-6 border border-gray-100 mb-6">
      <h2 class="font-semibold text-gray-700 mb-3">Tambah Siswa Baru</h2>
      <form class="flex flex-col sm:flex-row gap-3" @submit.prevent="tambah">
        <input v-model="nama" type="text" required placeholder="Nama siswa" class="flex-1 border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-emerald-600 transisi" />
        <input v-model="kelas" type="text" required placeholder="Kelas (mis. VII-A)" class="w-full sm:w-40 border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-emerald-600 transisi" />
        <button type="submit" class="w-full sm:w-auto min-h-[44px] bg-emerald-600 hover:bg-emerald-700 text-white font-semibold px-5 py-2 rounded-lg transisi whitespace-nowrap">Simpan</button>
      </form>
    </div>

    <div v-if="modalEdit" class="fixed inset-0 bg-black/40 flex items-center justify-center px-4 z-50">
      <div class="bg-white rounded-2xl shadow-xl p-5 sm:p-6 w-full max-w-sm">
        <h2 class="font-semibold text-gray-700 mb-4">Edit Data Siswa</h2>
        <form class="space-y-3" @submit.prevent="simpanEdit">
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">Nama Siswa</label>
            <input v-model="editNama" type="text" required class="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-emerald-600" />
          </div>
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">Kelas</label>
            <input v-model="editKelas" type="text" required class="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-emerald-600" />
          </div>
          <div class="flex gap-2 pt-2">
            <button type="submit" class="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold py-2 rounded-lg transisi">Update</button>
            <button type="button" class="flex-1 bg-gray-200 hover:bg-gray-300 text-gray-700 font-semibold py-2 rounded-lg transisi" @click="modalEdit = false">Batal</button>
          </div>
        </form>
      </div>
    </div>

    <div class="bg-white rounded-2xl shadow border border-gray-100 p-4 sm:p-0 overflow-hidden">
      <div class="siswa-cari px-1 sm:px-4 pt-1 sm:pt-4">
        <label for="cari-siswa">Cari Siswa</label>
        <input id="cari-siswa" v-model="kataCari" type="search" class="kegiatan-input-cari" placeholder="Cari nama atau kelas..." autocomplete="off" />
        <span class="siswa-cari-info">{{ infoCari }}</span>
      </div>

      <SkeletonShimmer v-if="memuat" tipe="tabel" :jumlah="4" />
      <template v-else>
      <div class="block sm:hidden daftar-kartu">
        <p v-if="daftarTampil.length === 0" class="text-center py-6 text-gray-400">{{ kataCari.trim() ? "Tidak ada siswa yang cocok." : "Belum ada data siswa." }}</p>
        <div v-for="s in daftarTampil" :key="s.id" class="bg-gray-50 border border-gray-200 p-3.5 rounded-xl">
          <div class="kartu-isi">
            <p class="kartu-judul font-bold text-gray-800">
              {{ s.nama_siswa }} <span v-if="s._pending" class="text-xs text-amber-600">(belum sinkron)</span>
            </p>
            <p class="kartu-ket text-gray-500 mt-0.5">Kelas: {{ s.kelas }}</p>
          </div>
          <div class="kartu-aksi text-xs font-semibold">
            <button type="button" class="text-emerald-700 bg-emerald-50 rounded-md border border-emerald-200" @click="bukaEdit(s)">Edit</button>
            <button type="button" class="text-red-600 bg-red-50 rounded-md border border-red-200" @click="hapus(s.id)">Hapus</button>
          </div>
        </div>
      </div>

      <div class="hidden sm:block overflow-x-auto">
        <table class="w-full text-sm">
          <thead class="bg-emerald-50 text-emerald-800">
            <tr>
              <th class="text-left px-4 py-3 font-semibold">Nama Siswa</th>
              <th class="text-left px-4 py-3 font-semibold">Kelas</th>
              <th class="text-right px-4 py-3 font-semibold">Aksi</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-gray-100">
            <tr v-if="daftarTampil.length === 0">
              <td colspan="3" class="text-center py-6 text-gray-400">{{ kataCari.trim() ? "Tidak ada siswa yang cocok." : "Belum ada data siswa." }}</td>
            </tr>
            <tr v-for="s in daftarTampil" :key="s.id">
              <td class="px-4 py-3">{{ s.nama_siswa }} <span v-if="s._pending" class="text-xs text-amber-600">(belum sinkron)</span></td>
              <td class="px-4 py-3">{{ s.kelas }}</td>
              <td class="px-4 py-3 text-right space-x-2">
                <button type="button" class="text-emerald-700 font-semibold hover:underline" @click="bukaEdit(s)">Edit</button>
                <button type="button" class="text-red-600 font-semibold hover:underline" @click="hapus(s.id)">Hapus</button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      </template>
    </div>
  </main>
</template>
