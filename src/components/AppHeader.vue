<script setup>
import { computed, onMounted, onUnmounted, ref } from "vue";
import { useRoute, useRouter } from "vue-router";
import { logout } from "../scripts/supabase-client.js";

const props = defineProps({
  gaya: { type: String, default: "tabbar" },
});

const route = useRoute();
const router = useRouter();
const MENU_UTAMA = ["Dashboard", "Siswa", "Input Absensi", "Kegiatan", "Export"];

const semuaMenu = [
  { label: "Dashboard", to: "/dashboard" },
  { label: "Akun", to: "/users" },
  { label: "Siswa", to: "/siswa" },
  { label: "Input Absensi", to: "/tambah" },
  { label: "Rekap", to: "/rekap" },
  { label: "Kegiatan", to: "/kegiatan" },
  { label: "Export", to: "/export" },
  { label: "Struktur", to: "/struktur" },
  { label: "Dokumen", to: "/dokumen" },
];

const menuUtama = semuaMenu.filter((item) => MENU_UTAMA.includes(item.label));
const menuLainnya = semuaMenu.filter((item) => !MENU_UTAMA.includes(item.label));
const bukaDropdown = ref(false);
const navEl = ref(null);

const gayaKegiatan = computed(() => props.gaya === "kegiatan");

function tutupDropdown() {
  bukaDropdown.value = false;
}

function toggleDropdown() {
  bukaDropdown.value = !bukaDropdown.value;
}

function klikDiLuar(event) {
  if (navEl.value && !navEl.value.contains(event.target)) tutupDropdown();
}

function tekanEsc(event) {
  if (event.key === "Escape") tutupDropdown();
}

async function keluar() {
  tutupDropdown();
  await logout();
  router.replace("/");
}

onMounted(() => {
  document.addEventListener("click", klikDiLuar);
  document.addEventListener("keydown", tekanEsc);
});

onUnmounted(() => {
  document.removeEventListener("click", klikDiLuar);
  document.removeEventListener("keydown", tekanEsc);
});
</script>

<template>
  <header v-if="gayaKegiatan" class="kegiatan-header">
    <div class="kegiatan-header-inner">
      <div class="kegiatan-brand" style="display:flex;align-items:center;gap:8px;">
        <img src="/img/logo.png" alt="Logo IRMA" style="width:28px;height:28px;border-radius:999px;object-fit:contain;background:rgba(255,255,255,0.12);" />
        Absensi IRMA
      </div>
      <nav ref="navEl" class="kegiatan-nav" aria-label="Navigasi utama">
        <router-link
          v-for="item in menuUtama"
          :key="item.to"
          :to="item.to"
          class="kegiatan-nav-link"
          :class="{ aktif: route.path === item.to }"
          @click="tutupDropdown"
        >{{ item.label }}</router-link>
        <button
          type="button"
          class="tabbar-menu"
          :aria-expanded="bukaDropdown ? 'true' : 'false'"
          aria-controls="menu-lainnya-kegiatan"
          aria-label="Buka menu lainnya"
          @click.stop="toggleDropdown"
        >
          <span class="tabbar-menu-ikon" aria-hidden="true"></span>
          <span>Lainnya</span>
        </button>
        <div id="menu-lainnya-kegiatan" class="tabbar-dropdown" :class="{ buka: bukaDropdown }">
          <router-link
            v-for="item in menuLainnya"
            :key="item.to"
            :to="item.to"
            class="kegiatan-nav-link"
            :class="{ aktif: route.path === item.to }"
            @click="tutupDropdown"
          >{{ item.label }}</router-link>
          <button type="button" class="kegiatan-nav-link kegiatan-logout tabbar-logout" @click="keluar">Logout</button>
        </div>
      </nav>
    </div>
  </header>

  <header v-else class="bg-emerald-600 text-white shadow-md">
    <div class="max-w-5xl mx-auto px-3 py-2.5 sm:px-4 sm:py-3 flex items-center justify-between flex-wrap gap-2">
      <div class="flex items-center gap-2 font-bold text-base sm:text-lg">
        <img src="/img/logo.png" alt="Logo IRMA" class="w-7 h-7 rounded-full object-contain bg-white/10" />
        Absensi IRMA
      </div>
      <nav ref="navEl" class="flex items-center gap-1 text-sm nav-scroll min-w-0 whitespace-nowrap pb-1" aria-label="Navigasi utama">
        <router-link
          v-for="item in menuUtama"
          :key="item.to"
          :to="item.to"
          class="px-3 py-1.5 rounded-lg transisi"
          :class="route.path === item.to ? 'bg-emerald-700 font-semibold' : 'hover:bg-emerald-700'"
          @click="tutupDropdown"
        >{{ item.label }}</router-link>
        <button
          type="button"
          class="tabbar-menu"
          :aria-expanded="bukaDropdown ? 'true' : 'false'"
          aria-controls="menu-lainnya-tabbar"
          aria-label="Buka menu lainnya"
          @click.stop="toggleDropdown"
        >
          <span class="tabbar-menu-ikon" aria-hidden="true"></span>
          <span>Lainnya</span>
        </button>
        <div id="menu-lainnya-tabbar" class="tabbar-dropdown" :class="{ buka: bukaDropdown }">
          <router-link
            v-for="item in menuLainnya"
            :key="item.to"
            :to="item.to"
            class="px-3 py-1.5 rounded-lg transisi"
            :class="route.path === item.to ? 'bg-emerald-700 font-semibold' : 'hover:bg-emerald-700'"
            @click="tutupDropdown"
          >{{ item.label }}</router-link>
          <button type="button" class="px-3 py-1.5 rounded-lg bg-red-500 hover:bg-red-600 font-semibold transisi tabbar-logout" @click="keluar">Logout</button>
        </div>
      </nav>
    </div>
  </header>
</template>
