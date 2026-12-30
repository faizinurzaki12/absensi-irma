<script setup>
import { computed, onMounted, onUnmounted, ref } from "vue";
import * as DokumenLogic from "../scripts/dokumen-logic.js";
import { formatTanggalIndonesiaRekap } from "../scripts/app-utils.js";
import { supabase } from "../scripts/supabase-client.js";
import * as OfflineStore from "../scripts/offline-store.js";
import StatusJaringan from "../components/StatusJaringan.vue";
import InfoAntrean from "../components/InfoAntrean.vue";
import SkeletonShimmer from "../components/SkeletonShimmer.vue";
import ProgressRing from "../components/ProgressRing.vue";

const NAMA_BUCKET = DokumenLogic.NAMA_BUCKET;
const memuat = ref(true);
const semuaDokumen = ref([]);
const kataCari = ref("");
const berkasTerpilih = ref([]);
const mengunggah = ref(false);
const siapUnggah = ref(false);
const selesaiUnggah = ref(false);
const jumlahSelesaiUnggah = ref(0);
const persenSiap = ref(0);
const persenUnggah = ref(0);
const namaUnggah = ref("");
const pesan = ref("");
const berhasil = ref(true);

const modalEdit = ref(false);
const editId = ref("");
const editNama = ref("");
const berkasPengganti = ref(null);
const siapEdit = ref(false);
const selesaiEdit = ref(false);
const persenSiapEdit = ref(0);
const pesanEdit = ref("");
const menyimpanEdit = ref(false);
let timerSiap = null;
let timerSiapEdit = null;
let timerSelesai = null;
let timerSelesaiEdit = null;

const daftarTampil = computed(() => DokumenLogic.cariDokumen(semuaDokumen.value, kataCari.value));
const infoCari = computed(() =>
  kataCari.value.trim()
    ? `${daftarTampil.value.length} dokumen ditemukan`
    : `${daftarTampil.value.length} dokumen`,
);

function tampilPesan(teks, sukses = true) {
  pesan.value = teks;
  berhasil.value = sukses;
}

async function muat() {
  try {
    semuaDokumen.value = DokumenLogic.dataBersama(await OfflineStore.dbSelect("tabel_dokumen"));
  } finally {
    memuat.value = false;
  }
}

function animasiSiap(pasang, saatSelesai) {
  pasang.value = 5;
  const timer = setInterval(() => {
    pasang.value = Math.min(100, pasang.value + 5);
    if (pasang.value >= 100) {
      clearInterval(timer);
      if (saatSelesai) saatSelesai();
    }
  }, 45);
  return timer;
}

function hentikanSiapUnggah() {
  if (timerSiap) {
    clearInterval(timerSiap);
    timerSiap = null;
  }
  siapUnggah.value = false;
  persenSiap.value = 0;
}

function hentikanSiapEdit() {
  if (timerSiapEdit) {
    clearInterval(timerSiapEdit);
    timerSiapEdit = null;
  }
  siapEdit.value = false;
  persenSiapEdit.value = 0;
}

function hentikanSelesaiUnggah() {
  if (timerSelesai) {
    clearTimeout(timerSelesai);
    timerSelesai = null;
  }
  selesaiUnggah.value = false;
  jumlahSelesaiUnggah.value = 0;
  persenUnggah.value = 0;
}

function hentikanSelesaiEdit() {
  if (timerSelesaiEdit) {
    clearTimeout(timerSelesaiEdit);
    timerSelesaiEdit = null;
  }
  selesaiEdit.value = false;
  pesanEdit.value = "";
}

function pilihBerkas(event) {
  const files = Array.from(event.target.files || []);
  event.target.value = "";
  hentikanSiapUnggah();
  hentikanSelesaiUnggah();
  berkasTerpilih.value = files;
  if (files.length > 0) {
    siapUnggah.value = true;
    timerSiap = animasiSiap(persenSiap, () => { timerSiap = null; });
    pesan.value = "";
  }
}

function pilihBerkasEdit(event) {
  const berkas = event.target.files?.[0] || null;
  event.target.value = "";
  hentikanSiapEdit();
  hentikanSelesaiEdit();
  berkasPengganti.value = berkas;
  if (berkas) {
    siapEdit.value = true;
    timerSiapEdit = animasiSiap(persenSiapEdit, () => { timerSiapEdit = null; });
  }
}

async function unggah() {
  const files = berkasTerpilih.value;
  if (!files || files.length === 0 || mengunggah.value) return;
  hentikanSiapUnggah();
  hentikanSelesaiUnggah();
  const daftarHasil = [];
  for (const berkas of files) {
    const hasil = DokumenLogic.validasiDokumen({ file: berkas });
    if (!hasil.valid) {
      berkasTerpilih.value = [];
      tampilPesan(Object.values(hasil.errors)[0], false);
      return;
    }
    daftarHasil.push(hasil.data);
  }

  if (!navigator.onLine) {
    siapUnggah.value = true;
    timerSiap = animasiSiap(persenSiap, () => { timerSiap = null; });
    tampilPesan("Unggah dokumen memerlukan koneksi internet. Berkas tetap disimpan di memori.", false);
    return;
  }

  const mulaiUnggah = Date.now();
  mengunggah.value = true;
  persenUnggah.value = 2;
  let selesai = 0;
  const timer = setInterval(() => {
    const batas = Math.min(92, ((selesai + 0.85) / daftarHasil.length) * 100);
    if (persenUnggah.value < batas) persenUnggah.value = Math.min(batas, persenUnggah.value + 1.5);
  }, 90);

  try {
    const { data: sesiData, error: sesiError } = await supabase.auth.getSession();
    const user = sesiData?.session?.user || null;
    if (sesiError || !user) throw new Error("Sesi login tidak valid.");

    for (const item of daftarHasil) {
      namaUnggah.value = item.file.name;
      const path = DokumenLogic.susunPath(user.id, item.file.name, Date.now());
      const { error: uploadError } = await supabase.storage
        .from(NAMA_BUCKET)
        .upload(path, item.file, { contentType: item.file.type, upsert: false });
      if (uploadError) throw uploadError;

      const { data: url } = supabase.storage.from(NAMA_BUCKET).getPublicUrl(path);
      await OfflineStore.dbInsert("tabel_dokumen", {
        nama_dokumen: item.nama_dokumen,
        nama_file: item.file.name,
        path_storage: path,
        ukuran: item.file.size,
        tipe_mime: item.file.type,
        uploaded_by: user.id,
        public_url: url.publicUrl,
      });
      selesai += 1;
      persenUnggah.value = Math.min(96, Math.round((selesai / daftarHasil.length) * 96));
    }

    const sisaTampil = Math.max(0, 700 - (Date.now() - mulaiUnggah));
    if (sisaTampil > 0) await new Promise((resolve) => setTimeout(resolve, sisaTampil));
    clearInterval(timer);
    persenUnggah.value = 100;
    jumlahSelesaiUnggah.value = daftarHasil.length;
    selesaiUnggah.value = true;
    berkasTerpilih.value = [];
    tampilPesan(`Selesai 100% — ${daftarHasil.length} dokumen berhasil terunggah.`, true);
    await muat();
    timerSelesai = setTimeout(() => {
      hentikanSelesaiUnggah();
      timerSelesai = null;
    }, 1800);
  } catch (err) {
    clearInterval(timer);
    persenUnggah.value = 0;
    siapUnggah.value = true;
    timerSiap = animasiSiap(persenSiap, () => { timerSiap = null; });
    tampilPesan("Gagal mengunggah dokumen: " + (err.message || err) + ". Klik Unggah Dokumen untuk mencoba lagi.", false);
  } finally {
    clearInterval(timer);
    namaUnggah.value = "";
    mengunggah.value = false;
  }
}

function bukaEdit(d) {
  hentikanSiapEdit();
  hentikanSelesaiEdit();
  editId.value = d.id;
  editNama.value = DokumenLogic.namaTampil(d);
  berkasPengganti.value = null;
  persenUnggah.value = 0;
  modalEdit.value = true;
}

function tutupEdit() {
  hentikanSiapEdit();
  hentikanSelesaiEdit();
  berkasPengganti.value = null;
  persenUnggah.value = 0;
  modalEdit.value = false;
}

async function simpanEdit() {
  if (menyimpanEdit.value) return;
  const hasil = DokumenLogic.validasiEditDokumen({
    id: editId.value,
    file: berkasPengganti.value,
  });
  if (!hasil.valid) {
    hentikanSiapEdit();
    berkasPengganti.value = null;
    pesanEdit.value = Object.values(hasil.errors)[0];
    tampilPesan(pesanEdit.value, false);
    return;
  }
  if (!navigator.onLine) {
    siapEdit.value = true;
    timerSiapEdit = animasiSiap(persenSiapEdit, () => { timerSiapEdit = null; });
    pesanEdit.value = "Edit dokumen memerlukan koneksi internet. Berkas tetap disimpan di memori.";
    tampilPesan(pesanEdit.value, false);
    return;
  }
  hentikanSiapEdit();
  pesanEdit.value = "";

  const mulaiSimpan = Date.now();
  menyimpanEdit.value = true;
  persenUnggah.value = 2;
  const timer = setInterval(() => {
    if (persenUnggah.value < 92) persenUnggah.value += 2;
  }, 90);
  try {
    const dokumen = DokumenLogic.cariDokumenById(semuaDokumen.value, editId.value);
    if (!dokumen) throw new Error("Dokumen tidak ditemukan.");

    const { data: sesiData, error: sesiError } = await supabase.auth.getSession();
    const user = sesiData?.session?.user || null;
    if (sesiError || !user) throw new Error("Sesi login tidak valid.");

    const path = DokumenLogic.susunPath(user.id, hasil.data.file.name, Date.now());
    const { error: uploadError } = await supabase.storage
      .from(NAMA_BUCKET)
      .upload(path, hasil.data.file, { contentType: hasil.data.file.type, upsert: false });
    if (uploadError) throw uploadError;

    const { data: url } = supabase.storage.from(NAMA_BUCKET).getPublicUrl(path);
    await OfflineStore.dbUpdate("tabel_dokumen", editId.value, {
      nama_dokumen: hasil.data.file.name,
      nama_file: hasil.data.file.name,
      path_storage: path,
      ukuran: hasil.data.file.size,
      tipe_mime: hasil.data.file.type,
      public_url: url.publicUrl,
    });

    if (dokumen.path_storage && dokumen.path_storage !== path) {
      await supabase.storage.from(NAMA_BUCKET).remove([dokumen.path_storage]);
    }

    const sisaTampil = Math.max(0, 600 - (Date.now() - mulaiSimpan));
    if (sisaTampil > 0) await new Promise((resolve) => setTimeout(resolve, sisaTampil));
    clearInterval(timer);
    persenUnggah.value = 100;
    selesaiEdit.value = true;
    berkasPengganti.value = null;
    tampilPesan("Selesai 100% — berkas dokumen berhasil diperbarui.", true);
    await muat();
    timerSelesaiEdit = setTimeout(() => {
      tutupEdit();
      hentikanSelesaiEdit();
      timerSelesaiEdit = null;
    }, 1600);
  } catch (err) {
    clearInterval(timer);
    persenUnggah.value = 0;
    siapEdit.value = true;
    timerSiapEdit = animasiSiap(persenSiapEdit, () => { timerSiapEdit = null; });
    pesanEdit.value = "Gagal memperbarui dokumen: " + (err.message || err) + ". Klik Simpan Perubahan untuk mencoba lagi.";
    tampilPesan(pesanEdit.value, false);
  } finally {
    clearInterval(timer);
    menyimpanEdit.value = false;
  }
}

async function hapus(d) {
  if (!confirm(`Hapus dokumen "${DokumenLogic.namaTampil(d)}"?`)) return;
  if (navigator.onLine && d.path_storage) {
    await supabase.storage.from(NAMA_BUCKET).remove([d.path_storage]);
  }
  await OfflineStore.dbDelete("tabel_dokumen", d.id);
  tampilPesan("Dokumen berhasil dihapus.", true);
  await muat();
}

onMounted(muat);
onUnmounted(() => {
  hentikanSiapUnggah();
  hentikanSiapEdit();
  hentikanSelesaiUnggah();
  hentikanSelesaiEdit();
});
</script>

<template>
  <main class="max-w-5xl mx-auto px-3 py-5 sm:px-4 sm:py-8">
    <div class="flex items-center justify-between mb-1 flex-wrap gap-2">
      <h1 class="text-xl sm:text-2xl font-bold text-gray-800">Dokumen IRMA</h1>
      <StatusJaringan />
    </div>
    <p class="text-xs sm:text-sm text-gray-500 mb-4 leading-relaxed">
      Unggah arsip dokumen kegiatan, proposal, atau berkas lainnya. Semua akun petugas melihat daftar yang sama, dapat mengedit berkasnya langsung, dan mengunduh kembali.
    </p>

    <InfoAntrean />
    <p v-if="pesan" class="mb-4 text-sm" :class="berhasil ? 'text-emerald-700' : 'text-red-600'">{{ pesan }}</p>

    <div class="bg-white rounded-2xl shadow p-4 sm:p-6 border border-gray-100 mb-6">
      <form class="flex flex-col gap-3" @submit.prevent="unggah">
        <div>
          <label for="file-dokumen" class="block text-sm font-medium text-gray-700 mb-1">Berkas Dokumen</label>
          <input id="file-dokumen" type="file" class="w-full" multiple @change="pilihBerkas" />
          <p class="text-xs text-gray-500 mt-1">Pilih berkas, tunggu progress mencapai 100%, lalu klik tombol <strong>Unggah Dokumen</strong>. Bisa pilih banyak file sekaligus.</p>
          <div v-if="siapUnggah && !mengunggah && !selesaiUnggah" class="mt-2 flex items-center gap-3 rounded-lg bg-emerald-50 border border-emerald-200 px-3 py-2" role="status" aria-live="polite">
            <ProgressRing :persen="persenSiap" gaya="panel" :selesai="persenSiap >= 100" />
            <div class="min-w-0">
              <p class="text-sm font-semibold text-emerald-800">
                {{ persenSiap >= 100 ? `${berkasTerpilih.length} berkas siap diunggah 100%` : `Menyiapkan berkas... ${Math.round(persenSiap)}%` }}
              </p>
              <p class="text-xs text-emerald-700 truncate">{{ berkasTerpilih.map((b) => b.name).join(", ") }}</p>
            </div>
          </div>
          <div v-if="mengunggah || selesaiUnggah" class="mt-2 flex items-center gap-3 rounded-lg border px-3 py-2" :class="selesaiUnggah ? 'bg-emerald-100 border-emerald-300' : 'bg-emerald-50 border-emerald-200'" role="status" aria-live="polite">
            <ProgressRing :persen="persenUnggah" gaya="panel" :selesai="selesaiUnggah" />
            <div class="min-w-0">
              <p class="text-sm font-semibold text-emerald-800">
                {{ selesaiUnggah ? "Selesai 100% — unggah berhasil" : `Mengunggah dokumen... ${Math.round(persenUnggah)}%` }}
              </p>
              <p class="text-xs text-emerald-700 truncate">
                {{ selesaiUnggah ? `${jumlahSelesaiUnggah} dokumen tersimpan` : (namaUnggah || "Menyiapkan berkas") }}
              </p>
            </div>
          </div>
        </div>
        <button type="submit" :disabled="mengunggah || selesaiUnggah || berkasTerpilih.length === 0 || persenSiap < 100" class="w-full min-h-[44px] bg-emerald-600 hover:bg-emerald-700 text-white font-semibold px-5 py-2 rounded-lg transisi disabled:opacity-70" :aria-busy="mengunggah ? 'true' : null">
          {{ selesaiUnggah ? "Selesai 100% ✓" : mengunggah ? `Sedang unggah... ${Math.round(persenUnggah)}%` : "Unggah Dokumen" }}
        </button>
      </form>
    </div>

    <div v-if="modalEdit" class="fixed inset-0 bg-black/40 flex items-center justify-center px-4 z-50">
      <div class="bg-white rounded-2xl shadow-xl p-5 sm:p-6 w-full max-w-sm">
        <h2 class="font-semibold text-gray-700 mb-1">Edit Dokumen</h2>
        <p class="text-sm text-gray-500 mb-4 break-words">{{ editNama }}</p>
        <form class="space-y-3" @submit.prevent="simpanEdit">
          <div>
            <label for="file-edit" class="block text-sm font-medium text-gray-700 mb-1">Berkas Pengganti</label>
            <input id="file-edit" type="file" class="w-full" @change="pilihBerkasEdit" />
            <p class="text-xs text-gray-500 mt-1">Pilih berkas pengganti, tunggu progress 100%, lalu klik <strong>Simpan Perubahan</strong>.</p>
            <div v-if="siapEdit && !menyimpanEdit && !selesaiEdit" class="mt-2 flex items-center gap-3 rounded-lg bg-emerald-50 border border-emerald-200 px-3 py-2" role="status" aria-live="polite">
              <ProgressRing :persen="persenSiapEdit" gaya="panel" :selesai="persenSiapEdit >= 100" />
              <p class="text-sm font-semibold text-emerald-800 truncate">
                {{ persenSiapEdit >= 100 ? `${berkasPengganti?.name} siap disimpan 100%` : `Menyiapkan berkas... ${Math.round(persenSiapEdit)}%` }}
              </p>
            </div>
            <div v-if="menyimpanEdit || selesaiEdit" class="mt-2 flex items-center gap-3 rounded-lg border px-3 py-2" :class="selesaiEdit ? 'bg-emerald-100 border-emerald-300' : 'bg-emerald-50 border-emerald-200'" role="status" aria-live="polite">
              <ProgressRing :persen="persenUnggah" gaya="panel" :selesai="selesaiEdit" />
              <p class="text-sm font-semibold text-emerald-800">
                {{ selesaiEdit ? "Selesai 100% — perubahan tersimpan" : `Menyimpan... ${Math.round(persenUnggah)}%` }}
              </p>
            </div>
            <p v-if="pesanEdit && !menyimpanEdit && !selesaiEdit" class="mt-2 text-xs text-red-600 break-words" role="alert">{{ pesanEdit }}</p>
          </div>
          <div class="flex gap-2 pt-2">
            <button type="submit" :disabled="menyimpanEdit || selesaiEdit || !berkasPengganti || persenSiapEdit < 100" class="flex-1 min-h-[44px] bg-emerald-600 hover:bg-emerald-700 text-white font-semibold py-2 rounded-lg transisi disabled:opacity-70" :aria-busy="menyimpanEdit ? 'true' : null">
              {{ selesaiEdit ? "Selesai 100% ✓" : menyimpanEdit ? `Menyimpan... ${Math.round(persenUnggah)}%` : "Simpan Perubahan" }}
            </button>
            <button type="button" :disabled="menyimpanEdit || selesaiEdit" class="flex-1 min-h-[44px] bg-gray-200 hover:bg-gray-300 text-gray-700 font-semibold py-2 rounded-lg transisi disabled:opacity-70" @click="tutupEdit">Batal</button>
          </div>
        </form>
      </div>
    </div>

    <div class="dokumen-cari mb-4">
      <label for="cari-dokumen">Cari Dokumen</label>
      <input id="cari-dokumen" v-model="kataCari" type="search" class="kegiatan-input-cari" placeholder="Cari nama, berkas, atau jenis..." autocomplete="off" />
      <span class="dokumen-cari-info">{{ infoCari }}</span>
    </div>

    <div class="bg-white rounded-2xl shadow border border-gray-100 overflow-hidden">
      <div class="p-4 border-b border-gray-100 flex items-center justify-between flex-wrap gap-2">
        <h2 class="font-semibold text-gray-800">Daftar Dokumen</h2>
        <span class="text-xs text-gray-500">Total dokumen: <strong>{{ semuaDokumen.length }}</strong></span>
      </div>

      <SkeletonShimmer v-if="memuat" tipe="tabel" :jumlah="4" />
      <template v-else>
      <div class="hidden sm:block overflow-x-auto">
        <table class="w-full text-sm dokumen-tabel">
          <thead class="bg-emerald-50 text-emerald-800">
            <tr>
              <th class="text-left px-4 py-3 font-semibold">Nama Dokumen</th>
              <th class="text-left px-4 py-3 font-semibold">Jenis</th>
              <th class="text-left px-4 py-3 font-semibold">Ukuran</th>
              <th class="text-left px-4 py-3 font-semibold">Tanggal Unggah</th>
              <th class="text-right px-4 py-3 font-semibold">Aksi</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-gray-100">
            <tr v-if="daftarTampil.length === 0">
              <td colspan="5" class="text-center py-6 text-gray-400">{{ kataCari.trim() ? "Tidak ada dokumen yang cocok." : "Belum ada dokumen terunggah." }}</td>
            </tr>
            <tr v-for="d in daftarTampil" :key="d.id">
              <td class="px-4 py-3 dokumen-nama font-semibold text-gray-800">{{ DokumenLogic.namaTampil(d) }} <span v-if="d._pending" class="text-xs text-amber-600">(belum sinkron)</span></td>
              <td class="px-4 py-3">{{ DokumenLogic.ekstensiDokumen(d.nama_file || DokumenLogic.namaTampil(d)) }}</td>
              <td class="px-4 py-3">{{ DokumenLogic.formatUkuran(d.ukuran) }}</td>
              <td class="px-4 py-3">{{ formatTanggalIndonesiaRekap(d.created_at) || "-" }}</td>
              <td class="px-4 py-3 text-right whitespace-nowrap space-x-2 dokumen-aksi">
                <button type="button" class="text-emerald-700 font-semibold hover:underline" @click="bukaEdit(d)">Edit</button>
                <a :href="d.public_url || '#'" :download="DokumenLogic.namaTampil(d)" class="text-blue-700 font-semibold hover:underline">Download</a>
                <button type="button" class="text-red-600 font-semibold hover:underline" @click="hapus(d)">Hapus</button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div class="block sm:hidden daftar-kartu p-4">
        <p v-if="daftarTampil.length === 0" class="text-center py-6 text-gray-400">{{ kataCari.trim() ? "Tidak ada dokumen yang cocok." : "Belum ada dokumen terunggah." }}</p>
        <div v-for="d in daftarTampil" :key="d.id" class="bg-gray-50 border border-gray-200 p-3 rounded-xl">
          <div class="kartu-isi">
            <p class="kartu-judul font-bold text-gray-800">{{ DokumenLogic.namaTampil(d) }} <span v-if="d._pending" class="text-xs text-amber-600">(belum sinkron)</span></p>
            <p class="kartu-ket text-gray-500 mt-0.5">{{ DokumenLogic.ekstensiDokumen(d.nama_file || DokumenLogic.namaTampil(d)) }} - {{ DokumenLogic.formatUkuran(d.ukuran) }}</p>
            <p class="kartu-ket text-gray-500">{{ formatTanggalIndonesiaRekap(d.created_at) || "-" }}</p>
          </div>
          <div class="kartu-aksi text-xs font-semibold">
            <button type="button" class="text-emerald-700 bg-emerald-50 rounded-md border border-emerald-200" @click="bukaEdit(d)">Edit</button>
            <a :href="d.public_url || '#'" :download="DokumenLogic.namaTampil(d)" class="text-blue-700 bg-blue-50 rounded-md border border-blue-200">Download</a>
            <button type="button" class="text-red-600 bg-red-50 rounded-md border border-red-200" @click="hapus(d)">Hapus</button>
          </div>
        </div>
      </div>
      </template>
    </div>
  </main>
</template>
