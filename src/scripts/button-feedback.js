// ==========================================================
// src/scripts/button-feedback.js
// Umpan balik animasi pada elemen tombol itu sendiri setiap kali
// diklik. Berlaku untuk semua tombol di seluruh halaman tanpa
// mengubah perilaku handler aslinya.
// ==========================================================

(function () {
  "use strict";

  var KELAS_ANIMASI = "tombol-klik-animasi";
  var DURASI_MS = 550;

  /**
   * Beri animasi tekan + kilau pada tombol yang diklik.
   * Memakai fase capture supaya tetap jalan walaupun handler
   * halaman memanggil stopPropagation().
   */
  function beriAnimasiTombol(event) {
    var target = event.target;
    if (!target || typeof target.closest !== "function") return;
    var tombol = target.closest("button");
    if (!tombol || tombol.disabled) return;

    // Ulangi animasi jika tombol diklik lagi sebelum animasi selesai.
    tombol.classList.remove(KELAS_ANIMASI);
    void tombol.offsetWidth;
    tombol.classList.add(KELAS_ANIMASI);

    var timerLama = tombol.getAttribute("data-animasi-timer");
    if (timerLama) window.clearTimeout(Number(timerLama));

    var timerBaru = window.setTimeout(function () {
      tombol.classList.remove(KELAS_ANIMASI);
      tombol.removeAttribute("data-animasi-timer");
    }, DURASI_MS);
    tombol.setAttribute("data-animasi-timer", String(timerBaru));
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", function () {
      document.addEventListener("click", beriAnimasiTombol, true);
    });
  } else {
    document.addEventListener("click", beriAnimasiTombol, true);
  }
})();
