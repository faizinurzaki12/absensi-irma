<script setup>
import { computed, onMounted, onUnmounted, ref } from "vue";
import * as UsersLogic from "../scripts/users-logic.js";
import * as LoginLog from "../scripts/login-log.js";
import * as PresensiAktif from "../scripts/presensi-aktif.js";
import * as OfflineStore from "../scripts/offline-store.js";
import { buatKlienSementara, supabase } from "../scripts/supabase-client.js";
import { sesi, statusPresensi } from "../composables/useAplikasi.js";
import StatusJaringan from "../components/StatusJaringan.vue";
import InfoAntrean from "../components/InfoAntrean.vue";
import SkeletonShimmer from "../components/SkeletonShimmer.vue";

const memuat = ref(true);
const semuaAkun = ref([]);
const peranSaya = ref(UsersLogic.PENGURUS);
const semuaLogLogin = ref([]);
const serverLogCache = ref([]);
const filterLog = ref("semua");
const namaProfil = ref("");
const pesanProfil = ref("");
const suksesProfil = ref(true);
const pesanAkun = ref("");
const suksesAkun = ref(true);

const modalAkun = ref(false);
const modeModal = ref("tambah");
const akunId = ref("");
const akunEmail = ref("");
const akunPassword = ref("");
const akunRole = ref(String(UsersLogic.PENGURUS));
const akunNama = ref("");
const pesanModal = ref("");
const suksesModal = ref(true);
const sedangMenyimpan = ref(false);

let timerLog = null;

const sesiUser = computed(() => sesi.value?.user || null);
const infoAkun = computed(() =>
  sesiUser.value ? UsersLogic.infoAkunSaya(semuaAkun.value, sesiUser.value) : { nama: "-", email: "-" },
);
const inisial = computed(() => UsersLogic.inisial(infoAkun.value.nama));
const peranTampilSaya = computed(() => UsersLogic.peranTampil(peranSaya.value));
const apakahAdmin = computed(() => peranSaya.value === UsersLogic.ADMIN);
const daftarAkunUrut = computed(() =>
  sesiUser.value ? UsersLogic.urutkanAkun(semuaAkun.value, sesiUser.value.id) : [],
);

const daftarStatusLogin = computed(() => {
  void statusPresensi.value;
  const statusRealtime = PresensiAktif.daftarStatus(semuaAkun.value);
  return PresensiAktif.gabungkanStatusDenganLog(
    statusRealtime,
    serverLogCache.value,
    semuaAkun.value,
    new Date(),
    PresensiAktif.BATAS_AKTIF_MENIT,
  );
});

const ringkasanPresensi = computed(() => {
  const daftar = daftarStatusLogin.value;
  const online = daftar.filter((item) => item.status === "online").length;
  return `${online} login · ${daftar.length - online} logout`;
});

const daftarRiwayatLogin = computed(() =>
  LoginLog.lengkapiNama(LoginLog.filterLogin(semuaLogLogin.value, filterLog.value), semuaAkun.value),
);

function statusUntuk(akun) {
  const status = PresensiAktif.statusUntuk(akun.id, daftarStatusLogin.value);
  return status === "online" ? "online" : "logout";
}

function tampilPesanAkun(teks, sukses = true) {
  pesanAkun.value = teks;
  suksesAkun.value = sukses;
}

function tampilPesanModal(teks, sukses = true) {
  pesanModal.value = teks;
  suksesModal.value = sukses;
}

async function muatRiwayatLogin() {
  const lokal = LoginLog.bacaLokal();
  const server = await LoginLog.muatDariServer();
  serverLogCache.value = Array.isArray(server) ? server : [];
  semuaLogLogin.value = LoginLog.gabungkanLogin(lokal, serverLogCache.value);
}

async function muatDaftarAkun() {
  if (!sesiUser.value) return;
  semuaAkun.value = UsersLogic.dataBersama(await OfflineStore.dbSelect("tabel_users"));
  let profilSaya = UsersLogic.cariAkun(semuaAkun.value, sesiUser.value.id);

  if (!profilSaya) {
    const pertama = semuaAkun.value.length === 0;
    const namaAwal =
      (sesiUser.value.user_metadata && sesiUser.value.user_metadata.nama_petugas) ||
      sesiUser.value.email ||
      "Petugas";
    await OfflineStore.dbUpsert("tabel_users", sesiUser.value.id, {
      nama_petugas: namaAwal,
      email: sesiUser.value.email,
      role: pertama ? UsersLogic.ADMIN : UsersLogic.PENGURUS,
    });
    semuaAkun.value = UsersLogic.dataBersama(await OfflineStore.dbSelect("tabel_users"));
    profilSaya = UsersLogic.cariAkun(semuaAkun.value, sesiUser.value.id);
  }

  peranSaya.value = UsersLogic.roleValue(profilSaya?.role);
  if (profilSaya) namaProfil.value = profilSaya.nama_petugas || "";

  if (apakahAdmin.value) await muatRiwayatLogin();
}

async function simpanProfil() {
  if (!sesiUser.value) return;
  await OfflineStore.dbUpsert("tabel_users", sesiUser.value.id, {
    nama_petugas: namaProfil.value.trim(),
    email: sesiUser.value.email,
    role: peranSaya.value,
  });
  suksesProfil.value = navigator.onLine;
  pesanProfil.value = navigator.onLine
    ? "Profil berhasil disimpan."
    : "Offline: profil disimpan di perangkat, akan tersinkron saat online.";
  await muatDaftarAkun();
}

function kosongkanModal() {
  pesanModal.value = "";
  akunId.value = "";
  akunEmail.value = "";
  akunPassword.value = "";
  akunRole.value = String(UsersLogic.PENGURUS);
  akunNama.value = "";
}

function bukaTambahAkun() {
  if (!apakahAdmin.value) {
    tampilPesanAkun("Hanya admin yang bisa menambah akun.", false);
    return;
  }
  kosongkanModal();
  modeModal.value = "tambah";
  modalAkun.value = true;
}

function bukaModalAkun(akun) {
  if (!UsersLogic.bolehEdit(peranSaya.value, akun)) {
    tampilPesanAkun("Pengurus hanya bisa mengedit pengurus lain.", false);
    return;
  }
  kosongkanModal();
  modeModal.value = "edit";
  akunId.value = akun.id;
  const email = UsersLogic.emailTampil(akun, sesiUser.value);
  akunEmail.value = email === "-" ? "" : email;
  akunNama.value = UsersLogic.namaTampil(akun);
  akunRole.value = String(UsersLogic.roleValue(akun.role));
  modalAkun.value = true;
}

async function simpanAkun() {
  const hasil = UsersLogic.validasiAkun(
    {
      id: akunId.value,
      email: akunEmail.value,
      password: akunPassword.value,
      nama_petugas: akunNama.value,
      role: akunRole.value,
    },
    modeModal.value,
  );
  if (!hasil.valid) {
    tampilPesanModal(Object.values(hasil.errors)[0], false);
    return;
  }

  if (modeModal.value === "edit") {
    const akun = UsersLogic.cariAkun(semuaAkun.value, akunId.value);
    if (!UsersLogic.bolehEdit(peranSaya.value, akun)) {
      tampilPesanModal("Pengurus hanya bisa mengedit pengurus lain.", false);
      return;
    }
    const perubahan = { nama_petugas: hasil.data.nama_petugas };
    if (apakahAdmin.value) perubahan.role = hasil.data.role;
    await OfflineStore.dbUpdate("tabel_users", akunId.value, perubahan);
    modalAkun.value = false;
    tampilPesanAkun("Data akun berhasil diperbarui.", true);
    await muatDaftarAkun();
    return;
  }

  if (!apakahAdmin.value) {
    tampilPesanModal("Hanya admin yang bisa menambah akun.", false);
    return;
  }
  if (!navigator.onLine) {
    tampilPesanModal("Menambah akun memerlukan koneksi internet.", false);
    return;
  }

  sedangMenyimpan.value = true;
  try {
    const tempClient = buatKlienSementara();
    const { data, error } = await tempClient.auth.signUp({
      email: hasil.data.email,
      password: hasil.data.password,
      options: { data: { nama_petugas: hasil.data.nama_petugas } },
    });
    if (error) {
      const pesan = String(error.message || "");
      const lower = pesan.toLowerCase();
      if (lower.includes("signups not allowed")) {
        throw new Error('Pendaftaran akun baru ditolak Supabase (Signups not allowed). Aktifkan "Allow new users to sign up" di Dashboard Supabase > Authentication > Providers > Email, lalu klik Save. Pastikan Anda mengubah proyek yang sama dengan aplikasi ini.');
      }
      if (lower.includes("already registered") || lower.includes("already been registered")) {
        throw new Error("Email ini sudah terdaftar. Gunakan email lain.");
      }
      if (lower.includes("rate limit") || lower.includes("too many requests") || error.status === 429) {
        throw new Error('Batas kirim email Supabase tercapai (rate limit). Tunggu beberapa menit lalu coba lagi. Untuk akun internal, Anda juga bisa menonaktifkan konfirmasi email di Dashboard Supabase > Authentication > Providers > Email (matikan Confirm email) atau membuat akun lewat Dashboard Supabase > Authentication > Users > Add user.');
      }
      throw error;
    }
    if (!data || !data.user) throw new Error("Akun baru belum dibuat. Coba lagi.");

    await OfflineStore.dbUpsert("tabel_users", data.user.id, {
      nama_petugas: hasil.data.nama_petugas,
      email: hasil.data.email,
      role: hasil.data.role,
    });

    modalAkun.value = false;
    tampilPesanAkun("Akun berhasil ditambahkan.", true);
    await muatDaftarAkun();
  } catch (err) {
    tampilPesanModal("Gagal menambah akun: " + (err.message || err), false);
  } finally {
    sedangMenyimpan.value = false;
  }
}

async function hapusAkun(akun) {
  if (!UsersLogic.bolehHapus(peranSaya.value, sesiUser.value?.id, akun)) {
    tampilPesanAkun("Hanya admin yang bisa menghapus akun lain.", false);
    return;
  }
  if (!navigator.onLine) {
    tampilPesanAkun("Hapus akun permanen memerlukan koneksi internet.", false);
    return;
  }
  if (!confirm(`Hapus permanen akun "${UsersLogic.namaTampil(akun)}"? Profil dan login akun ini akan dihapus.`)) return;

  try {
    const { error } = await supabase.rpc("hapus_akun", { target: akun.id });
    if (error) throw error;
    await OfflineStore.dbDeleteHard("tabel_users", akun.id);
    tampilPesanAkun("Akun dan profilnya berhasil dihapus permanen.", true);
    await muatDaftarAkun();
  } catch (err) {
    tampilPesanAkun("Gagal menghapus akun: " + (err.message || err), false);
  }
}

onMounted(async () => {
  PresensiAktif.mulai(sesi.value);
  try {
    await muatDaftarAkun();
  } finally {
    memuat.value = false;
  }
  if (apakahAdmin.value) {
    timerLog = window.setInterval(() => {
      if (navigator.onLine) muatRiwayatLogin();
    }, 20000);
    window.addEventListener("online", muatRiwayatLogin);
  }
});

onUnmounted(() => {
  if (timerLog) clearInterval(timerLog);
  window.removeEventListener("online", muatRiwayatLogin);
});
</script>

<template>
  <main class="max-w-5xl mx-auto px-3 py-5 sm:px-4 sm:py-8">
    <div class="flex items-center justify-between mb-1 flex-wrap gap-2">
      <h1 class="text-xl sm:text-2xl font-bold text-gray-800">Akun Petugas</h1>
      <StatusJaringan />
    </div>
    <p class="text-xs sm:text-sm text-gray-500 mb-4 leading-relaxed">
      Kelola daftar akun petugas. Akun yang sedang dipakai ditampilkan di bawah, lengkap dengan email login dan nama tampilannya.
    </p>

    <div class="bg-emerald-50 border border-emerald-200 rounded-xl px-4 py-3 mb-4">
      <p class="text-xs font-semibold uppercase tracking-wide text-emerald-700 mb-2">Sedang login sebagai</p>
      <div class="akun-sesi">
        <div class="akun-avatar">{{ inisial }}</div>
        <div class="min-w-0 flex-1">
          <p class="font-bold text-gray-800 break-words">{{ infoAkun.nama }}</p>
          <p class="text-sm text-gray-600">Email login: <span class="font-semibold break-all">{{ infoAkun.email }}</span></p>
        </div>
        <span class="text-xs text-emerald-800 bg-white border border-emerald-200 rounded-full px-2.5 py-1 whitespace-nowrap">{{ peranTampilSaya }}</span>
      </div>
      <p class="text-xs text-emerald-800 mt-2">
        Sesi login disimpan di perangkat ini oleh Supabase Auth. Pilih <strong>Logout</strong> untuk keluar atau berpindah akun.
      </p>
    </div>

    <div class="bg-emerald-50 border border-emerald-200 rounded-xl px-4 py-3 mb-4 flex items-center justify-between flex-wrap gap-2">
      <span class="text-sm font-semibold text-emerald-800">Total Akun Petugas</span>
      <span class="text-2xl font-bold text-emerald-700">{{ semuaAkun.length }}</span>
    </div>

    <InfoAntrean />

    <div class="bg-white rounded-2xl shadow p-4 sm:p-6 border border-gray-100 mb-6">
      <h2 class="font-semibold text-gray-800 mb-3">Profil Saya</h2>
      <p class="text-xs sm:text-sm text-gray-500 mb-4 leading-relaxed">
        Email login diatur lewat pendaftaran akun. Di halaman ini kamu cukup mengatur nama tampilan profilmu sendiri.
      </p>
      <form class="space-y-4" @submit.prevent="simpanProfil">
        <div>
          <label for="nama_petugas" class="block text-sm font-medium text-gray-700 mb-1">Nama Petugas</label>
          <input id="nama_petugas" v-model="namaProfil" type="text" required class="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-emerald-600 transisi" placeholder="Nama lengkap petugas" />
        </div>
        <p v-if="pesanProfil" class="text-sm" :class="suksesProfil ? 'text-emerald-700' : 'text-amber-600'">{{ pesanProfil }}</p>
        <button type="submit" class="w-full sm:w-auto min-h-[44px] bg-emerald-600 hover:bg-emerald-700 text-white font-semibold px-5 py-2 rounded-lg transisi">Simpan Profil</button>
      </form>
    </div>

    <div class="bg-white rounded-2xl shadow border border-gray-100 overflow-hidden">
      <div class="p-4 border-b border-gray-100 flex items-center justify-between flex-wrap gap-2">
        <h2 class="font-semibold text-gray-800">Daftar Akun Petugas</h2>
        <button v-if="apakahAdmin" type="button" class="min-h-[44px] bg-emerald-600 hover:bg-emerald-700 text-white font-semibold px-4 py-2 rounded-lg transisi" @click="bukaTambahAkun">Tambah Akun</button>
      </div>
      <p v-if="pesanAkun" class="text-sm px-4 mb-2" :class="suksesAkun ? 'text-emerald-700' : 'text-red-600'">{{ pesanAkun }}</p>

      <SkeletonShimmer v-if="memuat" tipe="tabel" :jumlah="4" />
      <template v-else>
      <div class="hidden sm:block overflow-x-auto">
        <table class="w-full text-sm akun-tabel">
          <thead class="bg-emerald-50 text-emerald-800">
            <tr>
              <th class="text-left px-4 py-3 font-semibold">Nama Petugas</th>
              <th class="text-left px-4 py-3 font-semibold">Email Login</th>
              <th class="text-left px-4 py-3 font-semibold">Role</th>
              <th class="text-left px-4 py-3 font-semibold">Status</th>
              <th class="text-right px-4 py-3 font-semibold">Aksi</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-gray-100">
            <tr v-if="daftarAkunUrut.length === 0">
              <td colspan="5" class="text-center py-6 text-gray-400">Belum ada akun petugas.</td>
            </tr>
            <tr v-for="akun in daftarAkunUrut" :key="akun.id">
              <td class="px-4 py-3 akun-nama font-semibold text-gray-800">
                {{ UsersLogic.namaTampil(akun) }}
                <span v-if="String(akun.id) === String(sesiUser?.id)" class="text-xs text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">Akun saya</span>
                <span v-if="akun._pending" class="text-xs text-amber-600">(belum sinkron)</span>
              </td>
              <td class="px-4 py-3 break-all">{{ UsersLogic.emailTampil(akun, sesiUser) }}</td>
              <td class="px-4 py-3">{{ UsersLogic.peranTampil(akun.role) }}</td>
              <td class="px-4 py-3 whitespace-nowrap" :class="statusUntuk(akun) === 'online' ? 'text-emerald-700 font-semibold' : 'text-red-600'">
                <span class="titik-status" :class="statusUntuk(akun)" :title="statusUntuk(akun) === 'online' ? 'Sedang login' : 'Sudah logout'"></span>
                {{ statusUntuk(akun) === 'online' ? 'Sedang login' : 'Sudah logout' }}
              </td>
              <td class="px-4 py-3 text-right whitespace-nowrap space-x-2 akun-aksi">
                <button v-if="UsersLogic.bolehEdit(peranSaya, akun)" type="button" class="text-emerald-700 font-semibold hover:underline" @click="bukaModalAkun(akun)">Edit</button>
                <span v-else class="text-gray-400" title="Hanya admin yang bisa mengedit admin">Edit</span>
                <button v-if="UsersLogic.bolehHapus(peranSaya, sesiUser?.id, akun)" type="button" class="text-red-600 font-semibold hover:underline" @click="hapusAkun(akun)">Hapus</button>
                <span v-else class="text-gray-400" title="Hanya admin yang bisa menghapus akun">Hapus</span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div class="block sm:hidden daftar-kartu p-4">
        <p v-if="daftarAkunUrut.length === 0" class="text-center py-6 text-gray-400">Belum ada akun petugas.</p>
        <div v-for="akun in daftarAkunUrut" :key="akun.id" class="bg-gray-50 border border-gray-200 p-3 rounded-xl">
          <div class="kartu-isi">
            <p class="kartu-judul font-bold text-gray-800">
              {{ UsersLogic.namaTampil(akun) }}
              <span v-if="String(akun.id) === String(sesiUser?.id)" class="text-xs text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full whitespace-nowrap">Akun saya</span>
            </p>
            <p class="kartu-ket text-gray-500 break-all">{{ UsersLogic.emailTampil(akun, sesiUser) }}</p>
            <p class="kartu-ket" :class="statusUntuk(akun) === 'online' ? 'text-emerald-700 font-semibold' : 'text-red-600'">
              <span class="titik-status" :class="statusUntuk(akun)" :title="statusUntuk(akun) === 'online' ? 'Sedang login' : 'Sudah logout'"></span>
              {{ statusUntuk(akun) === 'online' ? 'Sedang login' : 'Sudah logout' }} &middot; {{ UsersLogic.peranTampil(akun.role) }}
            </p>
          </div>
          <div class="kartu-aksi text-xs font-semibold">
            <button v-if="UsersLogic.bolehEdit(peranSaya, akun)" type="button" class="text-emerald-700 bg-emerald-50 rounded-md border border-emerald-200" @click="bukaModalAkun(akun)">Edit</button>
            <span v-else class="text-gray-400 bg-gray-100 rounded-md border border-gray-200">Edit</span>
            <button v-if="UsersLogic.bolehHapus(peranSaya, sesiUser?.id, akun)" type="button" class="text-red-600 bg-red-50 rounded-md border border-red-200" @click="hapusAkun(akun)">Hapus</button>
            <span v-else class="text-gray-400 bg-gray-100 rounded-md border border-gray-200">Hapus</span>
          </div>
        </div>
      </div>
      </template>
    </div>

    <div v-if="apakahAdmin" class="bg-white rounded-2xl shadow border border-gray-100 overflow-hidden mt-6">
      <div class="p-4 border-b border-gray-100 flex items-center justify-between flex-wrap gap-2">
        <div>
          <h2 class="font-semibold text-gray-800">Status Login Petugas</h2>
          <p class="text-xs text-gray-500 mt-0.5">
            <span class="titik-status online"></span> hijau = sedang login &nbsp;
            <span class="titik-status logout"></span> merah = sudah logout. Berubah realtime dari semua perangkat.
          </p>
        </div>
        <span class="text-xs font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-full px-2.5 py-1 whitespace-nowrap">{{ ringkasanPresensi }}</span>
      </div>

      <div class="hidden sm:block overflow-x-auto">
        <table class="w-full text-sm akun-tabel">
          <thead class="bg-emerald-50 text-emerald-800">
            <tr>
              <th class="text-left px-4 py-3 font-semibold">Nama Petugas</th>
              <th class="text-left px-4 py-3 font-semibold">Email Login</th>
              <th class="text-left px-4 py-3 font-semibold">Login Sejak / Terakhir</th>
              <th class="text-left px-4 py-3 font-semibold">Status</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-gray-100">
            <tr v-if="daftarStatusLogin.length === 0">
              <td colspan="4" class="text-center py-6 text-gray-400">Belum ada petugas yang tercatat.</td>
            </tr>
            <tr v-for="item in daftarStatusLogin" :key="item.user_id">
              <td class="px-4 py-3 akun-nama font-semibold text-gray-800">
                <span class="titik-status" :class="item.status" :title="item.label_status"></span>
                <span class="ml-1.5">{{ item.nama_petugas }}</span>
              </td>
              <td class="px-4 py-3 break-all">{{ item.email || "-" }}</td>
              <td class="px-4 py-3 whitespace-nowrap text-gray-600">
                {{ item.status === "online" ? "Login sejak " + item.online_sejak_tampil : (item.terakhir_dilihat_tampil !== "-" ? "Terakhir " + item.terakhir_dilihat_tampil : "-") }}
              </td>
              <td class="px-4 py-3 whitespace-nowrap">
                <span class="text-xs font-semibold px-2.5 py-1 rounded-full" :class="item.status === 'online' ? 'text-emerald-700 bg-emerald-50' : 'text-red-600 bg-red-50'">{{ item.label_status }}</span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div class="block sm:hidden daftar-kartu p-4">
        <p v-if="daftarStatusLogin.length === 0" class="text-center py-6 text-gray-400">Belum ada petugas yang tercatat.</p>
        <div v-for="item in daftarStatusLogin" :key="item.user_id" class="p-3 rounded-xl" :class="item.status === 'online' ? 'bg-emerald-50/40 border border-emerald-100' : 'bg-red-50/40 border border-red-100'">
          <div class="kartu-isi">
            <p class="kartu-judul font-bold text-gray-800">
              <span class="titik-status" :class="item.status" :title="item.label_status"></span>
              <span class="ml-1">{{ item.nama_petugas }}</span>
            </p>
            <p class="kartu-ket text-gray-500 break-all">{{ item.email || "-" }}</p>
            <p class="kartu-ket font-semibold" :class="item.status === 'online' ? 'text-emerald-800' : 'text-red-700'">
              {{ item.label_status }}{{ item.status === "online" ? " sejak " + item.online_sejak_tampil : "" }}
            </p>
          </div>
        </div>
      </div>
    </div>

    <div v-if="apakahAdmin" class="bg-white rounded-2xl shadow border border-gray-100 overflow-hidden mt-6">
      <div class="p-4 border-b border-gray-100 flex items-center justify-between flex-wrap gap-2">
        <div>
          <h2 class="font-semibold text-gray-800">Riwayat Login Petugas</h2>
          <p class="text-xs text-gray-500 mt-0.5">Catatan login kapan saja, hanya bisa dilihat admin.</p>
        </div>
        <select v-model="filterLog" class="w-full sm:w-auto min-h-[44px] border border-gray-300 rounded-lg px-3 py-1.5 text-sm bg-white text-gray-700 focus:outline-none focus:ring-2 focus:ring-emerald-600">
          <option value="semua">Semua Waktu</option>
          <option value="hari_ini">Hari Ini</option>
          <option value="jam_ini">Jam Ini</option>
        </select>
      </div>

      <div class="hidden sm:block overflow-x-auto">
        <table class="w-full text-sm akun-tabel">
          <thead class="bg-emerald-50 text-emerald-800">
            <tr>
              <th class="text-left px-4 py-3 font-semibold">Nama Petugas</th>
              <th class="text-left px-4 py-3 font-semibold">Email Login</th>
              <th class="text-left px-4 py-3 font-semibold">Waktu Login</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-gray-100">
            <tr v-if="daftarRiwayatLogin.length === 0">
              <td colspan="3" class="text-center py-6 text-gray-400">Belum ada aktivitas login pada periode ini.</td>
            </tr>
            <tr v-for="(item, i) in daftarRiwayatLogin" :key="`${item.id}_${i}`">
              <td class="px-4 py-3 akun-nama font-semibold text-gray-800">{{ item.nama_petugas }}</td>
              <td class="px-4 py-3 break-all">{{ item.email || "-" }}</td>
              <td class="px-4 py-3 whitespace-nowrap text-gray-600">{{ item.waktu_tampil }}</td>
            </tr>
          </tbody>
        </table>
      </div>

      <div class="block sm:hidden daftar-kartu p-4">
        <p v-if="daftarRiwayatLogin.length === 0" class="text-center py-6 text-gray-400">Belum ada aktivitas login pada periode ini.</p>
        <div v-for="(item, i) in daftarRiwayatLogin" :key="`m_${item.id}_${i}`" class="bg-emerald-50/40 border border-emerald-100 p-3 rounded-xl">
          <div class="kartu-isi">
            <p class="kartu-judul font-bold text-gray-800">{{ item.nama_petugas }}</p>
            <p class="kartu-ket text-gray-500 break-all">{{ item.email || "-" }}</p>
            <p class="kartu-ket text-emerald-800 font-semibold">{{ item.waktu_tampil }}</p>
          </div>
        </div>
      </div>
    </div>

    <div v-if="modalAkun" class="fixed inset-0 bg-black/40 flex items-center justify-center px-4 z-50">
      <div class="bg-white rounded-2xl shadow-xl p-5 sm:p-6 w-full max-w-sm">
        <h2 class="font-semibold text-gray-800 mb-4">{{ modeModal === "edit" ? "Edit Akun" : "Tambah Akun" }}</h2>
        <form class="space-y-3" @submit.prevent="simpanAkun">
          <div>
            <label for="akun_email" class="block text-sm font-medium text-gray-700 mb-1">Email Login</label>
            <input id="akun_email" v-model="akunEmail" type="email" :readonly="modeModal === 'edit'" :required="modeModal === 'tambah'" class="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-emerald-600" placeholder="petugas@irma.id" />
          </div>
          <div v-if="modeModal === 'tambah'">
            <label for="akun_password" class="block text-sm font-medium text-gray-700 mb-1">Password</label>
            <input id="akun_password" v-model="akunPassword" type="password" required class="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-emerald-600" placeholder="Minimal 6 karakter" />
            <p class="text-xs text-gray-500 mt-1">Password minimal 6 karakter.</p>
          </div>
          <div v-if="apakahAdmin">
            <label for="akun_role" class="block text-sm font-medium text-gray-700 mb-1">Role</label>
            <select id="akun_role" v-model="akunRole" class="w-full border border-gray-300 rounded-lg px-3 py-2 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600">
              <option value="1">Admin</option>
              <option value="2">Pengurus</option>
            </select>
          </div>
          <div>
            <label for="akun_nama" class="block text-sm font-medium text-gray-700 mb-1">Nama Petugas</label>
            <input id="akun_nama" v-model="akunNama" type="text" maxlength="100" required class="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-emerald-600" placeholder="Nama lengkap petugas" />
          </div>
          <p v-if="pesanModal" class="text-sm" :class="suksesModal ? 'text-emerald-700' : 'text-red-600'">{{ pesanModal }}</p>
          <div class="flex gap-2 pt-2">
            <button type="submit" :disabled="sedangMenyimpan" class="flex-1 min-h-[44px] bg-emerald-600 hover:bg-emerald-700 text-white font-semibold py-2 rounded-lg transisi disabled:opacity-70">{{ modeModal === "edit" ? "Simpan Perubahan" : "Tambah Akun" }}</button>
            <button type="button" class="flex-1 min-h-[44px] bg-gray-200 hover:bg-gray-300 text-gray-700 font-semibold py-2 rounded-lg transisi" @click="modalAkun = false">Batal</button>
          </div>
        </form>
      </div>
    </div>
  </main>
</template>
