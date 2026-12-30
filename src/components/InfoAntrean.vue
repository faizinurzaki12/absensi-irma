<script setup>
import { computed } from "vue";
import { jumlahAntrean } from "../composables/useAplikasi.js";

defineProps({
  gaya: { type: String, default: "tailwind" },
});

const teks = computed(() =>
  jumlahAntrean.value > 0
    ? `${jumlahAntrean.value} perubahan menunggu disinkronkan saat online.`
    : "",
);
</script>

<template>
  <div
    v-if="teks"
    :class="
      gaya === 'kegiatan'
        ? 'kegiatan-notifikasi info'
        : 'mb-4 bg-amber-50 text-amber-700 text-sm px-4 py-2 rounded-lg border border-amber-200'
    "
  >{{ teks }}</div>
</template>
