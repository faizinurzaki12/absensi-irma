import { existsSync, statSync } from "node:fs";
import { extname, join, normalize, resolve } from "node:path";

const direktoriDist = resolve(import.meta.dirname, "dist");
const port = Number(Bun.env.PORT || 3000);
const tipeMime = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
  ".xlsx": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
};

function amankanPath(permintaan) {
  const url = new URL(permintaan, "http://localhost");
  const bersih = decodeURIComponent(url.pathname).replace(/^\/+/, "");
  const penuh = resolve(direktoriDist, normalize(bersih));
  if (!penuh.startsWith(direktoriDist)) return null;
  return penuh;
}

Bun.serve({
  port,
  fetch(permintaan) {
    if (permintaan.method !== "GET" && permintaan.method !== "HEAD") {
      return new Response("Method Not Allowed", { status: 405 });
    }
    const path = amankanPath(permintaan.url);
    if (!path) return new Response("Forbidden", { status: 403 });

    const berkas = existsSync(path) && statSync(path).isFile() ? path : join(direktoriDist, "index.html");
    if (!existsSync(berkas)) return new Response("Jalankan 'bun run build' terlebih dahulu.", { status: 404 });

    const tipe = tipeMime[extname(berkas).toLowerCase()] || "application/octet-stream";
    return new Response(Bun.file(berkas), {
      headers: { "Content-Type": tipe, "Cache-Control": "no-cache" },
    });
  },
});

console.log(`Absensi IRMA berjalan di http://localhost:${port}`);
