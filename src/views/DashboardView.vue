<script setup>
import { computed, onMounted, ref } from "vue";
import * as Laporan from "../scripts/laporan-logic.js";
import * as OfflineStore from "../scripts/offline-store.js";
import StatusJaringan from "../components/StatusJaringan.vue";
import InfoAntrean from "../components/InfoAntrean.vue";
import SkeletonShimmer from "../components/SkeletonShimmer.vue";

const memuat = ref(true);
const ringkas = ref({});
const topXi = ref("");
const topX = ref("");
const pengingatBackup = ref("");

const targetBackup = Laporan.bulanBackupTanggalSatu(new Date());
if (targetBackup.hariIniTanggalSatu) {
  pengingatBackup.value = targetBackup.namaFile;
}

function formatTerajin(hasil) {
  return hasil
    ? `${hasil.nama} (${hasil.kelas}) - ${hasil.total}x Hadir`
    : "Belum ada data kehadiran.";
}

const aktivitas = computed(() => ringkas.value.aktivitasTerbaru || []);

async function muat() {
  try {
    const [siswa, absensi, kegiatan, users] = await Promise.all([
      OfflineStore.dbSelect("tabel_siswa"),
      OfflineStore.dbSelect("tabel_absensi"),
      OfflineStore.dbSelect("tabel_kegiatan"),
      OfflineStore.dbSelect("tabel_users"),
    ]);

    ringkas.value = Laporan.ringkasanSistem({ siswa, absensi, kegiatan, users });
    topXi.value = formatTerajin(Laporan.hitungTerajin(absensi, siswa, "XI", ""));
    topX.value = formatTerajin(Laporan.hitungTerajin(absensi, siswa, "X", ""));
  } finally {
    memuat.value = false;
  }
}

onMounted(muat);
</script>

<template>
  <main class="dashboard-main">
    <div class="kegiatan-judul-halaman">
      <div>
        <h1>Dashboard Overview</h1>
        <p class="kegiatan-subjudul">Ringkasan seluruh data absensi, siswa, dan kegiatan IRMA.</p>
      </div>
      <StatusJaringan gaya="kegiatan" />
    </div>

    <div v-if="pengingatBackup" class="kegiatan-notifikasi info">
      Catatan backup bulanan: file <strong>{{ pengingatBackup }}</strong> dikirim otomatis ke folder Google Drive setiap tanggal 1 pukul 01.00 WIB (tidak perlu unduh manual).
    </div>

    <InfoAntrean gaya="kegiatan" />

    <template v-if="memuat">
      <SkeletonShimmer tipe="kartu" :jumlah="5" />
      <SkeletonShimmer tipe="kartu" :jumlah="2" />
      <SkeletonShimmer tipe="baris" :jumlah="3" />
    </template>

    <template v-else>
    <section class="dashboard-grid">
      <div class="dashboard-card">
        <p class="dashboard-card-angka">{{ ringkas.totalSiswa || 0 }}</p>
        <p class="dashboard-card-label">Total Siswa</p>
      </div>
      <div class="dashboard-card">
        <p class="dashboard-card-angka">{{ ringkas.totalAbsensi || 0 }}</p>
        <p class="dashboard-card-label">Total Absensi</p>
      </div>
      <div class="dashboard-card">
        <p class="dashboard-card-angka">{{ ringkas.totalHadir || 0 }}</p>
        <p class="dashboard-card-label">Total Kehadiran</p>
      </div>
      <div class="dashboard-card">
        <p class="dashboard-card-angka">{{ ringkas.totalKegiatan || 0 }}</p>
        <p class="dashboard-card-label">Total Kegiatan</p>
      </div>
      <div class="dashboard-card">
        <p class="dashboard-card-angka">{{ ringkas.totalPetugas || 0 }}</p>
        <p class="dashboard-card-label">Total Petugas</p>
      </div>
    </section>

    <section class="dashboard-grid dashboard-grid-dua">
      <div class="dashboard-card">
        <p class="dashboard-card-label">Paling Rajin Kelas XI</p>
        <p class="dashboard-top">{{ topXi || "Belum ada data kehadiran." }}</p>
      </div>
      <div class="dashboard-card">
        <p class="dashboard-card-label">Paling Rajin Kelas X</p>
        <p class="dashboard-top">{{ topX || "Belum ada data kehadiran." }}</p>
      </div>
    </section>

    <section class="dashboard-grid dashboard-grid-dua">
      <div class="dashboard-card">
        <h2 class="dashboard-card-judul">Aktivitas Terbaru</h2>
        <div class="dashboard-lista">
          <p v-if="aktivitas.length === 0" class="dashboard-kosong">Belum ada aktivitas tercatat.</p>
          <div v-for="(item, i) in aktivitas" :key="i" class="dashboard-item">
            <span class="dashboard-item-label">
              {{ item.label }}
              <span v-if="item.status" class="dashboard-item-status" :class="item.hadir ? 'hadir' : 'tidak'">{{ item.status }}</span>
            </span>
            <span class="dashboard-item-waktu">{{ item.tanggal || "-" }}</span>
          </div>
        </div>
      </div>
      <div class="dashboard-card">
        <h2 class="dashboard-card-judul">Akses Cepat</h2>
        <div class="dashboard-cepat">
          <router-link to="/siswa" class="kegiatan-tombol-export">Kelola Siswa</router-link>
          <router-link to="/tambah" class="kegiatan-tombol-export">Input Absensi</router-link>
          <router-link to="/kegiatan" class="kegiatan-tombol-export">Input Kegiatan</router-link>
          <router-link to="/export" class="kegiatan-tombol-export">Export Laporan</router-link>
        </div>
      </div>
    </section>
    </template>
  </main>
</template>
