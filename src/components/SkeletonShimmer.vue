<script setup>
import { computed } from "vue";

const props = defineProps({
  tipe: { type: String, default: "baris" },
  jumlah: { type: Number, default: 3 },
  tiga: { type: Boolean, default: false },
});

const daftar = computed(() => Array.from({ length: Math.max(1, props.jumlah) }, (_, i) => i + 1));
const kelasGrid = computed(() => (props.tiga ? "skeleton-grid tiga" : "skeleton-grid"));
</script>

<template>
  <div v-if="tipe === 'kartu'" :class="kelasGrid" aria-busy="true" aria-label="Memuat data">
    <div v-for="n in daftar" :key="n" class="skeleton-kartu">
      <div class="skeleton-kotak pendek skeleton-shimmer"></div>
      <div class="skeleton-kotak angka skeleton-shimmer"></div>
      <div class="skeleton-kotak sedang skeleton-shimmer"></div>
    </div>
  </div>

  <div v-else-if="tipe === 'tabel'" class="skeleton-tabel" aria-busy="true" aria-label="Memuat data">
    <div v-for="n in daftar" :key="n" class="skeleton-baris">
      <div class="skeleton-lingkaran skeleton-shimmer"></div>
      <div class="flex-1 min-w-0 flex flex-col gap-2">
        <div class="skeleton-kotak sedang skeleton-shimmer"></div>
        <div class="skeleton-kotak pendek skeleton-shimmer"></div>
      </div>
    </div>
  </div>

  <div v-else class="skeleton-baris-wrap" aria-busy="true" aria-label="Memuat data">
    <div v-for="n in daftar" :key="n" class="skeleton-baris">
      <div class="skeleton-lingkaran skeleton-shimmer"></div>
      <div class="flex-1 min-w-0 flex flex-col gap-2">
        <div class="skeleton-kotak sedang skeleton-shimmer"></div>
        <div class="skeleton-kotak pendek skeleton-shimmer"></div>
      </div>
    </div>
  </div>
</template>
