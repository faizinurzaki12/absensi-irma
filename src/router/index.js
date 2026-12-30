import { createRouter, createWebHistory } from "vue-router";
import { muatSesi } from "../composables/useAplikasi.js";
import LoginView from "../views/LoginView.vue";
import DashboardView from "../views/DashboardView.vue";
import SiswaView from "../views/SiswaView.vue";
import TambahAbsensiView from "../views/TambahAbsensiView.vue";
import RekapView from "../views/RekapView.vue";
import KegiatanView from "../views/KegiatanView.vue";
import ExportView from "../views/ExportView.vue";
import UsersView from "../views/UsersView.vue";
import StrukturView from "../views/StrukturView.vue";
import DokumenView from "../views/DokumenView.vue";

const routes = [
  { path: "/", name: "login", component: LoginView, meta: { tamu: true, judul: "Login - Absensi IRMA" } },
  { path: "/dashboard", name: "dashboard", component: DashboardView, meta: { butuhAuth: true, judul: "Dashboard Overview - Absensi IRMA" } },
  { path: "/siswa", name: "siswa", component: SiswaView, meta: { butuhAuth: true, judul: "Data Siswa - Absensi IRMA" } },
  { path: "/tambah", name: "tambah", component: TambahAbsensiView, meta: { butuhAuth: true, judul: "Input Absensi - Absensi IRMA" } },
  { path: "/rekap", name: "rekap", component: RekapView, meta: { butuhAuth: true, judul: "Rekap Absensi - Absensi IRMA" } },
  { path: "/kegiatan", name: "kegiatan", component: KegiatanView, meta: { butuhAuth: true, judul: "Kegiatan Kumpulan - Absensi IRMA" } },
  { path: "/export", name: "export", component: ExportView, meta: { butuhAuth: true, judul: "Export Laporan - Absensi IRMA" } },
  { path: "/users", name: "users", component: UsersView, meta: { butuhAuth: true, judul: "Manajemen Akun - Absensi IRMA" } },
  { path: "/struktur", name: "struktur", component: StrukturView, meta: { butuhAuth: true, judul: "Struktur Organisasi - Absensi IRMA" } },
  { path: "/dokumen", name: "dokumen", component: DokumenView, meta: { butuhAuth: true, judul: "Dokumen IRMA - Absensi IRMA" } },
  { path: "/:pathMatch(.*)*", redirect: "/dashboard" },
];

const router = createRouter({
  history: createWebHistory(),
  routes,
  scrollBehavior() {
    return { top: 0 };
  },
});

router.beforeEach(async (to) => {
  if (to.meta?.judul) document.title = to.meta.judul;

  const aktif = await muatSesi();
  if (to.meta.butuhAuth && !aktif) return { name: "login" };
  if (to.meta.tamu && aktif) return { name: "dashboard" };
  return true;
});

export default router;
