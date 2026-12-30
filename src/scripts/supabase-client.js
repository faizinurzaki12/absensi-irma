import { createClient } from "@supabase/supabase-js";
import * as PresensiAktif from "./presensi-aktif.js";
import * as LoginLog from "./login-log.js";
import * as OfflineStore from "./offline-store.js";

export const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
export const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
export const PENANDA_LOGOUT = "irma_baru_saja_logout";

PresensiAktif.pasangKlien(supabase);
LoginLog.pasangKlien(supabase);
OfflineStore.pasangKlien(supabase);

let terakhirDicatat = null;

export function buatKlienSementara() {
  return createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
      storageKey: "sb-temp-signup",
    },
  });
}

export function bacaSesiOfflineDariStorage() {
  try {
    const key = Object.keys(localStorage).find(
      (k) => k.startsWith("sb-") && k.endsWith("-auth-token"),
    );
    if (!key) return null;
    const parsed = JSON.parse(localStorage.getItem(key));
    const sesi = parsed?.currentSession || parsed;
    if (sesi?.user) return sesi;
  } catch (e) {
    return null;
  }
  return null;
}

export function konsumsiPenandaLogout() {
  try {
    if (sessionStorage.getItem(PENANDA_LOGOUT) === "1") {
      sessionStorage.removeItem(PENANDA_LOGOUT);
      return true;
    }
  } catch (e) {
    return false;
  }
  return false;
}

export function catatAksesPetugas(session) {
  const user = session && session.user ? session.user : null;
  if (!user) return;
  if (terakhirDicatat === user.id) return;
  terakhirDicatat = user.id;
  LoginLog.catatDiPerangkat({
    user_id: user.id,
    email: user.email || "",
    nama_petugas: (user.user_metadata && user.user_metadata.nama_petugas) || "",
    waktu: new Date().toISOString(),
  });
}

export function hapusSesiLokal() {
  try {
    Object.keys(localStorage)
      .filter((k) => k.startsWith("sb-") && k.endsWith("-auth-token"))
      .forEach((k) => localStorage.removeItem(k));
    Object.keys(sessionStorage)
      .filter((k) => k.startsWith("sb-") && k.endsWith("-auth-token"))
      .forEach((k) => sessionStorage.removeItem(k));
  } catch (e) {
    /* sesi tetap dihapus lewat signOut lokal */
  }
}

export async function ambilSesi() {
  if (konsumsiPenandaLogout()) {
    terakhirDicatat = null;
    return null;
  }

  try {
    const { data: { session } } = await supabase.auth.getSession();
    if (session) {
      catatAksesPetugas(session);
      PresensiAktif.mulai(session);
      return session;
    }
  } catch (e) {
    /* getSession bisa gagal saat offline dan butuh refresh ke server */
  }

  if (!navigator.onLine) {
    const sesiOffline = bacaSesiOfflineDariStorage();
    if (sesiOffline) {
      catatAksesPetugas(sesiOffline);
      PresensiAktif.mulai(sesiOffline);
      return sesiOffline;
    }
  }

  return null;
}

export async function logout() {
  try {
    sessionStorage.setItem(PENANDA_LOGOUT, "1");
  } catch (e) {
    /* sessionStorage bisa diblokir; lanjut saja */
  }
  terakhirDicatat = null;
  PresensiAktif.hentikan();
  try {
    await supabase.auth.signOut();
  } catch (e) {
    /* offline: hapus sesi lokal tetap dilakukan */
  }
  hapusSesiLokal();
}
