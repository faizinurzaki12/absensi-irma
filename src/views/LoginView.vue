<script setup>
import { ref } from "vue";
import { useRouter } from "vue-router";
import * as LoginLog from "../scripts/login-log.js";
import { supabase } from "../scripts/supabase-client.js";
import { setSesi } from "../composables/useAplikasi.js";
import pkg from "../../package.json";

const versiAplikasi = pkg.version.split(".").slice(0, 2).join(".");
const router = useRouter();
const email = ref("");
const password = ref("");
const pesanError = ref("");
const memuat = ref(false);

async function masuk() {
  pesanError.value = "";
  memuat.value = true;
  try {
    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.value.trim(),
      password: password.value,
    });
    if (error) {
      pesanError.value = "Login gagal: " + error.message;
      return;
    }
    if (data?.user) {
      LoginLog.catatDiPerangkat({
        user_id: data.user.id,
        email: data.user.email || email.value.trim(),
        nama_petugas: (data.user.user_metadata && data.user.user_metadata.nama_petugas) || "",
        waktu: new Date().toISOString(),
      });
    }
    setSesi(data.session);
    await router.replace("/dashboard");
  } finally {
    memuat.value = false;
  }
}
</script>

<template>
  <div class="kartu-login w-full max-w-sm md:max-w-lg mx-auto bg-white rounded-2xl shadow-xl border-t-4 border-emerald-600 p-5 sm:p-8">
    <div class="text-center mb-6">
      <div class="w-16 h-16 bg-white border border-emerald-100 rounded-full flex items-center justify-center mx-auto mb-3 shadow-sm overflow-hidden">
        <img src="/img/logo.png" alt="Logo IRMA" class="w-12 h-12 object-contain" />
      </div>
      <h1 class="text-xl font-bold text-gray-800">Absensi Siswa IRMA</h1>
      <p class="text-sm text-gray-500 mt-1">Ikatan Remaja Masjid</p>
    </div>

    <form class="space-y-4" @submit.prevent="masuk">
      <div>
        <label for="email" class="block text-sm font-medium text-gray-700 mb-1">Email</label>
        <input
          id="email"
          v-model="email"
          type="email"
          required
          autocomplete="email"
          inputmode="email"
          class="w-full min-h-[46px] text-base border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-emerald-600 transisi"
          placeholder="petugas@masjid.com"
        />
      </div>
      <div>
        <label for="password" class="block text-sm font-medium text-gray-700 mb-1">Password</label>
        <input
          id="password"
          v-model="password"
          type="password"
          required
          autocomplete="current-password"
          class="w-full min-h-[46px] text-base border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-emerald-600 transisi"
          placeholder="••••••••"
        />
      </div>

      <p
        v-if="pesanError"
        class="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2 leading-relaxed break-words"
      >{{ pesanError }}</p>

      <button
        type="submit"
        :disabled="memuat"
        class="w-full min-h-[46px] text-base bg-emerald-600 hover:bg-emerald-700 text-white font-semibold py-2.5 rounded-lg transisi disabled:opacity-70"
      >{{ memuat ? "Sedang login..." : "Masuk Sekarang" }}</button>
    </form>

    <p class="text-xs text-gray-400 text-center mt-3">Versi {{ versiAplikasi }}</p>
  </div>
</template>
