import { ref } from "vue";
import * as OfflineStore from "../scripts/offline-store.js";
import * as PresensiAktif from "../scripts/presensi-aktif.js";
import { ambilSesi } from "../scripts/supabase-client.js";

export const sesi = ref(null);
export const online = ref(typeof navigator !== "undefined" ? navigator.onLine : true);
export const jumlahAntrean = ref(OfflineStore.jumlahAntreanOffline());
export const notifikasiSinkron = ref("");
export const statusPresensi = ref([]);

let terpasang = false;
let timerNotifikasi = null;

export function pasangAplikasi() {
  if (terpasang) return;
  terpasang = true;

  OfflineStore.pasangPemberitahu({
    onSinkron(pesan) {
      notifikasiSinkron.value = pesan;
      if (timerNotifikasi) clearTimeout(timerNotifikasi);
      timerNotifikasi = setTimeout(() => {
        notifikasiSinkron.value = "";
      }, 4000);
    },
    onAntrean(jumlah) {
      jumlahAntrean.value = jumlah;
    },
  });

  PresensiAktif.mulai(null, (daftar) => {
    statusPresensi.value = daftar || [];
  });

  window.addEventListener("online", async () => {
    online.value = true;
    await OfflineStore.prosesAntreanSinkronisasi();
  });
  window.addEventListener("offline", () => {
    online.value = false;
  });
  window.addEventListener("beforeunload", () => PresensiAktif.hentikan());
}

export async function muatSesi() {
  sesi.value = await ambilSesi();
  return sesi.value;
}

export function setSesi(nilai) {
  sesi.value = nilai;
}
