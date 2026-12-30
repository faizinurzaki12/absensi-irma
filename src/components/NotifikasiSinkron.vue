<script setup>
import { notifikasiSinkron } from "../composables/useAplikasi.js";
</script>

<template>
  <div
    v-if="notifikasiSinkron"
    class="fixed bottom-24 left-1/2 -translate-x-1/2 z-50 bg-emerald-700 text-white text-sm px-4 py-2 rounded-lg shadow-lg max-w-[90vw] text-center"
  >{{ notifikasiSinkron }}</div>
</template>
