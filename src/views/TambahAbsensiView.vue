<script setup>
import { computed, onMounted, onUnmounted, ref } from "vue";
import { cariSiswa } from "../scripts/app-utils.js";
import { supabase } from "../scripts/supabase-client.js";
import * as OfflineStore from "../scripts/offline-store.js";
import StatusJaringan from "../components/StatusJaringan.vue";
import InfoAntrean from "../components/InfoAntrean.vue";
import SkeletonShimmer from "../components/SkeletonShimmer.vue";

const daftarSiswa = ref([]);
const tanggal = ref("");
const siswaId = ref("");
const statusKehadiran = ref("Hadir");
const bukaDropdown = ref(false);
const kataCariSiswa = ref("");
const indeksAktif = ref(0);
const pesan = ref("");
const sukses = ref(true);
const memuat = ref(true);
const akarDropdown = ref(null);
let kanal = null;

const daftarOpsi = computed(() => cariSiswa(daftarSiswa.value, kataCariSiswa.value));
const siswaTerpilih = () => daftarSiswa.value.find((s) => String(s.id) === String(siswaId.value));
const labelSiswa = (s) => (s ? `${s.nama_siswa} - ${s.kelas}` : "");

function pilihSiswa(id) {
  const siswa = daftarSiswa.value.find((s) => String(s.id) === String(id));
  if (!siswa) return;
  siswaId.value = siswa.id;
  kataCariSiswa.value = labelSiswa(siswa);
  bukaDropdown.value = false;
}

function bukaCombobox() {
  if (!bukaDropdown.value) {
    kataCariSiswa.value = "";
    indeksAktif.value = 0;
  }
  bukaDropdown.value = true;
}

function ketikCari() {
  indeksAktif.value = 0;
  bukaDropdown.value = true;
}

function klikDiLuar(event) {
  if (akarDropdown.value && !akarDropdown.value.contains(event.target)) bukaDropdown.value = false;
}

function tekanTombol(event) {
  if (event.key === "Escape") {
    bukaDropdown.value = false;
    return;
  }
  if (!bukaDropdown.value && (event.key === "ArrowDown" || event.key === "ArrowUp")) {
    bukaCombobox();
    event.preventDefault();
    return;
  }
  if (!bukaDropdown.value) return;
  if (event.key === "ArrowDown") {
    event.preventDefault();
    indeksAktif.value = Math.min(indeksAktif.value + 1, Math.max(0, daftarOpsi.value.length - 1));
  } else if (event.key === "ArrowUp") {
    event.preventDefault();
    indeksAktif.value = Math.max(indeksAktif.value - 1, 0);
  } else if (event.key === "Enter" && daftarOpsi.value.length > 0) {
    event.preventDefault();
    pilihSiswa((daftarOpsi.value[indeksAktif.value] || daftarOpsi.value[0]).id);
  }
}

async function muat() {
  try {
    const data = await OfflineStore.dbSelect("tabel_siswa");
    daftarSiswa.value = (data || []).sort((a, b) =>
      (a.nama_siswa || "").localeCompare(b.nama_siswa || ""),
    );
    if (daftarSiswa.value.length > 0 && !siswaTerpilih()) {
      pilihSiswa(daftarSiswa.value[0].id);
    } else if (siswaTerpilih()) {
      kataCariSiswa.value = labelSiswa(siswaTerpilih());
    }
  } finally {
    memuat.value = false;
  }
}

async function simpan() {
  if (!siswaTerpilih()) {
    pesan.value = "Pilih siswa terlebih dahulu dari daftar combobox.";
    sukses.value = false;
    return;
  }
  await OfflineStore.dbInsert("tabel_absensi", {
    tanggal_kegiatan: tanggal.value,
    siswa_id: siswaId.value,
    status_kehadiran: statusKehadiran.value,
  });
  sukses.value = navigator.onLine;
  pesan.value = navigator.onLine
    ? "Absensi berhasil disimpan."
    : "Offline: absensi disimpan di perangkat, akan otomatis terkirim saat online.";
  if (daftarSiswa.value.length > 0) pilihSiswa(daftarSiswa.value[0].id);
}

onMounted(async () => {
  document.addEventListener("click", klikDiLuar);
  await muat();
  if (navigator.onLine) {
    kanal = supabase
      .channel("realtime-siswa-absensi")
      .on("postgres_changes", { event: "*", schema: "public", table: "tabel_siswa" }, muat)
      .subscribe();
  }
});

onUnmounted(() => {
  document.removeEventListener("click", klikDiLuar);
  if (kanal) supabase.removeChannel(kanal);
});
</script>

<template>
  <main class="max-w-lg mx-auto px-3 py-5 sm:px-4 sm:py-8">
    <div class="flex items-center justify-between mb-5 flex-wrap gap-2">
      <h1 class="text-xl sm:text-2xl font-bold text-gray-800">Input Absensi Harian</h1>
      <StatusJaringan />
    </div>

    <InfoAntrean />

    <div class="bg-white rounded-2xl shadow p-4 sm:p-6 border border-gray-100">
      <SkeletonShimmer v-if="memuat" tipe="baris" :jumlah="4" />
      <form v-else class="space-y-4" @submit.prevent="simpan">
        <div>
          <label for="tanggal_kegiatan" class="block text-sm font-medium text-gray-700 mb-1">Tanggal Kegiatan</label>
          <input id="tanggal_kegiatan" v-model="tanggal" type="date" required class="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-emerald-600 transisi" />
        </div>

        <div ref="akarDropdown" class="relative">
          <label for="cari-siswa-combobox" class="block text-sm font-medium text-gray-700 mb-1">Pilih Siswa</label>
          <input
            id="cari-siswa-combobox"
            v-model="kataCariSiswa"
            type="text"
            role="combobox"
            :aria-expanded="bukaDropdown ? 'true' : 'false'"
            aria-controls="combobox-siswa"
            aria-autocomplete="list"
            autocomplete="off"
            :placeholder="daftarSiswa.length ? 'Cari nama atau kelas siswa...' : 'Belum ada data siswa'"
            class="w-full border border-gray-300 rounded-lg px-3 py-2 bg-white text-left focus:outline-none focus:ring-2 focus:ring-emerald-600 transisi"
            @focus="bukaCombobox"
            @input="ketikCari"
            @keydown="tekanTombol"
          />
          <div
            v-if="bukaDropdown"
            id="combobox-siswa"
            role="listbox"
            class="combobox-daftar absolute left-0 right-0 top-full mt-1 bg-white border border-gray-200 rounded-lg shadow-lg z-20"
          >
            <p v-if="daftarSiswa.length === 0" class="px-3 py-2 text-sm text-gray-400">Belum ada data siswa - tambahkan dulu di menu Siswa</p>
            <p v-else-if="daftarOpsi.length === 0" class="px-3 py-2 text-sm text-gray-400">Tidak ada siswa yang cocok.</p>
            <div v-else>
              <button
                v-for="(s, i) in daftarOpsi"
                :key="s.id"
                type="button"
                role="option"
                :aria-selected="String(s.id) === String(siswaId)"
                class="opsi-siswa w-full text-left px-3 py-2.5 text-sm leading-snug break-words hover:bg-emerald-50 transisi"
                :class="i === indeksAktif ? 'bg-emerald-50' : ''"
                @click="pilihSiswa(s.id)"
              >
                {{ s.nama_siswa }} - {{ s.kelas }} <span v-if="s._pending" class="text-xs text-amber-600">(belum sinkron)</span>
              </button>
            </div>
          </div>
          <router-link v-if="daftarSiswa.length === 0" to="/siswa" class="inline-block mt-2 text-xs font-semibold text-emerald-700 hover:underline">Buka menu Siswa untuk menambah data</router-link>
        </div>

        <div>
          <label for="status_kehadiran" class="block text-sm font-medium text-gray-700 mb-1">Status Kehadiran</label>
          <select id="status_kehadiran" v-model="statusKehadiran" required class="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-emerald-600 transisi">
            <option value="Hadir">Hadir</option>
            <option value="Sakit">Sakit</option>
            <option value="Izin">Izin</option>
            <option value="Alfa">Alfa</option>
          </select>
        </div>

        <p
          v-if="pesan"
          class="text-sm leading-relaxed rounded-lg px-3 py-2 border"
          :class="sukses ? 'text-emerald-700 bg-emerald-50 border-emerald-200' : 'text-amber-800 bg-amber-50 border-amber-200'"
        >{{ pesan }}</p>

        <button type="submit" class="w-full min-h-[46px] bg-emerald-600 hover:bg-emerald-700 text-white font-semibold py-2.5 rounded-lg transisi">Simpan Absensi</button>
      </form>
    </div>
  </main>
</template>
