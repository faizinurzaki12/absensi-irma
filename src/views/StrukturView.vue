<script setup>
import { onMounted, ref } from "vue";
import * as StrukturLogic from "../scripts/struktur-logic.js";
import * as OfflineStore from "../scripts/offline-store.js";
import StatusJaringan from "../components/StatusJaringan.vue";
import InfoAntrean from "../components/InfoAntrean.vue";
import SkeletonShimmer from "../components/SkeletonShimmer.vue";

const memuat = ref(true);
const daftarJabatan = StrukturLogic.daftarJabatan();
const daftarStruktur = ref([]);
const editId = ref("");
const jabatan = ref("");
const namaPengurus = ref("");
const kelas = ref("");
const periode = ref("");
const pesan = ref("");
const berhasil = ref(true);

async function muat() {
  try {
    daftarStruktur.value = StrukturLogic.urutanStruktur(
      StrukturLogic.dataBersama(await OfflineStore.dbSelect("tabel_struktur")),
    );
  } finally {
    memuat.value = false;
  }
}

function tampilPesan(teks, sukses = true) {
  pesan.value = teks;
  berhasil.value = sukses;
}

function resetForm() {
  editId.value = "";
  jabatan.value = "";
  namaPengurus.value = "";
  kelas.value = "";
  periode.value = "";
}

async function simpan() {
  const hasil = StrukturLogic.validasiStruktur({
    jabatan: jabatan.value,
    nama_pengurus: namaPengurus.value,
    kelas: kelas.value,
    periode: periode.value,
  });
  if (!hasil.valid) {
    tampilPesan(Object.values(hasil.errors)[0], false);
    return;
  }

  const jabatanTerpilih = daftarJabatan.find((j) => j.label === hasil.data.jabatan);
  const payload = { ...hasil.data, urutan: jabatanTerpilih ? jabatanTerpilih.urutan : 99 };

  if (editId.value) {
    await OfflineStore.dbUpdate("tabel_struktur", editId.value, payload);
  } else {
    const semua = StrukturLogic.dataBersama(await OfflineStore.dbSelect("tabel_struktur"));
    const sudahAda = semua.find((s) => s.jabatan === hasil.data.jabatan);
    if (sudahAda) await OfflineStore.dbUpdate("tabel_struktur", sudahAda.id, payload);
    else await OfflineStore.dbInsert("tabel_struktur", payload);
  }

  resetForm();
  tampilPesan(
    navigator.onLine
      ? editId.value
        ? "Perubahan struktur berhasil disimpan."
        : "Struktur berhasil disimpan."
      : "Offline: struktur disimpan di perangkat dan akan tersinkron.",
  );
  await muat();
}

function isiFormEdit(s) {
  editId.value = s.id;
  jabatan.value = s.jabatan || "";
  namaPengurus.value = s.nama_pengurus || "";
  kelas.value = s.kelas || "";
  periode.value = s.periode || "";
  window.scrollTo({ top: 0, behavior: "smooth" });
}

async function hapus(id) {
  if (!confirm("Hapus pengurus ini dari struktur organisasi?")) return;
  if (String(editId.value) === String(id)) resetForm();
  await OfflineStore.dbDelete("tabel_struktur", id);
  tampilPesan(
    navigator.onLine
      ? "Pengurus berhasil dihapus."
      : "Offline: penghapusan akan tersinkron saat jaringan kembali.",
  );
  await muat();
}

onMounted(muat);
</script>

<template>
  <main class="max-w-5xl mx-auto px-3 py-5 sm:px-4 sm:py-8">
    <div class="flex items-center justify-between mb-1 flex-wrap gap-2">
      <h1 class="text-xl sm:text-2xl font-bold text-gray-800">Struktur Organisasi IRMA</h1>
      <StatusJaringan />
    </div>
    <p class="text-xs sm:text-sm text-gray-500 mb-4 leading-relaxed">
      Data struktur berlaku bersama untuk seluruh akun petugas. Jabatan Ketua IRMA, Wakil Ketua IRMA, Sekretaris, Bendahara, Dakwah dan Pendidikan, Media, Seni, dan Koordinator wajib diisi.
    </p>

    <InfoAntrean />
    <p v-if="pesan" class="mb-4 text-sm" :class="berhasil ? 'text-emerald-700' : 'text-red-600'">{{ pesan }}</p>

    <div class="bg-white rounded-2xl shadow p-4 sm:p-6 border border-gray-100 mb-6">
      <form class="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end" @submit.prevent="simpan">
        <div class="sm:col-span-1">
          <label for="jabatan" class="block text-sm font-medium text-gray-700 mb-1">Jabatan</label>
          <select id="jabatan" v-model="jabatan" class="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-emerald-600" required>
            <option value="">Pilih jabatan...</option>
            <option v-for="j in daftarJabatan" :key="j.label" :value="j.label">{{ j.label }}</option>
          </select>
        </div>
        <div class="sm:col-span-1">
          <label for="nama_pengurus" class="block text-sm font-medium text-gray-700 mb-1">Nama Pengurus</label>
          <input id="nama_pengurus" v-model="namaPengurus" type="text" maxlength="150" class="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-emerald-600" placeholder="Nama lengkap" required />
        </div>
        <div class="sm:col-span-1">
          <label for="kelas" class="block text-sm font-medium text-gray-700 mb-1">Kelas</label>
          <input id="kelas" v-model="kelas" type="text" maxlength="50" class="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-emerald-600" placeholder="Contoh: XI RPL 1" />
        </div>
        <div class="sm:col-span-1">
          <label for="periode" class="block text-sm font-medium text-gray-700 mb-1">Periode</label>
          <input id="periode" v-model="periode" type="text" maxlength="50" class="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-emerald-600" placeholder="Contoh: 2026/2027" />
        </div>
        <div class="flex flex-col sm:flex-row gap-2 sm:col-span-4">
          <button type="submit" class="flex-1 min-h-[44px] bg-emerald-600 hover:bg-emerald-700 text-white font-semibold px-5 py-2 rounded-lg transisi">{{ editId ? "Update Struktur" : "Simpan Struktur" }}</button>
          <button v-if="editId" type="button" class="flex-1 min-h-[44px] bg-gray-200 hover:bg-gray-300 text-gray-700 font-semibold px-5 py-2 rounded-lg transisi" @click="resetForm">Batal Edit</button>
        </div>
      </form>
    </div>

    <div class="bg-white rounded-2xl shadow border border-gray-100 overflow-hidden">
      <div class="p-4 border-b border-gray-100 flex items-center justify-between flex-wrap gap-2">
        <h2 class="font-semibold text-gray-800">Daftar Pengurus</h2>
        <span class="text-xs text-gray-500">Total jabatan terisi: <strong>{{ daftarStruktur.length }}</strong> dari 8</span>
      </div>

      <SkeletonShimmer v-if="memuat" tipe="tabel" :jumlah="4" />
      <template v-else>
      <div class="hidden sm:block overflow-x-auto">
        <table class="w-full text-sm">
          <thead class="bg-emerald-50 text-emerald-800">
            <tr>
              <th class="text-left px-4 py-3 font-semibold">Jabatan</th>
              <th class="text-left px-4 py-3 font-semibold">Nama Pengurus</th>
              <th class="text-left px-4 py-3 font-semibold">Kelas</th>
              <th class="text-left px-4 py-3 font-semibold">Periode</th>
              <th class="text-right px-4 py-3 font-semibold">Aksi</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-gray-100">
            <tr v-if="daftarStruktur.length === 0">
              <td colspan="5" class="text-center py-6 text-gray-400">Belum ada struktur tersimpan.</td>
            </tr>
            <tr v-for="s in daftarStruktur" :key="s.id">
              <td class="px-4 py-3 font-semibold text-gray-800">{{ s.jabatan }} <span v-if="s._pending" class="text-xs text-amber-600">(belum sinkron)</span></td>
              <td class="px-4 py-3">{{ s.nama_pengurus }}</td>
              <td class="px-4 py-3">{{ s.kelas || "-" }}</td>
              <td class="px-4 py-3">{{ s.periode || "-" }}</td>
              <td class="px-4 py-3 text-right whitespace-nowrap space-x-2">
                <button type="button" class="text-emerald-700 font-semibold hover:underline" @click="isiFormEdit(s)">Edit</button>
                <button type="button" class="text-red-600 font-semibold hover:underline" @click="hapus(s.id)">Hapus</button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div class="block sm:hidden daftar-kartu p-4">
        <p v-if="daftarStruktur.length === 0" class="text-center py-6 text-gray-400">Belum ada struktur tersimpan.</p>
        <div v-for="s in daftarStruktur" :key="s.id" class="bg-gray-50 border border-gray-200 p-3 rounded-xl">
          <div class="kartu-isi">
            <p class="kartu-judul font-bold text-emerald-800">{{ s.jabatan }}</p>
            <p class="text-sm text-gray-800 mt-0.5 break-words">{{ s.nama_pengurus }} <span v-if="s._pending" class="text-xs text-amber-600">(belum sinkron)</span></p>
            <p class="kartu-ket text-gray-500 mt-0.5">Kelas: {{ s.kelas || "-" }} | Periode: {{ s.periode || "-" }}</p>
          </div>
          <div class="kartu-aksi text-xs font-semibold">
            <button type="button" class="text-emerald-700 bg-emerald-50 rounded-md border border-emerald-200" @click="isiFormEdit(s)">Edit</button>
            <button type="button" class="text-red-600 bg-red-50 rounded-md border border-red-200" @click="hapus(s.id)">Hapus</button>
          </div>
        </div>
      </div>
      </template>
    </div>
  </main>
</template>
