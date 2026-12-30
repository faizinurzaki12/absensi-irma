<script setup>
import { computed, onMounted, ref } from "vue";
import * as KegiatanLogic from "../scripts/kegiatan-logic.js";
import * as Laporan from "../scripts/laporan-logic.js";
import * as OfflineStore from "../scripts/offline-store.js";
import { sesi } from "../composables/useAplikasi.js";
import StatusJaringan from "../components/StatusJaringan.vue";
import InfoAntrean from "../components/InfoAntrean.vue";
import SkeletonShimmer from "../components/SkeletonShimmer.vue";

const memuat = ref(true);
const semuaKegiatan = ref([]);
const kataCari = ref("");
const judul = ref("");
const tanggal = ref("");
const isi = ref("");
const mengirim = ref(false);
const pesan = ref("");
const jenisPesan = ref("berhasil");

const modalLihat = ref(false);
const modalEdit = ref(false);
const modalHapus = ref(false);
const detailItem = ref(null);
const editId = ref("");
const editJudul = ref("");
const editTanggal = ref("");
const editIsi = ref("");
const idHapus = ref("");
const judulHapus = ref("");

const daftarTampil = computed(() => KegiatanLogic.cariKegiatan(semuaKegiatan.value, kataCari.value));
const sedangMencari = computed(() => kataCari.value.trim().length > 0);

function tampilPesan(teks, gagal = false) {
  pesan.value = teks || "";
  jenisPesan.value = gagal ? "gagal" : "berhasil";
}

async function muat() {
  try {
    const data = await OfflineStore.dbSelect("tabel_kegiatan");
    semuaKegiatan.value = KegiatanLogic.urutanKegiatan(data || []);
  } finally {
    memuat.value = false;
  }
}

function dokumenDariSemuaKegiatan() {
  return Laporan.bangunDokumenProker(semuaKegiatan.value, { tahun: new Date().getFullYear() });
}

function dokumenKeTeks(html) {
  const penampung = document.createElement("div");
  penampung.innerHTML = html;
  return (penampung.textContent || "").replace(/\n{3,}/g, "\n\n").trim();
}

function unduhDokumenDoc() {
  const tahun = new Date().getFullYear();
  const blob = new Blob([dokumenDariSemuaKegiatan()], { type: "application/msword" });
  const url = URL.createObjectURL(blob);
  const tautan = document.createElement("a");
  tautan.href = url;
  tautan.download = `proker_irma_${tahun}.doc`;
  document.body.appendChild(tautan);
  tautan.click();
  document.body.removeChild(tautan);
  URL.revokeObjectURL(url);
  tampilPesan("Dokumen Proker IRMA berhasil diunduh.");
}

async function exportKeGoogleDokumen() {
  const html = dokumenDariSemuaKegiatan();
  const teks = dokumenKeTeks(html);
  try {
    if (navigator.clipboard && window.ClipboardItem) {
      await navigator.clipboard.write([
        new window.ClipboardItem({
          "text/html": new Blob([html], { type: "text/html" }),
          "text/plain": new Blob([teks], { type: "text/plain" }),
        }),
      ]);
    } else {
      const penampung = document.createElement("textarea");
      penampung.value = teks;
      document.body.appendChild(penampung);
      penampung.select();
      document.execCommand("copy");
      document.body.removeChild(penampung);
    }
    tampilPesan("Format dokumen tersalin. Tempelkan pada Google Dokumen yang terbuka.");
    window.open("https://docs.google.com/document/u/0/create", "_blank", "noopener");
  } catch (error) {
    tampilPesan("Gagal menyalin otomatis. Gunakan tombol unduh dokumen .doc.", true);
  }
}

async function kirim() {
  mengirim.value = true;
  try {
    const hasil = KegiatanLogic.validasiKegiatan({
      judul_kumpulan: judul.value,
      tanggal_kegiatan: tanggal.value,
      isi_kegiatan: isi.value,
    });
    if (!hasil.valid) {
      tampilPesan(KegiatanLogic.pesanPertama(hasil.errors), true);
      return;
    }
    await OfflineStore.dbInsert("tabel_kegiatan", {
      judul_kumpulan: hasil.data.judul_kumpulan,
      tanggal_kegiatan: hasil.data.tanggal_kegiatan,
      isi_kegiatan: hasil.data.isi_kegiatan,
      user_id: sesi.value?.user?.id || "",
    });
    judul.value = "";
    tanggal.value = "";
    isi.value = "";
    tampilPesan(navigator.onLine ? "Kegiatan berhasil disimpan." : "Kegiatan disimpan di perangkat dan akan dikirim saat online.");
    await muat();
  } catch (error) {
    tampilPesan("Gagal menyimpan kegiatan. Silakan coba lagi.", true);
  } finally {
    mengirim.value = false;
  }
}

function lihat(item) {
  detailItem.value = item;
  modalLihat.value = true;
}

function bukaEdit(item) {
  editId.value = item.id;
  editJudul.value = item.judul_kumpulan || "";
  editTanggal.value = item.tanggal_kegiatan || "";
  editIsi.value = item.isi_kegiatan || "";
  modalEdit.value = true;
}

async function simpanEdit() {
  const hasil = KegiatanLogic.validasiKegiatan({
    judul_kumpulan: editJudul.value,
    tanggal_kegiatan: editTanggal.value,
    isi_kegiatan: editIsi.value,
  });
  if (!hasil.valid) {
    tampilPesan(KegiatanLogic.pesanPertama(hasil.errors), true);
    return;
  }
  await OfflineStore.dbUpdate("tabel_kegiatan", editId.value, hasil.data);
  modalEdit.value = false;
  tampilPesan("Perubahan kegiatan disimpan.");
  await muat();
}

function bukaHapus(item) {
  idHapus.value = item.id;
  judulHapus.value = item.judul_kumpulan || "-";
  modalHapus.value = true;
}

async function konfirmasiHapus() {
  if (!idHapus.value) return;
  await OfflineStore.dbDelete("tabel_kegiatan", idHapus.value);
  idHapus.value = "";
  modalHapus.value = false;
  tampilPesan("Kegiatan dihapus.");
  await muat();
}

onMounted(muat);
</script>

<template>
  <main class="kegiatan-main">
    <div class="kegiatan-judul-halaman">
      <div>
        <h1>Kegiatan Kumpulan IRMA</h1>
        <p class="kegiatan-subjudul">Catat judul, tanggal, dan isi kegiatan kumpulan.</p>
      </div>
      <div class="kegiatan-kontrol">
        <StatusJaringan gaya="kegiatan" />
        <button type="button" class="kegiatan-tombol-export" @click="unduhDokumenDoc">Export Dokumen</button>
      </div>
    </div>

    <div v-if="pesan" class="kegiatan-notifikasi" :class="jenisPesan">{{ pesan }}</div>
    <InfoAntrean gaya="kegiatan" />

    <section class="kegiatan-kartu">
      <h2 class="kegiatan-kartu-judul">Input Kegiatan Baru</h2>
      <form class="kegiatan-form" @submit.prevent="kirim">
        <div class="kegiatan-field">
          <label class="kegiatan-label" for="judul_kumpulan">Judul Kumpulan</label>
          <input id="judul_kumpulan" v-model="judul" type="text" class="kegiatan-input" maxlength="150" required placeholder="Contoh: Kumpulan Rutin Bulan November" />
        </div>
        <div class="kegiatan-field">
          <label class="kegiatan-label" for="tanggal_kegiatan">Tanggal Kegiatan</label>
          <input id="tanggal_kegiatan" v-model="tanggal" type="date" class="kegiatan-input" required />
        </div>
        <div class="kegiatan-field">
          <label class="kegiatan-label" for="isi_kegiatan">Isi Kegiatan</label>
          <textarea id="isi_kegiatan" v-model="isi" class="kegiatan-textarea" rows="5" maxlength="5000" required placeholder="Tulis rangkaian acara, peserta, dan hasil kegiatan..."></textarea>
        </div>
        <button type="submit" :disabled="mengirim" class="kegiatan-tombol-kirim" :aria-busy="mengirim ? 'true' : null">
          <span v-if="mengirim"><span class="kegiatan-spinner" aria-hidden="true"></span> Tunggu bentar....</span>
          <span v-else>Kirim Kegiatan</span>
        </button>
      </form>
    </section>

    <section class="kegiatan-kartu">
      <div class="kegiatan-tabel-header">
        <h2 class="kegiatan-kartu-judul">Data Kegiatan Tersimpan</h2>
        <span class="kegiatan-jumlah">Total: <strong>{{ semuaKegiatan.length }}</strong></span>
      </div>

      <div class="kegiatan-cari">
        <label class="kegiatan-label" for="cari-kegiatan">Cari Kegiatan</label>
        <input id="cari-kegiatan" v-model="kataCari" type="search" class="kegiatan-input-cari" placeholder="Cari judul, tanggal, atau isi kegiatan..." autocomplete="off" />
        <span v-if="sedangMencari" class="kegiatan-cari-info">{{ daftarTampil.length }} dari {{ semuaKegiatan.length }} kegiatan cocok</span>
      </div>

      <SkeletonShimmer v-if="memuat" tipe="tabel" :jumlah="4" />
      <template v-else>
      <div class="kegiatan-tabel-wrap">
        <table class="kegiatan-tabel">
          <thead>
            <tr>
              <th>Judul Kumpulan</th>
              <th>Tanggal</th>
              <th>Isi Kegiatan</th>
              <th class="kegiatan-sel-aksi">Aksi</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="daftarTampil.length === 0">
              <td colspan="4" class="kegiatan-kosong">
                {{ semuaKegiatan.length === 0 ? "Belum ada kegiatan tersimpan." : "Tidak ada kegiatan yang cocok dengan pencarian." }}
              </td>
            </tr>
            <tr v-for="item in daftarTampil" :key="item.id">
              <td class="kegiatan-sel-utama">{{ item.judul_kumpulan || "-" }} <span v-if="item._pending" class="kegiatan-badge">belum tersinkron</span></td>
              <td>{{ KegiatanLogic.formatTanggalIndonesia(item.tanggal_kegiatan) }}</td>
              <td>{{ KegiatanLogic.ringkasIsi(item.isi_kegiatan || "-", 100) }}</td>
              <td class="kegiatan-sel-aksi">
                <div class="kegiatan-aksi">
                  <button type="button" class="kegiatan-tombol-lihat" @click="lihat(item)">Lihat</button>
                  <button type="button" class="kegiatan-tombol-edit" @click="bukaEdit(item)">Edit</button>
                  <button type="button" class="kegiatan-tombol-hapus" @click="bukaHapus(item)">Hapus</button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div class="kegiatan-kartu-list">
        <p v-if="daftarTampil.length === 0" class="kegiatan-kosong">
          {{ semuaKegiatan.length === 0 ? "Belum ada kegiatan tersimpan." : "Tidak ada kegiatan yang cocok dengan pencarian." }}
        </p>
        <div v-for="item in daftarTampil" :key="item.id" class="kegiatan-item">
          <p class="kegiatan-item-judul">{{ item.judul_kumpulan }} <span v-if="item._pending" class="kegiatan-badge">belum tersinkron</span></p>
          <p class="kegiatan-item-tanggal">{{ KegiatanLogic.formatTanggalIndonesia(item.tanggal_kegiatan) }}</p>
          <p class="kegiatan-item-isi">{{ KegiatanLogic.ringkasIsi(item.isi_kegiatan || "-", 140) }}</p>
          <div class="kegiatan-aksi">
            <button type="button" class="kegiatan-tombol-lihat" @click="lihat(item)">Lihat</button>
            <button type="button" class="kegiatan-tombol-edit" @click="bukaEdit(item)">Edit</button>
            <button type="button" class="kegiatan-tombol-hapus" @click="bukaHapus(item)">Hapus</button>
          </div>
        </div>
      </div>
      </template>
    </section>

    <div v-if="modalLihat" class="kegiatan-modal">
      <div class="kegiatan-modal-panel">
        <div class="kegiatan-modal-header">
          <h2>Detail Kegiatan</h2>
          <button type="button" class="kegiatan-modal-tutup" @click="modalLihat = false">Tutup</button>
        </div>
        <p class="kegiatan-detail-label">Judul Kumpulan</p>
        <p class="kegiatan-detail-nilai">{{ detailItem?.judul_kumpulan || "-" }}</p>
        <p class="kegiatan-detail-label">Tanggal Kegiatan</p>
        <p class="kegiatan-detail-nilai">{{ KegiatanLogic.formatTanggalIndonesia(detailItem?.tanggal_kegiatan) }}</p>
        <p class="kegiatan-detail-label">Isi Kegiatan</p>
        <p class="kegiatan-detail-isi">{{ detailItem?.isi_kegiatan || "-" }}</p>
        <div class="kegiatan-modal-aksi">
          <button type="button" class="kegiatan-tombol-export" @click="exportKeGoogleDokumen">Export ke Google Dokumen</button>
          <button type="button" class="kegiatan-tombol-export sekunder" @click="unduhDokumenDoc">Export Dokumen</button>
        </div>
      </div>
    </div>

    <div v-if="modalEdit" class="kegiatan-modal">
      <div class="kegiatan-modal-panel">
        <div class="kegiatan-modal-header">
          <h2>Edit Kegiatan</h2>
          <button type="button" class="kegiatan-modal-tutup" @click="modalEdit = false">Tutup</button>
        </div>
        <form class="kegiatan-form" @submit.prevent="simpanEdit">
          <div class="kegiatan-field">
            <label class="kegiatan-label" for="edit_judul_kumpulan">Judul Kumpulan</label>
            <input id="edit_judul_kumpulan" v-model="editJudul" type="text" class="kegiatan-input" maxlength="150" required />
          </div>
          <div class="kegiatan-field">
            <label class="kegiatan-label" for="edit_tanggal_kegiatan">Tanggal Kegiatan</label>
            <input id="edit_tanggal_kegiatan" v-model="editTanggal" type="date" class="kegiatan-input" required />
          </div>
          <div class="kegiatan-field">
            <label class="kegiatan-label" for="edit_isi_kegiatan">Isi Kegiatan</label>
            <textarea id="edit_isi_kegiatan" v-model="editIsi" class="kegiatan-textarea" rows="5" maxlength="5000" required></textarea>
          </div>
          <button type="submit" class="kegiatan-tombol-kirim">Simpan Perubahan</button>
        </form>
      </div>
    </div>

    <div v-if="modalHapus" class="kegiatan-modal">
      <div class="kegiatan-modal-panel">
        <div class="kegiatan-modal-header">
          <h2>Hapus Kegiatan</h2>
          <button type="button" class="kegiatan-modal-tutup" @click="modalHapus = false">Tutup</button>
        </div>
        <p class="kegiatan-detail-label">Kegiatan yang akan dihapus</p>
        <p class="kegiatan-detail-nilai">{{ judulHapus }}</p>
        <p class="kegiatan-subjudul">Ekspor seluruh rekap kegiatan terlebih dahulu bila diperlukan.</p>
        <div class="kegiatan-modal-aksi">
          <button type="button" class="kegiatan-tombol-export" @click="unduhDokumenDoc">Export Dokumen</button>
          <button type="button" class="kegiatan-tombol-export sekunder" @click="konfirmasiHapus">Hapus Kegiatan</button>
        </div>
      </div>
    </div>
  </main>
</template>
