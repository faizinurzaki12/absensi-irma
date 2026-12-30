<script setup>
import { computed } from "vue";

const props = defineProps({
  persen: { type: Number, default: 0 },
  gaya: { type: String, default: "tombol" },
  selesai: { type: Boolean, default: false },
});

const lingkaran = 2 * Math.PI * 18;
const nilai = computed(() => Math.max(0, Math.min(100, Math.round(props.persen))));
const potongan = computed(() => lingkaran - (lingkaran * nilai.value) / 100);
</script>

<template>
  <span class="progress-ring" :class="{ panel: gaya === 'panel', selesai }" role="progressbar" :aria-valuenow="nilai" aria-valuemin="0" aria-valuemax="100">
    <svg viewBox="0 0 44 44" aria-hidden="true">
      <circle class="progress-ring-lintasan" cx="22" cy="22" r="18"></circle>
      <circle
        class="progress-ring-isian"
        cx="22"
        cy="22"
        r="18"
        :stroke-dasharray="lingkaran"
        :stroke-dashoffset="potongan"
      ></circle>
    </svg>
    <span class="progress-ring-teks">{{ nilai }}%</span>
  </span>
</template>
