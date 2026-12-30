<script setup>
import { computed, watchEffect } from "vue";
import { useRoute } from "vue-router";
import AppHeader from "./components/AppHeader.vue";
import NotifikasiSinkron from "./components/NotifikasiSinkron.vue";

const route = useRoute();
const butuhHeader = computed(() => route.name !== "login");
const gayaHeader = computed(() =>
  ["dashboard", "kegiatan"].includes(route.name) ? "kegiatan" : "tabbar",
);

watchEffect(() => {
  document.body.className = butuhHeader.value
    ? gayaHeader.value === "kegiatan"
      ? "halaman-kegiatan"
      : "bg-gray-50 min-h-screen halaman-tabbar"
    : "bg-emerald-50 min-h-screen flex items-center justify-center px-4 py-6";
});
</script>

<template>
  <AppHeader v-if="butuhHeader" :gaya="gayaHeader" />
  <NotifikasiSinkron />
  <router-view />
</template>
