// 1. Konfigurasi URL Supabase Anda yang sudah diperbaiki (tanpa typo b dan g)
const SUPABASE_URL = "https://shbagbqrcmzqxdjcacsz.supabase.co";

// 2. Kunci Anon publik Anda (WAJIB diganti dengan kunci dari dashboard)
const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InNoYmFnYnFyY216cXhkamNhY3N6Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODU5NDI1NDcsImV4cCI6MjEwMTUxODU0N30.bQXtOcl745PwobDuq6v8VMSod7jTP-reWrLZy04d9q4";

// Inisialisasi aman tanpa konflik deklarasi ganda
if (!window.supabaseClient) {
  window.supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
}
const supabase = window.supabaseClient;

/**
 * Saat offline, getSession() bisa gagal kalau token perlu di-refresh
 * ke server. Fallback ini membaca sesi langsung dari localStorage
 * (tempat supabase-js menyimpan sesi login) supaya petugas tetap
 * bisa masuk & bekerja walau tidak ada sinyal — SELAMA dia pernah
 * login minimal sekali sebelumnya saat online.
 */
function _bacaSesiOfflineDariStorage() {
  try {
    const key = Object.keys(localStorage).find((k) => k.startsWith("sb-") && k.endsWith("-auth-token"));
    if (!key) return null;
    const parsed = JSON.parse(localStorage.getItem(key));
    const sesi = parsed?.currentSession || parsed;
    if (sesi?.user) return sesi;
  } catch (e) {
    /* abaikan, dianggap tidak ada sesi tersimpan */
  }
  return null;
}

// Penanda logout dipakai supaya halaman login tidak langsung meredirect
// balik ke dashboard while sesi lama masih sempat terbaca.
var PENANDA_LOGOUT = "irma_baru_saja_logout";

function _konsumsiPenandaLogout() {
  try {
    if (sessionStorage.getItem(PENANDA_LOGOUT) === "1") {
      sessionStorage.removeItem(PENANDA_LOGOUT);
      return true;
    }
  } catch (e) {
    /* sessionStorage bisa diblokir; abaikan */
  }
  return false;
}

/** Catat aktivitas login petugas untuk panel riwayat khusus admin. */
function _catatAksesPetugas(session) {
  if (typeof LoginLog === "undefined" || !LoginLog || typeof LoginLog.catatDiPerangkat !== "function") return;
  const user = session && session.user ? session.user : null;
  if (!user) return;
  LoginLog.catatDiPerangkat({
    user_id: user.id,
    email: user.email || "",
    nama_petugas: (user.user_metadata && user.user_metadata.nama_petugas) || "",
    waktu: new Date().toISOString(),
  });
}

/** Hapus semua kunci sesi supabase-js, termasuk fallback offline. */
function _hapusSesiLokal() {
  try {
    Object.keys(localStorage)
      .filter(function (k) {
        return k.indexOf("sb-") === 0 && k.endsWith("-auth-token");
      })
      .forEach(function (k) {
        localStorage.removeItem(k);
      });
    Object.keys(sessionStorage)
      .filter(function (k) {
        return k.indexOf("sb-") === 0 && k.endsWith("-auth-token");
      })
      .forEach(function (k) {
        sessionStorage.removeItem(k);
      });
  } catch (e) {
    /* gagal mengakses storage; sesi tetap dihapus lewat signOut lokal */
  }
}

// Proteksi halaman (wajib login)
async function requireAuth() {
  if (_konsumsiPenandaLogout()) {
    window.location.replace("/");
    return null;
  }

  try {
    const {
      data: { session },
    } = await supabase.auth.getSession();
    if (session) {
      _catatAksesPetugas(session);
      if (typeof PresensiAktif !== "undefined" && PresensiAktif) PresensiAktif.mulai(session);
      return session;
    }
  } catch (e) {
    // getSession bisa melempar error saat offline & butuh refresh ke server
  }

  if (!navigator.onLine) {
    const sesiOffline = _bacaSesiOfflineDariStorage();
    if (sesiOffline) {
      _catatAksesPetugas(sesiOffline);
      if (typeof PresensiAktif !== "undefined" && PresensiAktif) PresensiAktif.mulai(sesiOffline);
      return sesiOffline;
    }
  }

  window.location.href = "/";
  return null;
}

// Cek sesi di halaman login
async function redirectIfLoggedIn() {
  // Kalau tadi logout, langsung kirim ke root; jangan dashboard.
  if (_konsumsiPenandaLogout()) {
    window.location.replace("/");
    return;
  }

  try {
    const {
      data: { session },
    } = await supabase.auth.getSession();
    if (session) {
      window.location.href = "/dashboard";
      return;
    }
  } catch (e) {
    /* lanjut cek fallback di bawah */
  }

  if (!navigator.onLine && _bacaSesiOfflineDariStorage()) {
    window.location.href = "/dashboard";
  }
}

// Fungsi Logout
async function logout() {
  // Tandai bahwa logout baru saja dilakukan agar saat login ulang
  // halaman index tidak meredirect ke dashboard.
  try {
    sessionStorage.setItem(PENANDA_LOGOUT, "1");
  } catch (e) {
    /* sessionStorage bisa diblokir; lanjut saja */
  }
  if (typeof PresensiAktif !== "undefined" && PresensiAktif) PresensiAktif.hentikan();
  await supabase.auth.signOut();
  _hapusSesiLokal();
  window.location.href = "/"
}
