<script setup>
import { online } from "../composables/useAplikasi.js";

defineProps({
  gaya: { type: String, default: "tailwind" },
});
</script>

<template>
  <span v-if="gaya === 'kegiatan'" :class="online ? 'kegiatan-status' : 'kegiatan-status offline'">
    {{ online ? "Online" : "Offline" }}
  </span>
  <span
    v-else-if="gaya === 'polos'"
    class="text-xs sm:text-sm font-semibold px-2.5 py-1 rounded-full whitespace-nowrap"
    :class="online ? 'text-emerald-700 bg-emerald-50' : 'text-red-600 bg-red-50'"
  >
    {{ online ? "Online" : "Offline" }}
  </span>
  <span
    v-else
    class="text-xs sm:text-sm font-semibold px-2.5 py-1 rounded-full whitespace-nowrap"
    :class="online ? 'text-emerald-700 bg-emerald-50' : 'text-red-600 bg-red-50'"
  >
    <img src="/img/favicon.png" alt="Status" class="inline-block w-3.5 h-3.5 align-text-bottom mr-1 object-contain" />
    {{ online ? "Online" : "Offline" }}
  </span>
</template>
